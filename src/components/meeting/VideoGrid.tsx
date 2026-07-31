import { useEffect, useRef } from 'react'
import { Mic, MicOff, MonitorUp, Phone, Video, VideoOff, Volume2 } from 'lucide-react'
import type { Peer } from '@/hooks/useWebRTC'
import { Button } from '@/components/ui/Button'

interface VideoTileProps {
  stream: MediaStream | null
  displayName: string
  isLocal?: boolean
  audioOn?: boolean
  videoOn?: boolean
  isScreenSharing?: boolean
  audioLevel?: number
  className?: string
}

export function VideoTile({ stream, displayName, isLocal, audioOn = true, videoOn = true, isScreenSharing, audioLevel = 0, className = '' }: VideoTileProps) {
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream
    }
  }, [stream])

  const speaking = audioLevel > 0.08

  return (
    <div className={`relative rounded-2xl overflow-hidden bg-ink-900 group ${className}`}>
      {/* Speaking ring */}
      {speaking && (
        <div className="absolute inset-0 rounded-2xl ring-2 ring-brand-400 ring-offset-2 ring-offset-ink-900 pointer-events-none z-10" />
      )}

      {videoOn && stream ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={isLocal}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-ink-800 to-ink-900">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-brand-500 to-brand-600 flex items-center justify-center text-2xl font-bold text-white shadow-lg">
            {displayName.charAt(0).toUpperCase()}
          </div>
        </div>
      )}

      {/* Screen share badge */}
      {isScreenSharing && (
        <div className="absolute top-3 right-3 px-2 py-1 rounded-lg bg-accent-500/90 text-white text-xs font-medium flex items-center gap-1">
          <MonitorUp size={12} /> Sharing
        </div>
      )}

      {/* Bottom bar */}
      <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/70 to-transparent flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-white">{displayName}{isLocal ? ' (you)' : ''}</span>
        </div>
        <div className="flex items-center gap-1.5">
          {!audioOn && (
            <div className="w-7 h-7 rounded-lg bg-red-500/90 flex items-center justify-center">
              <MicOff size={14} className="text-white" />
            </div>
          )}
          {!videoOn && (
            <div className="w-7 h-7 rounded-lg bg-ink-700 flex items-center justify-center">
              <VideoOff size={14} className="text-ink-300" />
            </div>
          )}
          {audioOn && <Volume2 size={14} className="text-ink-300" />}
        </div>
      </div>
    </div>
  )
}

interface VideoGridProps {
  localStream: MediaStream | null
  peers: Map<string, Peer>
  localDisplayName: string
  audioEnabled: boolean
  videoEnabled: boolean
  isScreenSharing: boolean
  localAudioLevel: number
}

export function VideoGrid({ localStream, peers, localDisplayName, audioEnabled, videoEnabled, isScreenSharing, localAudioLevel }: VideoGridProps) {
  const peerCount = peers.size
  const total = peerCount + 1

  const gridClass = total <= 1
    ? 'grid-cols-1 grid-rows-1'
    : total <= 2
    ? 'grid-cols-1 sm:grid-cols-2 grid-rows-2 sm:grid-rows-1'
    : total <= 4
    ? 'grid-cols-2 grid-rows-2'
    : total <= 6
    ? 'grid-cols-2 sm:grid-cols-3 grid-rows-3 sm:grid-rows-2'
    : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 grid-rows-4 sm:grid-rows-3 lg:grid-rows-2'

  return (
    <div className={`grid ${gridClass} gap-3 h-full p-3`}>
      <VideoTile
        stream={localStream}
        displayName={localDisplayName}
        isLocal
        audioOn={audioEnabled}
        videoOn={videoEnabled}
        isScreenSharing={isScreenSharing}
        audioLevel={localAudioLevel}
      />
      {Array.from(peers.values()).map((peer) => (
        <VideoTile
          key={peer.id}
          stream={peer.stream}
          displayName={peer.displayName || 'Guest'}
          audioOn={peer.audioOn}
          videoOn={peer.videoOn}
          isScreenSharing={peer.isScreenSharing}
        />
      ))}
    </div>
  )
}

interface ControlsProps {
  audioEnabled: boolean
  videoEnabled: boolean
  isScreenSharing: boolean
  onToggleAudio: () => void
  onToggleVideo: () => void
  onToggleScreenShare: () => void
  onLeave: () => void
}

export function Controls({ audioEnabled, videoEnabled, isScreenSharing, onToggleAudio, onToggleVideo, onToggleScreenShare, onLeave }: ControlsProps) {
  return (
    <div className="flex items-center justify-center gap-3 px-4 py-3 glass-strong border-t border-ink-600/20">
      <button
        onClick={onToggleAudio}
        className={`w-12 h-12 rounded-full flex items-center justify-center transition-all active:scale-95 ${audioEnabled ? 'bg-ink-700 text-white hover:bg-ink-600' : 'bg-red-500 text-white hover:bg-red-600'}`}
        title={audioEnabled ? 'Mute' : 'Unmute'}
      >
        {audioEnabled ? <Mic size={20} /> : <MicOff size={20} />}
      </button>

      <button
        onClick={onToggleVideo}
        className={`w-12 h-12 rounded-full flex items-center justify-center transition-all active:scale-95 ${videoEnabled ? 'bg-ink-700 text-white hover:bg-ink-600' : 'bg-red-500 text-white hover:bg-red-600'}`}
        title={videoEnabled ? 'Stop video' : 'Start video'}
      >
        {videoEnabled ? <Video size={20} /> : <VideoOff size={20} />}
      </button>

      <button
        onClick={onToggleScreenShare}
        className={`w-12 h-12 rounded-full flex items-center justify-center transition-all active:scale-95 ${isScreenSharing ? 'bg-brand-500 text-white' : 'bg-ink-700 text-white hover:bg-ink-600'}`}
        title={isScreenSharing ? 'Stop sharing' : 'Share screen'}
      >
        <MonitorUp size={20} />
      </button>

      <button
        onClick={onLeave}
        className="w-14 h-12 rounded-full bg-red-500 text-white flex items-center justify-center hover:bg-red-600 transition-all active:scale-95"
        title="Leave meeting"
      >
        <Phone size={20} className="rotate-[135deg]" />
      </button>
    </div>
  )
}
