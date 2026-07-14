-- Interface-level gating fields on users.
-- All columns are nullable and additive: existing rows read as "no gating data"
-- and keep their legacy full member access (BASELINE_LEVEL) until these are
-- populated. See client/src/lib/interface-levels.ts for the derivation.

ALTER TABLE users ADD COLUMN IF NOT EXISTS onboarding_completed_at TIMESTAMPTZ;
ALTER TABLE users ADD COLUMN IF NOT EXISTS participation_unlocked BOOLEAN;
ALTER TABLE users ADD COLUMN IF NOT EXISTS flight_unlocked BOOLEAN;
-- Active subscription duration in months; Universe access requires >= 4.
-- TODO(backend): may instead be computed from memberships (expires_at -
-- started_at) at read time rather than stored here.
ALTER TABLE users ADD COLUMN IF NOT EXISTS subscription_months INTEGER;
ALTER TABLE users ADD COLUMN IF NOT EXISTS universe_access BOOLEAN;
-- Admin hard override — one of: pre, onboarded, participation, flight,
-- universe, admin.
ALTER TABLE users ADD COLUMN IF NOT EXISTS interface_level_override TEXT;
