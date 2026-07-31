import { useEffect, useRef, useState, useCallback } from 'react'
import { Eraser, Pen, Trash2, Download } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import type { StrokeData, WhiteboardStroke } from '@/lib/types'

interface WhiteboardProps {
  roomId: string
  userId: string
}

export function Whiteboard({ roomId, userId }: WhiteboardProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [color, setColor] = useState('#42c27a')
  const [width, setWidth] = useState(3)
  const [tool, setTool] = useState<'pen' | 'eraser'>('pen')
  const drawing = useRef(false)
  const currentStroke = useRef<StrokeData | null>(null)
  const strokesRef = useRef<WhiteboardStroke[]>([])
  const [strokeCount, setStrokeCount] = useState(0)

  const colors = ['#42c27a', '#ff7a3a', '#fcd34d', '#60a5fa', '#f472b6', '#ffffff', '#0c1626']

  const redraw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = '#0c1626'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    for (const stroke of strokesRef.current) {
      const data = stroke.stroke_data
      if (data.points.length < 2) continue
      ctx.beginPath()
      ctx.strokeStyle = data.tool === 'eraser' ? '#0c1626' : data.color
      ctx.lineWidth = data.tool === 'eraser' ? data.width * 4 : data.width
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.moveTo(data.points[0].x, data.points[0].y)
      for (let i = 1; i < data.points.length; i++) {
        ctx.lineTo(data.points[i].x, data.points[i].y)
      }
      ctx.stroke()
    }

    // Draw current stroke
    if (currentStroke.current && currentStroke.current.points.length > 1) {
      const data = currentStroke.current
      ctx.beginPath()
      ctx.strokeStyle = data.tool === 'eraser' ? '#0c1626' : data.color
      ctx.lineWidth = data.tool === 'eraser' ? data.width * 4 : data.width
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.moveTo(data.points[0].x, data.points[0].y)
      for (let i = 1; i < data.points.length; i++) {
        ctx.lineTo(data.points[i].x, data.points[i].y)
      }
      ctx.stroke()
    }
  }, [])

  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const parent = canvas.parentElement
    if (!parent) return
    canvas.width = parent.clientWidth
    canvas.height = parent.clientHeight
    redraw()
  }, [redraw])

  useEffect(() => {
    resizeCanvas()
    window.addEventListener('resize', resizeCanvas)
    return () => window.removeEventListener('resize', resizeCanvas)
  }, [resizeCanvas])

  // Load existing strokes
  useEffect(() => {
    ;(async () => {
      const { data } = await supabase
        .from('whiteboard_strokes')
        .select('*')
        .eq('room_id', roomId)
        .order('created_at', { ascending: true })
      if (data) {
        strokesRef.current = data as WhiteboardStroke[]
        setStrokeCount(strokesRef.current.length)
        redraw()
      }
    })()

    const sub = supabase
      .channel(`whiteboard-${roomId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'whiteboard_strokes', filter: `room_id=eq.${roomId}` }, (payload: any) => {
        const stroke = payload.new as WhiteboardStroke
        if (stroke.user_id !== userId) {
          strokesRef.current.push(stroke)
          setStrokeCount(strokesRef.current.length)
          redraw()
        }
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'whiteboard_strokes', filter: `room_id=eq.${roomId}` }, () => {
        strokesRef.current = strokesRef.current.filter((s) => s.room_id === roomId)
        // just reload
        supabase.from('whiteboard_strokes').select('*').eq('room_id', roomId).order('created_at', { ascending: true }).then(({ data }) => {
          strokesRef.current = (data as WhiteboardStroke[]) ?? []
          setStrokeCount(strokesRef.current.length)
          redraw()
        })
      })
      .subscribe()

    return () => { supabase.removeChannel(sub) }
  }, [roomId, userId, redraw])

  const getPos = (e: React.PointerEvent) => {
    const canvas = canvasRef.current!
    const rect = canvas.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }

  const startDraw = (e: React.PointerEvent) => {
    e.preventDefault()
    drawing.current = true
    const pos = getPos(e)
    currentStroke.current = { points: [pos], color, width, tool }
  }

  const draw = (e: React.PointerEvent) => {
    if (!drawing.current || !currentStroke.current) return
    e.preventDefault()
    const pos = getPos(e)
    currentStroke.current.points.push(pos)
    redraw()
  }

  const endDraw = async () => {
    if (!drawing.current || !currentStroke.current) return
    drawing.current = false
    const stroke = currentStroke.current
    currentStroke.current = null
    if (stroke.points.length < 2) return

    const { data } = await supabase.from('whiteboard_strokes').insert({
      room_id: roomId,
      user_id: userId,
      stroke_data: stroke,
    }).select('*').single()

    if (data) {
      strokesRef.current.push(data as WhiteboardStroke)
      setStrokeCount(strokesRef.current.length)
      redraw()
    }
  }

  const clearBoard = async () => {
    await supabase.from('whiteboard_strokes').delete().eq('room_id', roomId)
    strokesRef.current = []
    setStrokeCount(0)
    redraw()
  }

  const downloadBoard = () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const link = document.createElement('a')
    link.download = `whiteboard-${Date.now()}.png`
    link.href = canvas.toDataURL()
    link.click()
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2 px-4 py-2.5 border-b border-ink-600/20 flex-wrap">
        <button
          onClick={() => setTool('pen')}
          className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${tool === 'pen' ? 'bg-brand-500 text-white' : 'bg-ink-700 text-ink-300 hover:bg-ink-600'}`}
        >
          <Pen size={14} />
        </button>
        <button
          onClick={() => setTool('eraser')}
          className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${tool === 'eraser' ? 'bg-brand-500 text-white' : 'bg-ink-700 text-ink-300 hover:bg-ink-600'}`}
        >
          <Eraser size={14} />
        </button>

        <div className="flex items-center gap-1 ml-1">
          {colors.map((c) => (
            <button
              key={c}
              onClick={() => { setColor(c); setTool('pen') }}
              className={`w-6 h-6 rounded-full border-2 transition-transform ${color === c && tool === 'pen' ? 'border-white scale-110' : 'border-transparent hover:scale-110'}`}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>

        <input
          type="range" min={1} max={10} value={width}
          onChange={(e) => setWidth(Number(e.target.value))}
          className="w-16 accent-brand-400 ml-1"
        />

        <div className="ml-auto flex items-center gap-1">
          <button onClick={downloadBoard} className="w-8 h-8 rounded-lg bg-ink-700 text-ink-300 hover:bg-ink-600 flex items-center justify-center transition-colors" title="Download">
            <Download size={14} />
          </button>
          <button onClick={clearBoard} className="w-8 h-8 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 flex items-center justify-center transition-colors" title="Clear">
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      <div className="flex-1 relative overflow-hidden">
        <canvas
          ref={canvasRef}
          onPointerDown={startDraw}
          onPointerMove={draw}
          onPointerUp={endDraw}
          onPointerLeave={endDraw}
          className="absolute inset-0 touch-none cursor-crosshair"
        />
      </div>

      <div className="px-4 py-1.5 border-t border-ink-600/20 text-xs text-ink-400">
        {strokeCount} strokes • Live sync
      </div>
    </div>
  )
}
