/*
# Server secrets table for AI API keys

1. New Tables
- `server_secrets`
  - `name` (text, primary key) — secret name, e.g. GROQ_API_KEY
  - `value` (text, not null) — the secret value
  - `created_at`, `updated_at` timestamps
2. Security
- RLS enabled. NO policies created at all, and no grants to anon or authenticated:
  browsers can never read or write this table, even if they tried directly.
- Only the server's service role (used by the Edge Function) can read it.
  Explicitly revoke all client access and grant only SELECT to service_role.
3. Notes
- This keeps the AI API key entirely server-side. It is never included in the
  website bundle, browser storage, or client API responses.
*/

CREATE TABLE IF NOT EXISTS server_secrets (
  name text PRIMARY KEY,
  value text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE server_secrets ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON server_secrets FROM anon, authenticated, PUBLIC;
GRANT SELECT ON server_secrets TO service_role;
