import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase'

export interface PulseParticipant {
  userId: string
  displayName: string
  speakSeconds: number
  isSpeakingNow: boolean
  percentage: number
}

export interface PulseData {
  participants: PulseParticipant[]
  totalSpeakTime: number
  dominantSpeaker: string | null
  quietestSpeaker: string | null
  equityScore: number // 0-100, higher = more balanced
  deadAirSeconds: number
  meetingHealth: 'balanced' | 'one-dominant' | 'dead-air' | 'silence'
}

const SPEAK_THRESHOLD = 0.08
const DEAD_AIR_THRESHOLD = 15 // seconds of no one speaking

export function useMeetingPulse(roomId: string, userId: string, displayName: string, audioLevel: number) {
  const [pulseData, setPulseData] = useState<PulseData>({
    participants: [],
    totalSpeakTime: 0,
    dominantSpeaker: null,
    quietestSpeaker: null,
    equityScore: 100,
    deadAirSeconds: 0,
    meetingHealth: 'silence',
  })

  const speakTimes = useRef<Map<string, number>>(new Map())
  const speakingNow = useRef<Set<string>>(new Set())
  const lastSpeakTime = useRef<number>(Date.now())
  const deadAirRef = useRef<number>(0)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null)
  const remoteAudioLevels = useRef<Map<string, number>>(new Map())
  const participantNames = useRef<Map<string, string>>(new Map())

  // Track local speaking
  useEffect(() => {
    if (audioLevel > SPEAK_THRESHOLD) {
      speakingNow.current.add(userId)
      lastSpeakTime.current = Date.now()
      deadAirRef.current = 0
      // increment local speak time
      const current = speakTimes.current.get(userId) ?? 0
      speakTimes.current.set(userId, current + 0.25) // 250ms interval
      participantNames.current.set(userId, displayName)
    } else {
      speakingNow.current.delete(userId)
    }
  }, [audioLevel, userId, displayName])

  // Join pulse channel to receive remote audio level broadcasts
  useEffect(() => {
    if (!roomId || !userId) return
    const ch = supabase.channel(`pulse-${roomId}`, {
      config: { broadcast: { self: false }, presence: { key: userId } },
    })
    channelRef.current = ch

    ch.on('broadcast', { event: 'audio-level' }, (payload: any) => {
      const { userId: remoteId, level, displayName: name } = payload.payload
      remoteAudioLevels.current.set(remoteId, level)
      participantNames.current.set(remoteId, name)
      if (level > SPEAK_THRESHOLD) {
        speakingNow.current.add(remoteId)
        lastSpeakTime.current = Date.now()
        deadAirRef.current = 0
        const current = speakTimes.current.get(remoteId) ?? 0
        speakTimes.current.set(remoteId, current + 0.25)
      } else {
        speakingNow.current.delete(remoteId)
      }
    })

    ch.on('presence', { event: 'sync' }, () => {
      const state = ch.presenceState()
      for (const key of Object.keys(state)) {
        const pres = state[key]?.[0] as any
        if (pres?.display_name) participantNames.current.set(pres.user_id ?? key, pres.display_name)
      }
    })

    ch.subscribe(async (status: string) => {
      if (status === 'SUBSCRIBED') {
        await ch.track({ user_id: userId, display_name: displayName })
      }
    })

    return () => {
      supabase.removeChannel(ch)
    }
  }, [roomId, userId, displayName])

  // Broadcast local audio level every 250ms
  useEffect(() => {
    const interval = setInterval(() => {
      channelRef.current?.send({
        type: 'broadcast',
        event: 'audio-level',
        payload: { userId, level: audioLevel, displayName },
      })
    }, 250)
    return () => clearInterval(interval)
  }, [audioLevel, userId, displayName])

  // Compute pulse data every second
  useEffect(() => {
    intervalRef.current = setInterval(() => {
      // check dead air
      const sinceLastSpeak = (Date.now() - lastSpeakTime.current) / 1000
      if (sinceLastSpeak > 1) {
        deadAirRef.current += 1
      }

      const allIds = new Set([...speakTimes.current.keys(), ...participantNames.current.keys()])
      const participants: PulseParticipant[] = []
      let total = 0

      for (const id of allIds) {
        const secs = speakTimes.current.get(id) ?? 0
        total += secs
        participants.push({
          userId: id,
          displayName: participantNames.current.get(id) ?? 'Unknown',
          speakSeconds: secs,
          isSpeakingNow: speakingNow.current.has(id),
          percentage: 0,
        })
      }

      participants.forEach((p) => {
        p.percentage = total > 0 ? (p.speakSeconds / total) * 100 : 0
      })
      participants.sort((a, b) => b.speakSeconds - a.speakSeconds)

      const dominant = participants[0]?.percentage > 60 && participants.length > 1 ? participants[0].displayName : null
      const quietest = participants.length > 1 ? participants[participants.length - 1].displayName : null

      // Equity score: Gini-like coefficient (lower inequality = higher score)
      let equity = 100
      if (participants.length > 1 && total > 5) {
        const shares = participants.map((p) => p.percentage / 100)
        let gini = 0
        for (let i = 0; i < shares.length; i++) {
          for (let j = i + 1; j < shares.length; j++) {
            gini += Math.abs(shares[i] - shares[j])
          }
        }
        gini = gini / (shares.length * (shares.length - 1))
        equity = Math.round((1 - gini) * 100)
      }

      let health: PulseData['meetingHealth'] = 'silence'
      if (deadAirRef.current > DEAD_AIR_THRESHOLD && total < 3) health = 'dead-air'
      else if (dominant) health = 'one-dominant'
      else if (total > 3) health = 'balanced'

      setPulseData({
        participants,
        totalSpeakTime: total,
        dominantSpeaker: dominant,
        quietestSpeaker: quietest,
        equityScore: equity,
        deadAirSeconds: deadAirRef.current,
        meetingHealth: health,
      })
    }, 1000)

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [])

  // Persist speak time to database every 10 seconds
  const persistSpeakTime = useCallback(async () => {
    const secs = speakTimes.current.get(userId) ?? 0
    if (secs < 1) return
    try {
      await supabase
        .from('meeting_participants')
        .upsert(
          { room_id: roomId, user_id: userId, display_name: displayName, speak_seconds: Math.round(secs) },
          { onConflict: 'room_id,user_id' },
        )
    } catch {
      // non-critical
    }
  }, [roomId, userId, displayName])

  useEffect(() => {
    const interval = setInterval(persistSpeakTime, 10000)
    return () => clearInterval(interval)
  }, [persistSpeakTime])

  return pulseData
}
