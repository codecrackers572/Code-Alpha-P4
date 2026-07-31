import { UserPlus, Link2, Video } from 'lucide-react'

const steps = [
  {
    icon: UserPlus,
    step: '01',
    title: 'Create an account',
    desc: 'Sign up in seconds with just an email and password. No credit card, no trial timer.',
  },
  {
    icon: Link2,
    step: '02',
    title: 'Start or join a room',
    desc: 'Click "New meeting" to get a shareable link and room code, or paste a code to join.',
  },
  {
    icon: Video,
    step: '03',
    title: 'Meet, chat & collaborate',
    desc: 'Video, screen share, whiteboard, files, encrypted chat, and Meeting Pulse — all live.',
  },
]

export function HowItWorks() {
  return (
    <section id="how-it-works" className="py-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="font-display font-bold text-4xl sm:text-5xl text-white">
            Three steps. <span className="gradient-text">That's it.</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {steps.map((s, i) => (
            <div key={s.step} className="relative">
              {i < steps.length - 1 && (
                <div className="hidden md:block absolute top-12 left-full w-full h-px bg-gradient-to-r from-brand-400/40 to-transparent -translate-x-8" />
              )}
              <div className="glass rounded-2xl p-8 text-center hover:border-brand-400/30 transition-colors">
                <div className="relative inline-flex mb-6">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-600 flex items-center justify-center shadow-lg shadow-brand-500/30">
                    <s.icon size={28} className="text-white" />
                  </div>
                  <span className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-accent-500 text-white text-xs font-bold flex items-center justify-center">
                    {s.step}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white mb-2 font-display">{s.title}</h3>
                <p className="text-sm text-ink-300 leading-relaxed">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
