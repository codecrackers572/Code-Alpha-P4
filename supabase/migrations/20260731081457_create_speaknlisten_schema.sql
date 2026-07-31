/*
# Speak'n'Listen — Full Schema

## Summary
Creates all tables required for the video conferencing + collaboration platform.

## New Tables

### profiles
Stores user display names and avatars, linked to Supabase auth users.
- id (uuid, PK, references auth.users)
- display_name (text)
- avatar_url (text, nullable)
- created_at / updated_at (timestamps)

### rooms
Meeting rooms that users can create and join.
- id (uuid, PK)
- name (text) — room display name
- host_id (uuid, references auth.users) — room creator
- room_code (text, unique) — short invite code (e.g. "ABC12345")
- is_active (boolean)
- max_participants (int, default 20)
- created_at / updated_at (timestamps)

### messages
Encrypted real-time chat messages within a room.
- id (uuid, PK)
- room_id (uuid, FK → rooms)
- user_id (uuid, FK → auth.users, DEFAULT auth.uid())
- display_name (text)
- content (text) — AES-GCM encrypted
- created_at (timestamp)

### shared_files
Files uploaded and shared in a meeting room.
- id (uuid, PK)
- room_id (uuid, FK → rooms)
- user_id (uuid, FK → auth.users, DEFAULT auth.uid())
- display_name (text)
- file_name (text)
- file_url (text)
- file_size (bigint)
- file_type (text)
- created_at (timestamp)

### whiteboard_strokes
Stores collaborative whiteboard drawing strokes.
- id (uuid, PK)
- room_id (uuid, FK → rooms)
- user_id (uuid, FK → auth.users, DEFAULT auth.uid())
- stroke_data (jsonb)
- created_at (timestamp)

### meeting_participants
Tracks who joined each meeting and speaking time (for Meeting Pulse feature).
- id (uuid, PK)
- room_id (uuid, FK → rooms)
- user_id (uuid, FK → auth.users, DEFAULT auth.uid())
- display_name (text)
- speak_seconds (int, default 0)
- joined_at (timestamp)
- left_at (timestamp, nullable)
- UNIQUE(room_id, user_id)

## Security
- RLS enabled on all tables.
- Profiles: owner-scoped CRUD.
- Rooms: any authenticated user can read/create; only host can update/delete.
- Messages, files, strokes, participants: any authenticated user can read/insert room data; only the owner can update/delete their own rows.
*/

-- PROFILES
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  avatar_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_profiles" ON profiles;
CREATE POLICY "select_profiles" ON profiles FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "insert_profiles" ON profiles;
CREATE POLICY "insert_profiles" ON profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "update_profiles" ON profiles;
CREATE POLICY "update_profiles" ON profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "delete_profiles" ON profiles;
CREATE POLICY "delete_profiles" ON profiles FOR DELETE TO authenticated USING (auth.uid() = id);

