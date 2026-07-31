import { useEffect, useRef, useState } from 'react'
import { Send, Lock } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { encryptMessage, decryptMessage } from '@/lib/crypto'
import type { Message } from '@/lib/types'

interface ChatProps {
  roomId: string
  roomCode: string
  userId: string
  displayName: string
}

interface DecryptedMessage extends Message {
  decrypted: string
}

export function Chat({ roomId, roomCode, userId, displayName }: ChatProps) {
  const [messages, setMessages] = useState<DecryptedMessage[]>([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // Load existing messages
    ;(async () => {
      const { data } = await supabase
        .from('messages')
        .select('*')
        .eq('room_id', roomId)
        .order('created_at', { ascending: true })
        .limit(100)
      if (data) {
        const decrypted = await Promise.all(
          (data as Message[]).map(async (m) => ({
            ...m,
            decrypted: await decryptMessage(m.content, roomCode),
          })),
        )
        setMessages(decrypted)
      }
    })()

    const sub = supabase
      .channel(`chat-${roomId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `room_id=eq.${roomId}` }, async (payload: any) => {
        const msg = payload.new as Message
        const decrypted = await decryptMessage(msg.content, roomCode)
        setMessages((prev) => [...prev, { ...msg, decrypted }])
      })
      .subscribe()

    return () => { supabase.removeChannel(sub) }
  }, [roomId, roomCode])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages])

  const send = async () => {
    if (!input.trim() || sending) return
    setSending(true)
    const plain = input.trim()
    setInput('')
    try {
      const encrypted = await encryptMessage(plain, roomCode)
      await supabase.from('messages').insert({
        room_id: roomId,
        user_id: userId,
        display_name: displayName,
        content: encrypted,
      })
    } catch {
      setInput(plain)
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-ink-600/20">
        <Lock size={14} className="text-brand-400" />
        <span className="text-sm font-semibold text-white">Encrypted chat</span>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto scrollbar-thin p-4 space-y-3">
        {messages.length === 0 && (
          <div className="text-center text-sm text-ink-400 mt-8">
            No messages yet. Say hello — it's end-to-end encrypted.
          </div>
        )}
        {messages.map((m) => {
          const isOwn = m.user_id === userId
          return (
            <div key={m.id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] ${isOwn ? 'order-2' : ''}`}>
                {!isOwn && <span className="text-xs text-ink-400 mb-1 block">{m.display_name}</span>}
                <div className={`px-3 py-2 rounded-2xl text-sm ${isOwn ? 'bg-brand-500 text-white rounded-br-md' : 'bg-ink-700 text-ink-100 rounded-bl-md'}`}>
                  {m.decrypted}
                </div>
                <span className={`text-[10px] text-ink-500 mt-0.5 block ${isOwn ? 'text-right' : ''}`}>
                  {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            </div>
          )
        })}
      </div>

      <div className="p-3 border-t border-ink-600/20 flex items-center gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
          placeholder="Type a message…"
          className="flex-1 px-3 py-2 rounded-xl bg-ink-800/60 border border-ink-600/30 text-sm text-ink-50 placeholder-ink-400 focus:outline-none focus:ring-1 focus:ring-brand-400/40"
        />
        <button
          onClick={send}
          disabled={!input.trim() || sending}
          className="w-9 h-9 rounded-xl bg-brand-500 text-white flex items-center justify-center hover:bg-brand-400 disabled:opacity-40 transition-colors active:scale-95"
        >
          <Send size={16} />
        </button>
      </div>
    </div>
  )
}
