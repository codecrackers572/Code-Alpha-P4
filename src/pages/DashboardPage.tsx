import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { AudioLines, Plus, LogOut, ArrowRight, Clock, Users, Copy, Check } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { copyTextToClipboard } from '@/lib/browser'
import type { Room } from '@/lib/types'

export function DashboardPage() {
  const { user, profile, signOut } = useAuth()
  const navigate = useNavigate()
  const [rooms, setRooms] = useState<Room[]>([])
  const [joinCode, setJoinCode] = useState('')
  const [newRoomName, setNewRoomName] = useState('')
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)

  useEffect(() => {
    loadRooms()
  }, [])

  const loadRooms = async () => {
    const { data } = await supabase
      .from('rooms')
      .select('*')
      .eq('host_id', user?.id)
      .order('created_at', { ascending: false })
    if (data) setRooms(data as Room[])
  }

  const createRoom = async (e: FormEvent) => {
    e.preventDefault()
    if (!newRoomName.trim() || !user) return
    setCreating(true)
    setError(null)
    try {
      const { data, error } = await supabase
        .from('rooms')
        .insert({ name: newRoomName.trim(), host_id: user.id })
        .select('*')
        .single()
      if (error) throw error
      if (data) {
        setNewRoomName('')
        navigate(`/meeting/${data.id}`)
      }
    } catch (e: any) {
      setError(e?.message ?? 'Failed to create room')
    } finally {
      setCreating(false)
    }
  }

  const joinByCode = async (e: FormEvent) => {
    e.preventDefault()
    if (!joinCode.trim()) return
    setError(null)
    const code = joinCode.trim().toUpperCase()
    const { data } = await supabase
      .from('rooms')
      .select('id')
      .eq('room_code', code)
      .maybeSingle()
    if (data) {
      navigate(`/meeting/${data.id}`)
    } else {
      setError('No room found with that code')
    }
  }

  const copyCode = async (code: string) => {
    const ok = await copyTextToClipboard(code)
    if (ok) {
      setCopied(code)
      setTimeout(() => setCopied(null), 2000)
    }
  }

  return (
    <div className="min-h-screen bg-ink-950">
      {/* Header */}
      <header className="glass border-b border-ink-600/20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-brand-600 flex items-center justify-center">
              <AudioLines size={20} className="text-white" />
            </div>
            <span className="font-display font-bold text-lg text-white">
              Speak<span className="text-brand-400">'n'</span>Listen
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-ink-300 hidden sm:block">Hi, {profile?.display_name ?? 'there'}</span>
            <Button size="sm" variant="ghost" onClick={signOut}><LogOut size={16} /> Sign out</Button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <h1 className="font-display font-bold text-3xl text-white mb-2">Dashboard</h1>
        <p className="text-ink-400 mb-8">Start a new meeting or join one with a code.</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {/* Create room */}
          <div className="glass rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-10 h-10 rounded-xl bg-brand-500/20 flex items-center justify-center">
                <Plus size={20} className="text-brand-400" />
              </div>
              <h2 className="text-lg font-bold text-white font-display">Start a meeting</h2>
            </div>
            <form onSubmit={createRoom} className="space-y-3">
              <Input
                value={newRoomName}
                onChange={(e) => setNewRoomName(e.target.value)}
                placeholder="Meeting name (e.g. Team Standup)"
                required
              />
              {error && <p className="text-sm text-red-400">{error}</p>}
              <Button type="submit" size="md" className="w-full" disabled={creating}>
                {creating ? 'Creating…' : 'Create & enter'} <ArrowRight size={16} />
              </Button>
            </form>
          </div>

          {/* Join room */}
          <div className="glass rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-10 h-10 rounded-xl bg-accent-500/20 flex items-center justify-center">
                <Users size={20} className="text-accent-400" />
              </div>
              <h2 className="text-lg font-bold text-white font-display">Join with code</h2>
            </div>
            <form onSubmit={joinByCode} className="space-y-3">
              <Input
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                placeholder="Enter room code (e.g. ABC12345)"
                required
              />
              <Button type="submit" size="md" variant="outline" className="w-full">
                Join meeting
              </Button>
            </form>
          </div>
        </div>

        {/* Previous rooms */}
        {rooms.length > 0 && (
          <div>
            <h2 className="text-lg font-bold text-white mb-4 font-display">Your meetings</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {rooms.map((room) => (
                <div key={room.id} className="glass rounded-xl p-5 hover:border-brand-400/30 transition-colors cursor-pointer" onClick={() => navigate(`/meeting/${room.id}`)}>
                  <h3 className="text-sm font-semibold text-white mb-1">{room.name}</h3>
                  <div className="flex items-center gap-2 text-xs text-ink-400 mb-3">
                    <Clock size={12} />
                    {new Date(room.created_at).toLocaleDateString()}
                  </div>
                  <div className="flex items-center justify-between">
                    <button
                      onClick={(e) => { e.stopPropagation(); copyCode(room.room_code) }}
                      className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-ink-800/60 text-xs text-ink-200 hover:bg-ink-700 transition-colors font-mono"
                    >
                      {copied === room.room_code ? <Check size={12} className="text-brand-400" /> : <Copy size={12} />}
                      {room.room_code}
                    </button>
                    <ArrowRight size={14} className="text-ink-400" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
