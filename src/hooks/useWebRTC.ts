import { useCallback, useEffect, useRef, useState } from 'react'
import { getBrowserSupportError, getBrowserSupportStatus } from '@/lib/browser'
import { supabase } from '@/lib/supabase'

export interface Peer {
  id: string
  stream: MediaStream | null
  displayName: string
  audioOn: boolean
  videoOn: boolean
  isScreenSharing: boolean
}

interface SignalPayload {
  type: 'offer' | 'answer' | 'ice' | 'peer-joined' | 'peer-left' | 'media-state'
  from: string
  to?: string
  sdp?: string
  ice?: RTCIceCandidateInit
  displayName?: string
  audioOn?: boolean
  videoOn?: boolean
  isScreenSharing?: boolean
}

const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  // ── Add your TURN server here for production ──────────────────────────
  // { urls: 'turn:turn.metered.ca:80', username: 'USER', credential: 'PASS' },
  // { urls: 'turn:turn.metered.ca:443', username: 'USER', credential: 'PASS' },
  // { urls: 'turn:global.turn.twilio.com:3478?transport=udp', username: 'USER', credential: 'PASS' },
]

export function useWebRTC(roomId: string, userId: string, displayName: string) {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null)
  const [peers, setPeers] = useState<Map<string, Peer>>(new Map())
  const [audioEnabled, setAudioEnabled] = useState(true)
  const [videoEnabled, setVideoEnabled] = useState(true)
  const [isScreenSharing, setIsScreenSharing] = useState(false)
  const [audioLevel, setAudioLevel] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const peerConnections = useRef<Map<string, RTCPeerConnection>>(new Map())
  const supportedBrowser = getBrowserSupportStatus()
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null)
  const localStreamRef = useRef<MediaStream | null>(null)
  const screenStreamRef = useRef<MediaStream | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const rafRef = useRef<number | null>(null)
  const pendingCandidates = useRef<Map<string, RTCIceCandidateInit[]>>(new Map())

  const broadcast = useCallback((payload: SignalPayload) => {
    channelRef.current?.send({ type: 'broadcast', event: 'signal', payload })
  }, [])

  const startAudioAnalysis = useCallback((stream: MediaStream) => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext
      if (!AudioCtx) return
      const ctx = new AudioCtx()
      audioContextRef.current = ctx
      const source = ctx.createMediaStreamSource(stream)
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 256
      source.connect(analyser)
      const data = new Uint8Array(analyser.frequencyBinCount)
      const tick = () => {
        analyser.getByteFrequencyData(data)
        let sum = 0
        for (let i = 0; i < data.length; i++) sum += data[i]
        setAudioLevel(Math.min(1, sum / data.length / 80))
        rafRef.current = requestAnimationFrame(tick)
      }
      tick()
    } catch { /* optional */ }
  }, [])

  const stopAudioAnalysis = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    audioContextRef.current?.close()
    audioContextRef.current = null
  }, [])

  const createPeer = useCallback((peerId: string, isInitiator: boolean) => {
    if (peerConnections.current.has(peerId)) return peerConnections.current.get(peerId)!
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS })
    peerConnections.current.set(peerId, pc)

    pc.onicecandidate = (e) => {
      if (e.candidate) broadcast({ type: 'ice', from: userId, to: peerId, ice: e.candidate.toJSON() })
    }

    pc.ontrack = (e) => {
      setPeers((prev) => {
        const next = new Map(prev)
        const existing = next.get(peerId) ?? { id: peerId, stream: null, displayName: '', audioOn: true, videoOn: true, isScreenSharing: false }
        next.set(peerId, { ...existing, stream: e.streams[0] })
        return next
      })
    }

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed') pc.restartIce()
    }

    const ls = localStreamRef.current
    if (ls) ls.getTracks().forEach((t) => pc.addTrack(t, ls))

    if (isInitiator) {
      pc.onnegotiationneeded = async () => {
        try {
          const offer = await pc.createOffer()
          await pc.setLocalDescription(offer)
          broadcast({ type: 'offer', from: userId, to: peerId, sdp: pc.localDescription?.sdp, displayName })
        } catch { /* ignore */ }
      }
    }

    return pc
  }, [userId, displayName, broadcast])

  useEffect(() => {
    let mounted = true
    const browserError = getBrowserSupportError()
    if (browserError) {
      setError(browserError)
      return
    }

    ;(async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: { echoCancellation: true, noiseSuppression: true },
        })
        if (!mounted) { stream.getTracks().forEach((t) => t.stop()); return }
        localStreamRef.current = stream
        setLocalStream(stream)
        startAudioAnalysis(stream)
      } catch (e: any) {
        setError(e?.message ?? 'Failed to access camera/microphone')
      }
    })()
    return () => {
      mounted = false
      stopAudioAnalysis()
      localStreamRef.current?.getTracks().forEach((t) => t.stop())
    }
  }, [startAudioAnalysis, stopAudioAnalysis])

  useEffect(() => {
    if (!userId || !roomId) return
    const ch = supabase.channel(`webrtc-${roomId}`, {
      config: { broadcast: { self: false }, presence: { key: userId } },
    })
    channelRef.current = ch

    ch.on('broadcast', { event: 'signal' }, (payload: any) => {
      const data = payload.payload as SignalPayload
      if (data.to && data.to !== userId) return

      if (data.type === 'peer-joined') {
        createPeer(data.from, true)
        setPeers((prev) => {
          const next = new Map(prev)
          if (!next.has(data.from)) next.set(data.from, { id: data.from, stream: null, displayName: data.displayName ?? '', audioOn: true, videoOn: true, isScreenSharing: false })
          return next
        })
      } else if (data.type === 'offer') {
        const pc = peerConnections.current.get(data.from) ?? createPeer(data.from, false)
        setPeers((prev) => {
          const next = new Map(prev)
          if (!next.has(data.from)) next.set(data.from, { id: data.from, stream: null, displayName: data.displayName ?? '', audioOn: true, videoOn: true, isScreenSharing: false })
          return next
        })
        ;(async () => {
          try {
            await pc.setRemoteDescription({ type: 'offer', sdp: data.sdp })
            const pending = pendingCandidates.current.get(data.from) ?? []
            for (const c of pending) { try { await pc.addIceCandidate(c) } catch {} }
            pendingCandidates.current.delete(data.from)
            const answer = await pc.createAnswer()
            await pc.setLocalDescription(answer)
            broadcast({ type: 'answer', from: userId, to: data.from, sdp: pc.localDescription?.sdp, displayName })
          } catch {}
        })()
      } else if (data.type === 'answer') {
        const pc = peerConnections.current.get(data.from)
        if (pc) {
          ;(async () => {
            try {
              await pc.setRemoteDescription({ type: 'answer', sdp: data.sdp })
              const pending = pendingCandidates.current.get(data.from) ?? []
              for (const c of pending) { try { await pc.addIceCandidate(c) } catch {} }
              pendingCandidates.current.delete(data.from)
            } catch {}
          })()
        }
      } else if (data.type === 'ice') {
        const pc = peerConnections.current.get(data.from)
        if (pc && pc.remoteDescription) {
          ;(async () => { try { await pc.addIceCandidate(data.ice!) } catch {} })()
        } else {
          const arr = pendingCandidates.current.get(data.from) ?? []
          arr.push(data.ice!)
          pendingCandidates.current.set(data.from, arr)
        }
      } else if (data.type === 'media-state') {
        setPeers((prev) => {
          const next = new Map(prev)
          const p = next.get(data.from)
          if (p) next.set(data.from, { ...p, audioOn: data.audioOn ?? p.audioOn, videoOn: data.videoOn ?? p.videoOn, isScreenSharing: data.isScreenSharing ?? p.isScreenSharing })
          return next
        })
      } else if (data.type === 'peer-left') {
        peerConnections.current.get(data.from)?.close()
        peerConnections.current.delete(data.from)
        setPeers((prev) => { const next = new Map(prev); next.delete(data.from); return next })
      }
    })

    ch.subscribe(async (status: string) => {
      if (status === 'SUBSCRIBED') {
        await ch.track({ user_id: userId, display_name: displayName })
        broadcast({ type: 'peer-joined', from: userId, displayName })
      }
    })

    return () => {
      broadcast({ type: 'peer-left', from: userId })
      supabase.removeChannel(ch)
      peerConnections.current.forEach((pc) => pc.close())
      peerConnections.current.clear()
      setPeers(new Map())
    }
  }, [roomId, userId, displayName, createPeer, broadcast])

  const toggleAudio = useCallback(() => {
    const ls = localStreamRef.current
    if (!ls) return
    const enabled = !audioEnabled
    ls.getAudioTracks().forEach((t) => (t.enabled = enabled))
    setAudioEnabled(enabled)
    broadcast({ type: 'media-state', from: userId, audioOn: enabled, videoOn: videoEnabled, isScreenSharing })
  }, [audioEnabled, videoEnabled, isScreenSharing, userId, broadcast])

  const toggleVideo = useCallback(() => {
    const ls = localStreamRef.current
    if (!ls) return
    const enabled = !videoEnabled
    ls.getVideoTracks().forEach((t) => (t.enabled = enabled))
    setVideoEnabled(enabled)
    broadcast({ type: 'media-state', from: userId, audioOn: audioEnabled, videoOn: enabled, isScreenSharing })
  }, [audioEnabled, videoEnabled, isScreenSharing, userId, broadcast])

  const toggleScreenShare = useCallback(async () => {
    const browserSupport = getBrowserSupportStatus()
    if (!browserSupport.hasDisplayMedia) {
      setError('Screen sharing is not supported in this browser.')
      return
    }

    if (isScreenSharing) {
      screenStreamRef.current?.getTracks().forEach((t) => t.stop())
      screenStreamRef.current = null
      const ls = localStreamRef.current
      if (ls) {
        const vt = ls.getVideoTracks()[0]
        peerConnections.current.forEach((pc) => {
          const sender = pc.getSenders().find((s) => s.track?.kind === 'video')
          if (sender && vt) sender.replaceTrack(vt)
        })
        vt.enabled = videoEnabled
      }
      setIsScreenSharing(false)
      broadcast({ type: 'media-state', from: userId, audioOn: audioEnabled, videoOn: videoEnabled, isScreenSharing: false })
    } else {
      try {
        const screen = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false })
        screenStreamRef.current = screen
        const screenTrack = screen.getVideoTracks()[0]
        peerConnections.current.forEach((pc) => {
          const sender = pc.getSenders().find((s) => s.track?.kind === 'video')
          if (sender && screenTrack) sender.replaceTrack(screenTrack)
        })
        screenTrack.onended = () => {
          screenStreamRef.current = null
          const ls = localStreamRef.current
          if (ls) {
            const vt = ls.getVideoTracks()[0]
            peerConnections.current.forEach((pc) => {
              const sender = pc.getSenders().find((s) => s.track?.kind === 'video')
              if (sender && vt) sender.replaceTrack(vt)
            })
          }
          setIsScreenSharing(false)
          broadcast({ type: 'media-state', from: userId, audioOn: audioEnabled, videoOn: videoEnabled, isScreenSharing: false })
        }
        setIsScreenSharing(true)
        broadcast({ type: 'media-state', from: userId, audioOn: audioEnabled, videoOn: videoEnabled, isScreenSharing: true })
      } catch (e: any) {
        setError(e?.message ?? 'Screen share failed')
      }
    }
  }, [isScreenSharing, audioEnabled, videoEnabled, userId, broadcast])

  return { localStream, peers, audioEnabled, videoEnabled, isScreenSharing, audioLevel, error, toggleAudio, toggleVideo, toggleScreenShare }
}
