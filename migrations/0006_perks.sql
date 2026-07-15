-- ZACKERZ Perks module v1 — internal bookkeeping for the member value program.
-- See zackerz-perks-superprompt.md (§5 deep-dives, §6 architecture, §7 the
-- Flight Deck vs Universe split) and shared/perks.ts (the canonical perk list,
-- which seeds perk_definitions below).
--
-- Master strategy: the order procures tools at the company level and passes
-- them to members free. Metered perks (AI, translation, image) are proxied
-- through the backend and capped per member via perk_usage; seat perks
-- (1Password, Coursera, Priority Pass) are provisioned in member_perk_access;
-- credentials (merits/Levels as portable proof) are recorded in
-- member_credentials.
--
-- V1 is scaffold only: no real vendor API keys or secrets are introduced. The
-- Flight Deck reads mock summaries (see server/perks.ts) until the V2 proxy
-- (/api/perks/*) and live Supabase counters are wired.
--
-- Authorization is enforced in the Express API layer (anon key, no Supabase
-- auth session), mirroring merit_awards (migrations/0002_merits.sql). RLS is
-- enabled and grants anon/authenticated access; the real admin-only checks
-- live in the routes (requireAuth + requireAdmin).

-- ---------------------------------------------------------------------------
-- perk_definitions — config/catalog for every known perk (seeded from
-- shared/perks.ts). category: metered|seat|external|credential.
-- surface: flight_deck|universe|external. unit: tokens|chars|images|minutes|
-- queries|seats (NULL for non-metered perks).
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS perk_definitions (
  key TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('metered','seat','external','credential')),
  surface TEXT NOT NULL CHECK (surface IN ('flight_deck','universe','external')),
  description TEXT NOT NULL DEFAULT '',
  default_quota INTEGER,
  unit TEXT CHECK (unit IS NULL OR unit IN ('tokens','chars','images','minutes','queries','seats')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- perk_usage — per-member metered usage counters for one quota period.
-- Before each proxied call the backend checks used < limit, then increments.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS perk_usage (
  id BIGSERIAL PRIMARY KEY,
  member_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  perk_key TEXT NOT NULL REFERENCES perk_definitions(key) ON DELETE CASCADE,
  period_start DATE NOT NULL DEFAULT CURRENT_DATE,
  used INTEGER NOT NULL DEFAULT 0,
  "limit" INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS perk_usage_member_perk_period_key
  ON perk_usage (member_id, perk_key, period_start);
CREATE INDEX IF NOT EXISTS perk_usage_member_id_idx ON perk_usage (member_id);

-- ---------------------------------------------------------------------------
-- perk_costs — append-only usage/cost log. One row per proxied call, with the
-- billed unit count and an estimated cost in integer cents (avoids float
-- rounding). Powers the Usage & Costs budget view.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS perk_costs (
  id BIGSERIAL PRIMARY KEY,
  member_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  perk_key TEXT NOT NULL REFERENCES perk_definitions(key) ON DELETE CASCADE,
  unit_count INTEGER NOT NULL DEFAULT 0,
  cost_estimate_cents INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS perk_costs_perk_key_idx ON perk_costs (perk_key);
CREATE INDEX IF NOT EXISTS perk_costs_created_at_idx ON perk_costs (created_at);

-- ---------------------------------------------------------------------------
-- member_perk_access — provisioning status per member for seat/external perks.
-- status: active|revoked|pending. Provisioned on membership/Level-up, revoked
-- on offboarding/downgrade.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS member_perk_access (
  id BIGSERIAL PRIMARY KEY,
  member_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  perk_key TEXT NOT NULL REFERENCES perk_definitions(key) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('active','revoked','pending')),
  provisioned_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS member_perk_access_member_perk_key
  ON member_perk_access (member_id, perk_key);
CREATE INDEX IF NOT EXISTS member_perk_access_member_id_idx
  ON member_perk_access (member_id);

-- ---------------------------------------------------------------------------
-- member_credentials — issued verifiable credentials (merit badges / Levels as
-- portable proof; see §5.2). credential_type mirrors a perk_key or a merit key.
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS member_credentials (
  id BIGSERIAL PRIMARY KEY,
  member_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  credential_type TEXT NOT NULL,
  credential_url TEXT,
  credential_id TEXT,
  status TEXT NOT NULL DEFAULT 'issued' CHECK (status IN ('issued','revoked','pending')),
  issued_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS member_credentials_member_id_idx
  ON member_credentials (member_id);

-- ---------------------------------------------------------------------------
-- RLS — enabled with permissive anon/authenticated policies, matching the rest
-- of the schema. Authorization is enforced in Express (requireAdmin), not here.
-- ---------------------------------------------------------------------------
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'perk_definitions','perk_usage','perk_costs',
    'member_perk_access','member_credentials'
  ] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I', t || '_select', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR SELECT TO anon, authenticated USING (true)', t || '_select', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I', t || '_insert', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR INSERT TO anon, authenticated WITH CHECK (true)', t || '_insert', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I', t || '_update', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true)', t || '_update', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I', t || '_delete', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR DELETE TO anon, authenticated USING (true)', t || '_delete', t);
  END LOOP;
END $$;

-- ---------------------------------------------------------------------------
-- Seed perk_definitions from the canonical list in shared/perks.ts. Idempotent:
-- ON CONFLICT keeps the catalog in sync on re-run.
-- ---------------------------------------------------------------------------
INSERT INTO perk_definitions (key, name, category, surface, description, default_quota, unit) VALUES
  ('ai_concierge', 'AI Concierge', 'metered', 'universe', 'Members-only AI assistant — club info, mentorship matching, merit guidance.', 50, 'queries'),
  ('ai_image', 'AI Image Generation', 'metered', 'universe', 'Avatars, club banners, event art and Universe visuals.', 20, 'images'),
  ('translation', 'Translation', 'metered', 'universe', 'Real-time translation for a 40-country membership. Aggressively cached.', 200000, 'chars'),
  ('voice_transcription', 'Voice & Transcription', 'metered', 'universe', 'Transcribe events and voice messages; optional AI voice.', 120, 'minutes'),
  ('research', 'Research', 'metered', 'universe', 'Members-only cited answer engine.', 20, 'queries'),
  ('stockfish_analysis', 'Stockfish Analysis', 'metered', 'universe', 'Post-game chess analysis; completion feeds chess merit badges.', 30, 'queries'),
  ('1password', '1Password', 'seat', 'external', 'Password manager + secure crypto recovery-phrase storage.', 1, 'seats'),
  ('vanity_email', 'Vanity Email', 'seat', 'external', 'name@zackerz.com — status signal and free marketing.', 1, 'seats'),
  ('tailscale', 'Tailscale', 'seat', 'external', 'Members-only mesh VPN — the private inner sanctum.', 1, 'seats'),
  ('vpn', 'VPN (ProtonVPN)', 'seat', 'external', 'Per-member VPN. Privacy as a stated value.', 1, 'seats'),
  ('proton_suite', 'Proton Mail / Drive', 'seat', 'external', 'Encrypted email and storage — data sovereignty.', 1, 'seats'),
  ('workspace_docs', 'Workspace & Docs', 'seat', 'external', 'Google Workspace / Proton — email, calendar, docs.', 1, 'seats'),
  ('notion', 'Notion', 'seat', 'external', 'Club knowledge base, chapter notes, book club.', 1, 'seats'),
  ('identity_protection', 'Identity-Theft Protection', 'seat', 'external', 'Aura / LifeLock / Norton monitoring + restoration.', 1, 'seats'),
  ('crypto_tax', 'Crypto Tax Software', 'seat', 'external', 'CoinTracker / Koinly licenses for crypto holders.', 1, 'seats'),
  ('multi_currency', 'Multi-Currency (Wise / Revolut)', 'seat', 'external', 'Cheaper FX and transfers across 40 countries.', 1, 'seats'),
  ('priority_pass', 'Priority Pass', 'seat', 'external', 'Airport lounge access worldwide.', 1, 'seats'),
  ('travel_insurance', 'Travel Insurance', 'seat', 'external', 'SafetyWing / Allianz group policy.', 1, 'seats'),
  ('brilliant', 'Brilliant.org', 'seat', 'external', 'Interactive logic / math / CS. Tied to Levels.', 1, 'seats'),
  ('coursera', 'Coursera Plus', 'seat', 'external', 'University courses + professional certs. Tiered by Level.', 1, 'seats'),
  ('board_game_arena', 'Board Game Arena', 'seat', 'external', 'Sanctioned backgammon / bridge / go ladders.', 1, 'seats'),
  ('scheduling', 'Cal.com / Calendly', 'seat', 'external', 'Mentorship and 1:1 booking.', 1, 'seats'),
  ('livekit', 'LiveKit', 'seat', 'external', 'Managed WebRTC — chapter / event / mentorship calls.', 1, 'seats'),
  ('streamyard', 'StreamYard', 'seat', 'external', 'Chapters broadcast events to wider audiences.', 1, 'seats'),
  ('canva_figma', 'Canva Pro / Figma', 'seat', 'external', 'Chapter posters and club art.', 1, 'seats'),
  ('audible', 'Audible', 'seat', 'external', 'Audiobook credits for the book club.', 1, 'seats'),
  ('spotify', 'Spotify', 'seat', 'external', 'Music + audiobooks, the all-in-one option.', 1, 'seats'),
  ('ebooks', 'Ebooks', 'seat', 'external', 'Kindle Unlimited / Scribd / Everand.', 1, 'seats'),
  ('pressreader', 'Pressreader', 'seat', 'external', '7,000+ newspapers and magazines.', 1, 'seats'),
  ('medium', 'Medium', 'seat', 'external', 'Reading + members publish order essays.', 1, 'seats'),
  ('substack', 'Substack', 'seat', 'external', 'Chapter leaders run local newsletters.', 1, 'seats'),
  ('calm_headspace', 'Calm / Headspace', 'seat', 'external', 'Mental wellness — fits the values ethos.', 1, 'seats'),
  ('strava', 'Strava', 'seat', 'external', 'For runners / cyclists; leaderboards could feed merits.', 1, 'seats'),
  ('dev_tools', 'GitHub Copilot / Cursor', 'seat', 'external', 'Dev seats for the builder share of the membership.', 1, 'seats'),
  ('verifiable_credentials', 'Verifiable Credentials', 'credential', 'universe', 'Merit badges and Levels as portable W3C VCs / Open Badges 3.0.', NULL, NULL),
  ('hardware_wallet', 'Hardware Wallet', 'external', 'external', 'Ledger / Trezor member pricing.', NULL, NULL),
  ('crypto_onramp', 'Crypto On-ramp', 'external', 'external', 'Transak / MoonPay with member fee waivers.', NULL, NULL)
ON CONFLICT (key) DO UPDATE SET
  name = EXCLUDED.name,
  category = EXCLUDED.category,
  surface = EXCLUDED.surface,
  description = EXCLUDED.description,
  default_quota = EXCLUDED.default_quota,
  unit = EXCLUDED.unit;
