-- ZACKERZ — 0004: chat channels, news, calendar, and WebRTC call scaffolding.
--
-- ADDITIVE and IDEMPOTENT. Every statement is CREATE ... IF NOT EXISTS or an
-- ON CONFLICT no-op, so this file is safe to paste into the Supabase SQL editor
-- and re-run. It does NOT alter the existing messages/users/chapters tables.
--
-- NOTE ON IDS: each table's own primary key is a uuid (default gen_random_uuid()),
-- and intra-feature references (channel_id, message_id, reply_to, room_id,
-- cover_attachment_id) are uuid. Columns that reference a USER, however, are
-- `integer` to match the existing `users.id` (integer). No FOREIGN KEY
-- constraints to users are declared, consistent with the existing migrations.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================ Chat ============================

CREATE TABLE IF NOT EXISTS chat_channels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE,
  name text,
  type text,
  is_global boolean DEFAULT false,
  created_by integer,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS chat_channel_members (
  channel_id uuid,
  user_id integer,
  role text,
  joined_at timestamptz DEFAULT now(),
  PRIMARY KEY (channel_id, user_id)
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id uuid,
  sender_id integer,
  kind text DEFAULT 'text' CHECK (kind IN ('text','voice','file','news','call','system')),
  body text,
  metadata jsonb,
  reply_to uuid,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz,
  deleted_at timestamptz
);

CREATE TABLE IF NOT EXISTS chat_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid,
  owner_id integer,
  bucket text,
  path text,
  filename text,
  mime_type text,
  size_bytes bigint,
  duration_seconds numeric,
  created_at timestamptz DEFAULT now()
);

-- ============================ News ============================

CREATE TABLE IF NOT EXISTS news_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text,
  slug text UNIQUE,
  excerpt text,
  body text,
  cover_attachment_id uuid,
  status text DEFAULT 'draft',
  author_id integer,
  published_at timestamptz,
  pinned boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz
);

-- ========================== Calendar ==========================

CREATE TABLE IF NOT EXISTS calendar_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id integer,
  provider text,
  access_token_encrypted text,
  refresh_token_encrypted text,
  scope text,
  expires_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz
);

CREATE TABLE IF NOT EXISTS calendar_import_feeds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id integer,
  url text,
  etag text,
  last_synced_at timestamptz,
  status text,
  last_error text
);

CREATE TABLE IF NOT EXISTS calendar_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id integer,
  source text,
  external_id text,
  title text,
  description text,
  starts_at timestamptz,
  ends_at timestamptz,
  timezone text,
  location text,
  visibility text,
  metadata jsonb
);

CREATE TABLE IF NOT EXISTS calendar_feed_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id integer,
  token_hash text,
  label text,
  created_at timestamptz DEFAULT now(),
  revoked_at timestamptz
);

-- ========================== WebRTC ============================

CREATE TABLE IF NOT EXISTS webrtc_call_rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id uuid,
  created_by integer,
  title text,
  status text,
  started_at timestamptz,
  ended_at timestamptz
);

CREATE TABLE IF NOT EXISTS webrtc_call_participants (
  room_id uuid,
  user_id integer,
  peer_id text,
  joined_at timestamptz,
  left_at timestamptz,
  status text,
  PRIMARY KEY (room_id, user_id)
);

-- =========================== Indexes ==========================

CREATE INDEX IF NOT EXISTS chat_messages_channel_created_idx
  ON chat_messages (channel_id, created_at);
CREATE INDEX IF NOT EXISTS chat_channel_members_user_idx
  ON chat_channel_members (user_id);
CREATE INDEX IF NOT EXISTS news_posts_status_published_idx
  ON news_posts (status, published_at);
CREATE INDEX IF NOT EXISTS calendar_events_user_starts_idx
  ON calendar_events (user_id, starts_at);
CREATE INDEX IF NOT EXISTS webrtc_call_participants_room_idx
  ON webrtc_call_participants (room_id);

-- ===================== Seed: global channel ===================

INSERT INTO chat_channels (slug, name, type, is_global)
VALUES ('global', 'ZACKERZ Chat', 'public', true)
ON CONFLICT (slug) DO NOTHING;
