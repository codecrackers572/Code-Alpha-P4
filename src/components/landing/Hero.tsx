import { useNavigate } from 'react-router-dom'
import { ArrowRight, ShieldCheck, Users, Zap } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/Button'

export function Hero() {
  const navigate = useNavigate()
  const { user } = useAuth()

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-16">
      {/* Background gradient orbs */}
      <div className="absolute inset-0 overflow-hidden -z-10">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-brand-500/20 rounded-full blur-[120px] animate-float" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent-500/15 rounded-full blur-[120px] animate-float" style={{ animationDelay: '2s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gold-500/5 rounded-full blur-[150px]" />
      </div>

      {/* Grid pattern */}
      <div className="absolute inset-0 -z-10 opacity-[0.03]" style={{
        backgroundImage: `linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)`,
        backgroundSize: '60px 60px',
      }} />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center py-20">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass border border-brand-400/20 mb-8 animate-fade-in">
          <span className="w-2 h-2 rounded-full bg-brand-400 animate-pulse" />
          <span className="text-xs font-medium text-ink-200">Now with Meeting Pulse — real-time speaking equity analytics</span>
        </div>

        <h1 className="font-display font-extrabold text-5xl sm:text-6xl lg:text-7xl text-white leading-[1.05] tracking-tight animate-slide-up">
          Speak. Listen.
          <br />
          <span className="gradient-text">Connect deeper.</span>
        </h1>

        <p className="mt-6 text-lg sm:text-xl text-ink-300 max-w-2xl mx-auto leading-relaxed animate-slide-up" style={{ animationDelay: '0.1s' }}>
          Secure video meetings with end-to-end encrypted chat, screen sharing, a live
          collaborative whiteboard, file sharing, and Meeting Pulse — the first analytics
          tool that shows you who's being heard and who's being left out.
        </p>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4 animate-slide-up" style={{ animationDelay: '0.2s' }}>
          <Button size="lg" onClick={() => navigate(user ? '/dashboard' : '/auth')} className="group">
            {user ? 'Go to Dashboard' : 'Start free — no card'}
            <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
          </Button>
          <a href="#how-it-works">
            <Button size="lg" variant="outline">See how it works</Button>
          </a>
        </div>

        <div className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-3xl mx-auto animate-fade-in" style={{ animationDelay: '0.4s' }}>
          {[
            { icon: ShieldCheck, title: 'End-to-end encrypted', desc: 'Messages sealed with AES-256-GCM' },
            { icon: Users, title: 'Up to 20 participants', desc: 'Crystal-clear HD video & audio' },
            { icon: Zap, title: 'No install needed', desc: 'Runs right in your browser' },
          ].map((f) => (
            <div key={f.title} className="glass rounded-2xl p-5 text-left hover:border-brand-400/30 transition-colors">
              <f.icon size={22} className="text-brand-400 mb-3" />
              <h3 className="text-sm font-semibold text-white mb-1">{f.title}</h3>
              <p className="text-xs text-ink-400">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
