import { Navbar } from '@/components/landing/Navbar'
import { Hero } from '@/components/landing/Hero'
import { Features } from '@/components/landing/Features'
import { HowItWorks } from '@/components/landing/HowItWorks'
import { Footer } from '@/components/landing/Footer'

export function LandingPage() {
  return (
    <div className="min-h-screen bg-ink-950">
      <Navbar />
      <Hero />
      <Features />
      <HowItWorks />
      <section id="security" className="py-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="font-display font-bold text-4xl text-white mb-4">
            Your conversations are <span className="gradient-text">yours</span>
          </h2>
          <p className="text-lg text-ink-300 leading-relaxed">
            Every chat message is encrypted with AES-256-GCM in your browser before it ever
            touches our servers. The database has row-level security on every single table.
            We don't sell data, we don't run ads, and we don't see your messages in plaintext.
            Ever.
          </p>
        </div>
      </section>
      <section id="faq" className="py-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto">
          <h2 className="font-display font-bold text-4xl text-white text-center mb-12">FAQ</h2>
          <div className="space-y-4">
            {[
              { q: 'Is it really free?', a: 'Yes. No credit card, no trial timer, no hidden tier. All features are available to every account.' },
              { q: 'Do I need to install anything?', a: 'No. Speak\'n\'Listen runs entirely in your browser using WebRTC. Just open the link and you\'re in.' },
              { q: 'What is Meeting Pulse?', a: 'It\'s our signature feature — a real-time analytics dashboard that tracks speaking time equity, detects dead air, and shows whether your meeting is balanced or dominated by one voice. No other video app does this.' },
              { q: 'How many people can join?', a: 'Up to 20 participants per room. Video quality auto-adjusts based on your connection.' },
              { q: 'Are my messages really encrypted?', a: 'Yes. Chat messages are encrypted with AES-256-GCM using a key derived from the room code. The server only stores ciphertext.' },
            ].map((item) => (
              <div key={item.q} className="glass rounded-xl p-5">
                <h3 className="text-sm font-semibold text-white mb-1">{item.q}</h3>
                <p className="text-sm text-ink-300 leading-relaxed">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <Footer />
    </div>
  )
}
