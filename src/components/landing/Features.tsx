import {
  Video, MessageSquareLock, MonitorUp, PenLine, FileUp, Activity, ShieldCheck, Sparkles,
} from 'lucide-react'

const features = [
  {
    icon: Video,
    title: 'Multi-participant video',
    desc: 'Join face-to-face with up to 20 people in high-definition video. Adaptive layout that works on any screen.',
    color: 'from-brand-500 to-brand-600',
  },
  {
    icon: MessageSquareLock,
    title: 'End-to-end encrypted chat',
    desc: 'Messages are sealed with AES-256-GCM right in your browser. The server only ever sees ciphertext.',
    color: 'from-accent-500 to-accent-600',
  },
  {
    icon: MonitorUp,
    title: 'Screen sharing',
    desc: 'Share your entire screen or a single window with a click. Perfect for demos, slides, and pair coding.',
    color: 'from-blue-500 to-blue-600',
  },
  {
    icon: PenLine,
    title: 'Collaborative whiteboard',
    desc: 'Draw, sketch, and brainstorm together in real time. Every stroke syncs live to everyone in the room.',
    color: 'from-gold-500 to-gold-600',
  },
  {
    icon: FileUp,
    title: 'File sharing',
    desc: 'Upload documents, images, or slides up to 50 MB. Everyone gets a download link instantly.',
    color: 'from-purple-500 to-purple-600',
  },
  {
    icon: Activity,
    title: 'Meeting Pulse — our signature feature',
    desc: 'See who\'s speaking, who\'s quiet, and whether your meeting is balanced or dominated. The first real-time speaking equity dashboard.',
    color: 'from-brand-400 to-accent-500',
    highlight: true,
  },
  {
    icon: ShieldCheck,
    title: 'Secure by design',
    desc: 'Row-level security on every table, encrypted at rest, and no data sold. Your conversations stay yours.',
    color: 'from-teal-500 to-teal-600',
  },
  {
    icon: Sparkles,
    title: 'No downloads, no plugins',
    desc: 'Runs entirely in your browser with WebRTC. Send a link, they click it, you\'re in a meeting.',
    color: 'from-pink-500 to-pink-600',
  },
]

export function Features() {
  return (
    <section id="features" className="py-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="font-display font-bold text-4xl sm:text-5xl text-white">
            Everything you need to <span className="gradient-text">meet better</span>
          </h2>
          <p className="mt-4 text-lg text-ink-300 max-w-2xl mx-auto">
            Eight powerful features. One clean interface. Zero compromises on security.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((f) => (
            <div
              key={f.title}
              className={`group relative glass rounded-2xl p-6 hover:scale-[1.02] transition-all duration-300 ${(f as any).highlight ? 'gradient-border lg:col-span-2' : ''}`}
            >
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${f.color} flex items-center justify-center mb-4 shadow-lg group-hover:scale-110 transition-transform`}>
                <f.icon size={24} className="text-white" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2 font-display">{f.title}</h3>
              <p className="text-sm text-ink-300 leading-relaxed">{f.desc}</p>
              {(f as any).highlight && (
                <div className="mt-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-400/10 border border-brand-400/20 text-xs font-medium text-brand-300">
                  <Sparkles size={12} /> Never seen before in any video app
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