-- ROOMS
CREATE TABLE IF NOT EXISTS rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  host_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  room_code text UNIQUE NOT NULL DEFAULT upper(substring(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  is_active boolean DEFAULT true,
  max_participants int DEFAULT 20,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_rooms" ON rooms;
CREATE POLICY "select_rooms" ON rooms FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "insert_rooms" ON rooms;
CREATE POLICY "insert_rooms" ON rooms FOR INSERT TO authenticated WITH CHECK (auth.uid() = host_id);

DROP POLICY IF EXISTS "update_rooms" ON rooms;
CREATE POLICY "update_rooms" ON rooms FOR UPDATE TO authenticated USING (auth.uid() = host_id) WITH CHECK (auth.uid() = host_id);

DROP POLICY IF EXISTS "delete_rooms" ON rooms;
CREATE POLICY "delete_rooms" ON rooms FOR DELETE TO authenticated USING (auth.uid() = host_id);

-- MESSAGES
CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  content text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_messages" ON messages;
CREATE POLICY "select_messages" ON messages FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "insert_messages" ON messages;
CREATE POLICY "insert_messages" ON messages FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_messages" ON messages;
CREATE POLICY "update_messages" ON messages FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_messages" ON messages;
CREATE POLICY "delete_messages" ON messages FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- SHARED FILES
CREATE TABLE IF NOT EXISTS shared_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  file_name text NOT NULL,
  file_url text NOT NULL,
  file_size bigint NOT NULL DEFAULT 0,
  file_type text NOT NULL DEFAULT 'application/octet-stream',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE shared_files ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_shared_files" ON shared_files;
CREATE POLICY "select_shared_files" ON shared_files FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "insert_shared_files" ON shared_files;
CREATE POLICY "insert_shared_files" ON shared_files FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_shared_files" ON shared_files;
CREATE POLICY "update_shared_files" ON shared_files FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_shared_files" ON shared_files;
CREATE POLICY "delete_shared_files" ON shared_files FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- WHITEBOARD STROKES
CREATE TABLE IF NOT EXISTS whiteboard_strokes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  stroke_data jsonb NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE whiteboard_strokes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_whiteboard_strokes" ON whiteboard_strokes;
CREATE POLICY "select_whiteboard_strokes" ON whiteboard_strokes FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "insert_whiteboard_strokes" ON whiteboard_strokes;
CREATE POLICY "insert_whiteboard_strokes" ON whiteboard_strokes FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_whiteboard_strokes" ON whiteboard_strokes;
CREATE POLICY "update_whiteboard_strokes" ON whiteboard_strokes FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_whiteboard_strokes" ON whiteboard_strokes;
CREATE POLICY "delete_whiteboard_strokes" ON whiteboard_strokes FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- MEETING PARTICIPANTS
CREATE TABLE IF NOT EXISTS meeting_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  speak_seconds int DEFAULT 0,
  joined_at timestamptz DEFAULT now(),
  left_at timestamptz,
  UNIQUE(room_id, user_id)
);

ALTER TABLE meeting_participants ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_meeting_participants" ON meeting_participants;
CREATE POLICY "select_meeting_participants" ON meeting_participants FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "insert_meeting_participants" ON meeting_participants;
CREATE POLICY "insert_meeting_participants" ON meeting_participants FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_meeting_participants" ON meeting_participants;
CREATE POLICY "update_meeting_participants" ON meeting_participants FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_meeting_participants" ON meeting_participants;
CREATE POLICY "delete_meeting_participants" ON meeting_participants FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- INDEXES
CREATE INDEX IF NOT EXISTS idx_rooms_host_id ON rooms(host_id);
CREATE INDEX IF NOT EXISTS idx_rooms_room_code ON rooms(room_code);
CREATE INDEX IF NOT EXISTS idx_messages_room_id ON messages(room_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at);
CREATE INDEX IF NOT EXISTS idx_shared_files_room_id ON shared_files(room_id);
CREATE INDEX IF NOT EXISTS idx_whiteboard_strokes_room_id ON whiteboard_strokes(room_id);
CREATE INDEX IF NOT EXISTS idx_meeting_participants_room_id ON meeting_participants(room_id);

-- STORAGE BUCKET for meeting files
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'meeting-files',
  'meeting-files',
  true,
  52428800,
  ARRAY['image/jpeg','image/png','image/gif','image/webp','application/pdf','text/plain','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','video/mp4','audio/mpeg','application/zip']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "storage_select_meeting_files" ON storage.objects;
CREATE POLICY "storage_select_meeting_files" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'meeting-files');

DROP POLICY IF EXISTS "storage_insert_meeting_files" ON storage.objects;
CREATE POLICY "storage_insert_meeting_files" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'meeting-files');

DROP POLICY IF EXISTS "storage_delete_meeting_files" ON storage.objects;
CREATE POLICY "storage_delete_meeting_files" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'meeting-files');
