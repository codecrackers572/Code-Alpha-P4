import { useState, type FormEvent } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { AudioLines, ArrowLeft, Loader2 } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

export function AuthPage() {
  const { signIn, signUp } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState<'signin' | 'signup'>('signup')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    if (mode === 'signup' && !displayName.trim()) {
      setError('Please enter your name')
      setLoading(false)
      return
    }
    const result = mode === 'signin'
      ? await signIn(email, password)
      : await signUp(email, password, displayName.trim())
    if (result.error) {
      setError(result.error)
      setLoading(false)
    } else {
      navigate('/dashboard')
    }
  }

  return (
    <div className="min-h-screen bg-ink-950 flex items-center justify-center px-4 relative overflow-hidden">
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-brand-500/15 rounded-full blur-[120px]" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent-500/10 rounded-full blur-[120px]" />

      <div className="relative w-full max-w-md">
        <Link to="/" className="flex items-center justify-center gap-2.5 mb-8 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-500 to-brand-600 flex items-center justify-center shadow-lg shadow-brand-500/30 group-hover:scale-110 transition-transform">
            <AudioLines size={22} className="text-white" />
          </div>
          <span className="font-display font-bold text-xl text-white">
            Speak<span className="text-brand-400">'n'</span>Listen
          </span>
        </Link>

        <div className="glass-strong rounded-2xl p-8 shadow-2xl">
          <div className="flex gap-2 mb-6 p-1 rounded-xl bg-ink-800/60">
            <button
              onClick={() => setMode('signup')}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${mode === 'signup' ? 'bg-brand-500 text-white' : 'text-ink-300 hover:text-white'}`}
            >
              Sign up
            </button>
            <button
              onClick={() => setMode('signin')}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${mode === 'signin' ? 'bg-brand-500 text-white' : 'text-ink-300 hover:text-white'}`}
            >
              Sign in
            </button>
          </div>

          <h1 className="text-2xl font-bold text-white mb-1 font-display">
            {mode === 'signup' ? 'Create your account' : 'Welcome back'}
          </h1>
          <p className="text-sm text-ink-400 mb-6">
            {mode === 'signup' ? 'Free forever. No credit card.' : 'Sign in to join or start a meeting.'}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <Input
                label="Display name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Awais"
                required
              />
            )}
            <Input
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
            <Input
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              minLength={6}
              required
            />
            {error && <p className="text-sm text-red-400">{error}</p>}
            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading ? <Loader2 size={18} className="animate-spin" /> : mode === 'signup' ? 'Create account' : 'Sign in'}
            </Button>
          </form>
        </div>

        <Link to="/" className="mt-6 flex items-center justify-center gap-1.5 text-sm text-ink-400 hover:text-white transition-colors">
          <ArrowLeft size={14} /> Back to home
        </Link>
      </div>
    </div>
  )
}
