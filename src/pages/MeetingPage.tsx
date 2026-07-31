import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { MessageSquare, PenLine, FileUp, Activity, X, Copy, Check, Users } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { copyTextToClipboard } from '@/lib/browser'
import { supabase } from '@/lib/supabase'
import { useWebRTC } from '@/hooks/useWebRTC'
import { useMeetingPulse } from '@/hooks/useMeetingPulse'
import { VideoGrid, Controls } from '@/components/meeting/VideoGrid'
import { Chat } from '@/components/meeting/Chat'
import { Whiteboard } from '@/components/meeting/Whiteboard'
import { FileSharing } from '@/components/meeting/FileSharing'
import { MeetingPulse } from '@/components/meeting/MeetingPulse'
import type { Room } from '@/lib/types'

type SidebarTab = 'chat' | 'whiteboard' | 'files' | 'pulse' | null

export function MeetingPage() {
  const { roomId = '' } = useParams()
  const navigate = useNavigate()
  const { user, profile } = useAuth()
  const [room, setRoom] = useState<Room | null>(null)
  const [loading, setLoading] = useState(true)
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>(null)
  const [copied, setCopied] = useState(false)

  const userId = user?.id ?? ''
  const displayName = profile?.display_name ?? 'Guest'

  const rtc = useWebRTC(roomId, userId, displayName)
  const pulse = useMeetingPulse(roomId, userId, displayName, rtc.audioLevel)

  useEffect(() => {
    ;(async () => {
      const { data } = await supabase.from('rooms').select('*').eq('id', roomId).maybeSingle()
      if (data) {
        setRoom(data as Room)
      } else {
        navigate('/dashboard')
        return
      }
      setLoading(false)
    })()
  }, [roomId, navigate])

  // Register as participant
  useEffect(() => {
    if (!roomId || !userId) return
    supabase.from('meeting_participants').upsert({
      room_id: roomId,
      user_id: userId,
      display_name: displayName,
    }, { onConflict: 'room_id,user_id' }).then(() => {})
  }, [roomId, userId, displayName])

  const leave = () => {
    supabase.from('meeting_participants').update({ left_at: new Date().toISOString() }).eq('room_id', roomId).eq('user_id', userId).then(() => {})
    navigate('/dashboard')
  }

  const copyInvite = async () => {
    if (!room) return
    const url = `${window.location.origin}/meeting/${room.id}`
    const ok = await copyTextToClipboard(`${url}\nRoom code: ${room.room_code}`)
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-ink-950 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-brand-400 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  const sidebarTabs = [
    { id: 'chat' as const, icon: MessageSquare, label: 'Chat' },
    { id: 'whiteboard' as const, icon: PenLine, label: 'Board' },
    { id: 'files' as const, icon: FileUp, label: 'Files' },
    { id: 'pulse' as const, icon: Activity, label: 'Pulse' },
  ]

  return (
    <div className="h-screen bg-ink-950 flex flex-col overflow-hidden">
      {/* Top bar */}
      <header className="glass-strong border-b border-ink-600/20 px-4 py-2.5 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-3">
          <h1 className="text-sm font-bold text-white font-display truncate max-w-[200px]">{room?.name ?? 'Meeting'}</h1>
          <button onClick={copyInvite} className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-ink-800/60 text-xs text-ink-200 hover:bg-ink-700 transition-colors">
            {copied ? <Check size={12} className="text-brand-400" /> : <Copy size={12} />}
            {room?.room_code}
          </button>
        </div>
        <div className="flex items-center gap-2 text-xs text-ink-400">
          <Users size={14} />
          <span>{rtc.peers.size + 1} in room</span>
        </div>
      </header>

      {/* Main area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Video area */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex-1 bg-ink-900 overflow-hidden">
            {rtc.error ? (
              <div className="h-full flex items-center justify-center p-8 text-center">
                <div>
                  <p className="text-red-400 text-sm mb-2">{rtc.error}</p>
                  <p className="text-ink-400 text-xs">Allow camera and microphone access in your browser to join the video call.</p>
                </div>
              </div>
            ) : (
              <VideoGrid
                localStream={rtc.localStream}
                peers={rtc.peers}
                localDisplayName={displayName}
                audioEnabled={rtc.audioEnabled}
                videoEnabled={rtc.videoEnabled}
                isScreenSharing={rtc.isScreenSharing}
                localAudioLevel={rtc.audioLevel}
              />
            )}
          </div>
          <Controls
            audioEnabled={rtc.audioEnabled}
            videoEnabled={rtc.videoEnabled}
            isScreenSharing={rtc.isScreenSharing}
            onToggleAudio={rtc.toggleAudio}
            onToggleVideo={rtc.toggleVideo}
            onToggleScreenShare={rtc.toggleScreenShare}
            onLeave={leave}
          />
        </div>

        {/* Sidebar */}
        {sidebarTab && (
          <aside className="w-full sm:w-80 md:w-96 glass-strong border-l border-ink-600/20 flex flex-col animate-slide-in-right">
            <div className="flex items-center justify-between px-2 py-2 border-b border-ink-600/20 flex-shrink-0">
              <div className="flex gap-1">
                {sidebarTabs.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setSidebarTab(t.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${sidebarTab === t.id ? 'bg-brand-500 text-white' : 'text-ink-300 hover:bg-ink-700/50'}`}
                  >
                    <t.icon size={14} /> {t.label}
                  </button>
                ))}
              </div>
              <button onClick={() => setSidebarTab(null)} className="p-1.5 rounded-lg text-ink-300 hover:bg-ink-700 hover:text-white transition-colors">
                <X size={16} />
              </button>
            </div>
            <div className="flex-1 overflow-hidden">
              {sidebarTab === 'chat' && room && <Chat roomId={roomId} roomCode={room.room_code} userId={userId} displayName={displayName} />}
              {sidebarTab === 'whiteboard' && <Whiteboard roomId={roomId} userId={userId} />}
              {sidebarTab === 'files' && <FileSharing roomId={roomId} userId={userId} displayName={displayName} />}
              {sidebarTab === 'pulse' && <MeetingPulse pulse={pulse} />}
            </div>
          </aside>
        )}
      </div>

      {/* Bottom sidebar toggle (when sidebar closed) */}
      {!sidebarTab && (
        <div className="glass-strong border-t border-ink-600/20 px-4 py-2 flex items-center justify-center gap-2 flex-shrink-0">
          {sidebarTabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setSidebarTab(t.id)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-ink-300 hover:bg-ink-700/50 hover:text-white transition-colors"
            >
              <t.icon size={14} /> {t.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
