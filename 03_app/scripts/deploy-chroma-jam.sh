#!/usr/bin/env bash
# Deploy this app to https://chroma-jam.pages.dev (the team's Cloudflare account, database chroma-jam-db), as set in wrangler.toml.
#   bash scripts/deploy-chroma-jam.sh            (from this folder, logged in with `npx wrangler login`)
# Secrets (set once, never in git): APP_PASSWORD (the team password, needed to sign up and log in) and SESSION_SECRET.
# Database changes: run the new file in migrations/ with `npx wrangler d1 execute chroma-jam-db --remote --file=...` first.
set -euo pipefail
cd "$(dirname "$0")/.."
npx wrangler pages deploy public --project-name chroma-jam --branch main --commit-dirty=true
