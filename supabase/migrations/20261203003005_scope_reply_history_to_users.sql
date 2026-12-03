/*
# Scope reply history to signed-in users (email sign-in)

1. Modified Tables
- `reply_history`: adds `user_id` (uuid, references auth.users). It is nullable so the
  migration can succeed on existing rows; new inserts made after this migration always
  fill it via DEFAULT auth.uid(). Existing pre-auth rows have user_id = NULL and are
  treated as legacy data no user can see through the Data API.
2. Security
- Policies move from "anyone can CRUD" to owner-scoped: only authenticated users, and
  each can only see/delete their own rows (auth.uid() = user_id).
- SELECT/DELETE use USING; INSERT uses WITH CHECK. No UPDATE policy (history is
  immutable), matching the previous design.
- Grants unchanged (anon + authenticated); anon now gets zero rows because no anon
  policy exists, which is intentional once sign-in is required.
*/

ALTER TABLE reply_history
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;

DROP POLICY IF EXISTS "Anyone can view reply history" ON reply_history;
DROP POLICY IF EXISTS "Anyone can save reply history" ON reply_history;
DROP POLICY IF EXISTS "Anyone can delete reply history" ON reply_history;

CREATE POLICY "Users can view own reply history"
ON reply_history FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can save own reply history"
ON reply_history FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own reply history"
ON reply_history FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS reply_history_user_id_created_at_idx
ON reply_history (user_id, created_at DESC);
