-- Names can be changed at most once every 12 hours (20 November). Run once:
--   npx wrangler d1 execute chroma-jam-db --remote --file=migrations/0005_name_changed_at.sql
ALTER TABLE users ADD COLUMN name_changed_at TEXT;   -- when the name was last changed (not set by sign-up)
