/*
# Create reply_history table

1. New Tables
- `reply_history`: stores each reply-generation so the user can revisit past suggestions.
  - `id` (uuid, primary key, auto-generated)
  - `message` (text, the incoming message the user replied to)
  - `tone` (text, the tone chosen for the suggestions)
  - `context` (text, optional conversation context the user provided)
  - `replies` (jsonb, array of generated reply strings)
  - `created_at` (timestamptz, when the generation happened)
2. Security
- Enable RLS on `reply_history`.
- Grant SELECT, INSERT, DELETE to `anon` + `authenticated` because this is a single-tenant
  app with no sign-in: the browser client always talks to the database as `anon`.
- Policies allow anon + authenticated CRUD (intentionally shared/public data for this app).
- No UPDATE policy: saved generations are immutable once written.
*/

CREATE TABLE IF NOT EXISTS reply_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message text NOT NULL,
  tone text NOT NULL,
  context text,
  replies jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE reply_history ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON reply_history TO anon, authenticated;

DROP POLICY IF EXISTS "Anyone can view reply history" ON reply_history;
CREATE POLICY "Anyone can view reply history"
ON reply_history FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Anyone can save reply history" ON reply_history;
CREATE POLICY "Anyone can save reply history"
ON reply_history FOR INSERT
TO anon, authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can delete reply history" ON reply_history;
CREATE POLICY "Anyone can delete reply history"
ON reply_history FOR DELETE
TO anon, authenticated
USING (true);
