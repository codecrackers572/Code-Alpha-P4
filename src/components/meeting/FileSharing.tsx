import { useEffect, useRef, useState } from 'react'
import { Download, FileText, Image, File, Upload, Trash2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import type { SharedFile } from '@/lib/types'

interface FileSharingProps {
  roomId: string
  userId: string
  displayName: string
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function getFileIcon(type: string) {
  if (type.startsWith('image/')) return Image
  if (type.includes('pdf') || type.includes('text') || type.includes('document') || type.includes('sheet')) return FileText
  return File
}

export function FileSharing({ roomId, userId, displayName }: FileSharingProps) {
  const [files, setFiles] = useState<SharedFile[]>([])
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    ;(async () => {
      const { data } = await supabase
        .from('shared_files')
        .select('*')
        .eq('room_id', roomId)
        .order('created_at', { ascending: false })
      if (data) setFiles(data as SharedFile[])
    })()

    const sub = supabase
      .channel(`files-${roomId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'shared_files', filter: `room_id=eq.${roomId}` }, (payload: any) => {
        setFiles((prev) => [payload.new as SharedFile, ...prev])
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'shared_files', filter: `room_id=eq.${roomId}` }, (payload: any) => {
        setFiles((prev) => prev.filter((f) => f.id !== payload.old.id))
      })
      .subscribe()

    return () => { supabase.removeChannel(sub) }
  }, [roomId])

  const upload = async (file: File) => {
    if (file.size > 50 * 1024 * 1024) {
      setError('File too large (max 50 MB)')
      return
    }
    setUploading(true)
    setError(null)
    try {
      const ext = file.name.split('.').pop()
      const path = `${roomId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`
      const { error: upErr } = await supabase.storage.from('meeting-files').upload(path, file)
      if (upErr) throw upErr
      const { data: urlData } = supabase.storage.from('meeting-files').getPublicUrl(path)
      await supabase.from('shared_files').insert({
        room_id: roomId,
        user_id: userId,
        display_name: displayName,
        file_name: file.name,
        file_url: urlData.publicUrl,
        file_size: file.size,
        file_type: file.type || 'application/octet-stream',
      })
    } catch (e: any) {
      setError(e?.message ?? 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  const remove = async (file: SharedFile) => {
    const path = file.file_url.split('/meeting-files/')[1]
    if (path) await supabase.storage.from('meeting-files').remove([path])
    await supabase.from('shared_files').delete().eq('id', file.id)
    setFiles((prev) => prev.filter((f) => f.id !== file.id))
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-ink-600/20">
        <Upload size={14} className="text-brand-400" />
        <span className="text-sm font-semibold text-white">Shared files</span>
      </div>

      <div className="p-3">
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = '' }}
        />
        <button
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="w-full py-6 rounded-xl border-2 border-dashed border-ink-600/40 hover:border-brand-400/40 text-ink-400 hover:text-brand-300 transition-colors flex flex-col items-center gap-2 disabled:opacity-50"
        >
          {uploading ? (
            <span className="text-sm">Uploading…</span>
          ) : (
            <>
              <Upload size={24} />
              <span className="text-sm">Click to upload (max 50 MB)</span>
            </>
          )}
        </button>
        {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin px-3 pb-3 space-y-2">
        {files.length === 0 && (
          <div className="text-center text-sm text-ink-400 mt-4">No files shared yet.</div>
        )}
        {files.map((f) => {
          const Icon = getFileIcon(f.file_type)
          const isOwn = f.user_id === userId
          return (
            <div key={f.id} className="glass rounded-xl p-3 flex items-center gap-3 group hover:border-brand-400/20 transition-colors">
              <div className="w-10 h-10 rounded-lg bg-ink-700 flex items-center justify-center flex-shrink-0">
                <Icon size={18} className="text-brand-400" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-ink-100 truncate">{f.file_name}</p>
                <p className="text-xs text-ink-400">{f.display_name} • {formatSize(f.file_size)}</p>
              </div>
              <div className="flex items-center gap-1">
                <a href={f.file_url} target="_blank" rel="noopener noreferrer" className="w-8 h-8 rounded-lg bg-ink-700 text-ink-300 hover:bg-brand-500 hover:text-white flex items-center justify-center transition-colors" title="Download">
                  <Download size={14} />
                </a>
                {isOwn && (
                  <button onClick={() => remove(f)} className="w-8 h-8 rounded-lg bg-ink-700 text-ink-300 hover:bg-red-500 hover:text-white flex items-center justify-center transition-colors" title="Delete">
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
