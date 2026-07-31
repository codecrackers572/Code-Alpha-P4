export interface Profile {
  id: string
  display_name: string
  avatar_url: string | null
  created_at: string
  updated_at: string
}

export interface Room {
  id: string
  name: string
  host_id: string
  room_code: string
  is_active: boolean
  max_participants: number
  created_at: string
  updated_at: string
}

export interface Message {
  id: string
  room_id: string
  user_id: string
  display_name: string
  content: string
  created_at: string
}

export interface SharedFile {
  id: string
  room_id: string
  user_id: string
  display_name: string
  file_name: string
  file_url: string
  file_size: number
  file_type: string
  created_at: string
}

export interface WhiteboardStroke {
  id: string
  room_id: string
  user_id: string
  stroke_data: StrokeData
  created_at: string
}

export interface StrokeData {
  points: { x: number; y: number }[]
  color: string
  width: number
  tool: 'pen' | 'eraser'
}

export interface MeetingParticipant {
  id: string
  room_id: string
  user_id: string
  display_name: string
  speak_seconds: number
  joined_at: string
  left_at: string | null
}
