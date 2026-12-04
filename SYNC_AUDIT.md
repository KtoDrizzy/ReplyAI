# ReplyAI Newer-Project Sync Audit

Last checked: 2026-12-03
Repository: KtoDrizzy/ReplyAI
Review branch: bolt-sync-newer-project

## Current status

The newer frontend source has been pushed to the review branch, but the synchronization is not complete. Do not merge this branch into main yet.

Verified review-branch findings:

- The branch contains the newer React app files and components.
- `supabase/functions/generate-replies/index.ts` is still the original repository implementation. It reads `GROQ_API_KEY` / `OPENAI_API_KEY` from environment variables. It does not show the newer private database-backed key retrieval system described in the Bolt handoff/report.
- `supabase/config.toml` is still the old configuration with `verify_jwt = false`.
- The newer function/configuration and the migrations reported as pending have not been synchronized.
- `src/lib/api.ts` currently expects status values `not_configured`, `key_rejected`, and `provider_error`, while the old checked-in function returns hyphenated values such as `not-configured` and `provider-error`. Do not patch either side based on this old function; first synchronize the actual newer function, then make the response contract consistent.
- `package-lock.json` does not match the newer `package.json` root package metadata/dependency declarations. The lockfile must be regenerated from the authoritative newer project's package files, not guessed or manually reconstructed.
- `.gitignore` currently only lists `node_modules`, `dist`, and `.env`. Confirm the authoritative project's ignore rules also protect all environment files and secret-bearing local files. Never commit secrets.

## Required Bolt action

Read `BOLT_HANDOFF.md` first. The newer Bolt project remains authoritative. Preserve its working AI connection, Supabase/API-key storage and retrieval, Edge Function behavior, model configuration, auth, database behavior, and deployment configuration exactly.

Complete synchronization of the actual newer project's:

1. Edge Function source for `generate-replies` (the exact working implementation, including its private key retrieval logic).
2. Supabase function configuration.
3. Only the migrations/schema files that genuinely belong to the newer project and are required by its current database design.
4. The matching package lockfile and complete safe ignore rules.

Keep this work on `bolt-sync-newer-project`. Do not merge to `main`, deploy, run migrations, rotate keys, change secrets, or modify the working Supabase setup. Do not include keys, credentials, or user data. Remove/replace stale original backend files only when the authoritative newer versions are safely present and verified.

After synchronization, report the commit SHA and exact files changed. Stop so the repository can be audited before any merge.

## Safety boundary

No backend, key-storage, auth, database, migration, or deployment code should be authored from assumptions. The actual newer project source is required before those parts can safely be reviewed or integrated.
