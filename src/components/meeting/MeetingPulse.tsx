import { Activity, TrendingUp, TrendingDown, Users, Clock, AlertCircle, CheckCircle2 } from 'lucide-react'
import type { PulseData } from '@/hooks/useMeetingPulse'

interface MeetingPulseProps {
  pulse: PulseData
}

const healthConfig = {
  balanced: { icon: CheckCircle2, color: 'text-brand-400', bg: 'bg-brand-500/10', label: 'Balanced discussion' },
  'one-dominant': { icon: AlertCircle, color: 'text-gold-400', bg: 'bg-gold-500/10', label: 'One person dominating' },
  'dead-air': { icon: Clock, color: 'text-red-400', bg: 'bg-red-500/10', label: 'Dead air — no one speaking' },
  silence: { icon: Users, color: 'text-ink-400', bg: 'bg-ink-700/40', label: 'Waiting for conversation' },
}

function formatDuration(secs: number): string {
  const m = Math.floor(secs / 60)
  const s = Math.round(secs % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

export function MeetingPulse({ pulse }: MeetingPulseProps) {
  const health = healthConfig[pulse.meetingHealth]
  const HealthIcon = health.icon

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-ink-600/20">
        <Activity size={14} className="text-brand-400" />
        <span className="text-sm font-semibold text-white">Meeting Pulse</span>
        <span className="ml-auto text-[10px] px-2 py-0.5 rounded-full bg-brand-400/10 text-brand-300 border border-brand-400/20">EXCLUSIVE</span>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin p-4 space-y-4">
        {/* Health status */}
        <div className={`rounded-xl p-4 ${health.bg} border border-ink-600/20`}>
          <div className="flex items-center gap-2 mb-1">
            <HealthIcon size={18} className={health.color} />
            <span className={`text-sm font-semibold ${health.color}`}>{health.label}</span>
          </div>
          <p className="text-xs text-ink-400">
            {pulse.meetingHealth === 'balanced' && 'Everyone is getting a chance to speak. Great facilitation!'}
            {pulse.meetingHealth === 'one-dominant' && `${pulse.dominantSpeaker} has spoken ${Math.round(pulse.participants[0]?.percentage ?? 0)}% of the time. Consider inviting others in.`}
            {pulse.meetingHealth === 'dead-air' && `${Math.round(pulse.deadAirSeconds)}s of silence. Is everyone still here?`}
            {pulse.meetingHealth === 'silence' && 'Start talking to see live analytics.'}
          </p>
        </div>

        {/* Equity score */}
        <div className="glass rounded-xl p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-ink-300">Equity Score</span>
            <span className="text-2xl font-bold text-white font-display">{pulse.equityScore}</span>
          </div>
          <div className="w-full h-2 rounded-full bg-ink-700 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${pulse.equityScore}%`,
                background: pulse.equityScore > 70 ? '#42c27a' : pulse.equityScore > 40 ? '#fcd34d' : '#fb5a16',
              }}
            />
          </div>
          <p className="text-[10px] text-ink-400 mt-1.5">
            {pulse.equityScore > 70 ? 'Great balance' : pulse.equityScore > 40 ? 'Could be better' : 'Very unbalanced'}
          </p>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 gap-3">
          <div className="glass rounded-xl p-3">
            <Clock size={14} className="text-ink-400 mb-1" />
            <p className="text-lg font-bold text-white font-display">{formatDuration(pulse.totalSpeakTime)}</p>
            <p className="text-[10px] text-ink-400">Total talk time</p>
          </div>
          <div className="glass rounded-xl p-3">
            <Users size={14} className="text-ink-400 mb-1" />
            <p className="text-lg font-bold text-white font-display">{pulse.participants.length}</p>
            <p className="text-[10px] text-ink-400">Participants</p>
          </div>
        </div>

        {/* Per-participant breakdown */}
        <div>
          <h4 className="text-xs font-semibold text-ink-300 mb-2 uppercase tracking-wide">Speaking time</h4>
          <div className="space-y-2">
            {pulse.participants.length === 0 && (
              <p className="text-xs text-ink-400">No speaking data yet.</p>
            )}
            {pulse.participants.map((p, i) => (
              <div key={p.userId} className="space-y-1">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    {i === 0 && pulse.participants.length > 1 && <TrendingUp size={12} className="text-brand-400" />}
                    {i === pulse.participants.length - 1 && pulse.participants.length > 1 && <TrendingDown size={12} className="text-accent-400" />}
                    <span className="text-xs font-medium text-ink-100">{p.displayName}</span>
                    {p.isSpeakingNow && (
                      <span className="w-1.5 h-1.5 rounded-full bg-brand-400 animate-pulse" />
                    )}
                  </div>
                  <span className="text-xs text-ink-400">{Math.round(p.percentage)}%</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-ink-700 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${p.isSpeakingNow ? 'bg-brand-400' : 'bg-ink-500'}`}
                    style={{ width: `${p.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
