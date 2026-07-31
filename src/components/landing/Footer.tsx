import { AudioLines, Github, Twitter, Linkedin } from 'lucide-react'
import { Link } from 'react-router-dom'

export function Footer() {
  return (
    <footer className="border-t border-ink-600/20 mt-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-brand-600 flex items-center justify-center">
                <AudioLines size={20} className="text-white" />
              </div>
              <span className="font-display font-bold text-lg text-white">
                Speak<span className="text-brand-400">'n'</span>Listen
              </span>
            </div>
            <p className="text-sm text-ink-400 max-w-sm leading-relaxed">
              Secure, encrypted video meetings with a collaborative whiteboard, file sharing,
              and Meeting Pulse — the first real-time speaking equity dashboard.
            </p>
            <div className="flex gap-3 mt-4">
              <a href="#" className="w-9 h-9 rounded-lg glass flex items-center justify-center text-ink-300 hover:text-white hover:border-brand-400/30 transition-colors"><Twitter size={16} /></a>
              <a href="#" className="w-9 h-9 rounded-lg glass flex items-center justify-center text-ink-300 hover:text-white hover:border-brand-400/30 transition-colors"><Github size={16} /></a>
              <a href="#" className="w-9 h-9 rounded-lg glass flex items-center justify-center text-ink-300 hover:text-white hover:border-brand-400/30 transition-colors"><Linkedin size={16} /></a>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-3">Product</h4>
            <ul className="space-y-2">
              <li><a href="#features" className="text-sm text-ink-400 hover:text-white transition-colors">Features</a></li>
              <li><a href="#how-it-works" className="text-sm text-ink-400 hover:text-white transition-colors">How it works</a></li>
              <li><a href="#security" className="text-sm text-ink-400 hover:text-white transition-colors">Security</a></li>
              <li><Link to="/auth" className="text-sm text-ink-400 hover:text-white transition-colors">Sign in</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-3">Company</h4>
            <ul className="space-y-2">
              <li><a href="#" className="text-sm text-ink-400 hover:text-white transition-colors">Privacy</a></li>
              <li><a href="#" className="text-sm text-ink-400 hover:text-white transition-colors">Terms</a></li>
              <li><a href="#" className="text-sm text-ink-400 hover:text-white transition-colors">Contact</a></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-ink-600/20 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-ink-400">© 2026 Speak'n'Listen. All rights reserved.</p>
          <p className="text-xs text-ink-400">Built with WebRTC, Supabase & end-to-end encryption.</p>
        </div>
      </div>
    </footer>
  )
}
