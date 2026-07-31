import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { AudioLines, Menu, X } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/Button'

export function Navbar() {
  const { user, profile, signOut } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const navigate = useNavigate()

  return (
    <nav className="fixed top-0 left-0 right-0 z-40 glass border-b border-ink-600/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="relative">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-brand-600 flex items-center justify-center shadow-lg shadow-brand-500/30 group-hover:scale-110 transition-transform">
                <AudioLines size={20} className="text-white" />
              </div>
              <div className="absolute -inset-0.5 rounded-xl bg-brand-400/30 blur opacity-0 group-hover:opacity-100 transition-opacity -z-10" />
            </div>
            <span className="font-display font-bold text-lg text-white">
              Speak<span className="text-brand-400">'n'</span>Listen
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-sm text-ink-300 hover:text-white transition-colors">Features</a>
            <a href="#how-it-works" className="text-sm text-ink-300 hover:text-white transition-colors">How it works</a>
            <a href="#security" className="text-sm text-ink-300 hover:text-white transition-colors">Security</a>
            <a href="#faq" className="text-sm text-ink-300 hover:text-white transition-colors">FAQ</a>
          </div>

          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <>
                <span className="text-sm text-ink-300">Hi, {profile?.display_name ?? 'there'}</span>
                <Button size="sm" onClick={() => navigate('/dashboard')}>Dashboard</Button>
                <Button size="sm" variant="ghost" onClick={signOut}>Sign out</Button>
              </>
            ) : (
              <>
                <Button size="sm" variant="ghost" onClick={() => navigate('/auth')}>Sign in</Button>
                <Button size="sm" onClick={() => navigate('/auth')}>Get started</Button>
              </>
            )}
          </div>

          <button className="md:hidden p-2 text-ink-200" onClick={() => setMobileOpen(!mobileOpen)}>
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden glass-strong border-t border-ink-600/20 px-4 py-4 space-y-3 animate-slide-up">
          <a href="#features" onClick={() => setMobileOpen(false)} className="block text-sm text-ink-300 hover:text-white">Features</a>
          <a href="#how-it-works" onClick={() => setMobileOpen(false)} className="block text-sm text-ink-300 hover:text-white">How it works</a>
          <a href="#security" onClick={() => setMobileOpen(false)} className="block text-sm text-ink-300 hover:text-white">Security</a>
          <a href="#faq" onClick={() => setMobileOpen(false)} className="block text-sm text-ink-300 hover:text-white">FAQ</a>
          <div className="pt-2 flex gap-2">
            {user ? (
              <Button size="sm" className="flex-1" onClick={() => navigate('/dashboard')}>Dashboard</Button>
            ) : (
              <>
                <Button size="sm" variant="ghost" className="flex-1" onClick={() => navigate('/auth')}>Sign in</Button>
                <Button size="sm" className="flex-1" onClick={() => navigate('/auth')}>Get started</Button>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  )
}
