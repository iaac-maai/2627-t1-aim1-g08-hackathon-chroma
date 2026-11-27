-- "Forgot your password?" (27 November). Run once:
--   npx wrangler d1 execute chroma-jam-db --remote --file=migrations/0006_password_resets.sql
-- One row per reset link sent. Only a SHA-256 hash of the link's secret is stored, never the secret itself.
CREATE TABLE IF NOT EXISTS password_resets (
  token_hash  TEXT PRIMARY KEY,                  -- SHA-256 of the secret in the emailed link
  user_id     TEXT NOT NULL,
  created_at  TEXT NOT NULL,
  expires_at  TEXT NOT NULL,                     -- 1 hour after created_at
  used_at     TEXT                               -- set when the new password is saved (a link works once)
);
CREATE INDEX IF NOT EXISTS idx_resets_user ON password_resets (user_id, created_at);
