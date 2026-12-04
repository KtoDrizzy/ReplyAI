/*
# Tighten table grants (least privilege)

1. Security changes
- `generation_usage`: revoke all client-role access. RLS is enabled with no policies, so access was already blocked, but the broad grants are removed entirely. Only service_role (the Edge Function) uses this table.
- `reply_history`: remove anon grants and the unused UPDATE privilege (the app never updates saved history, it deletes and re-creates). Owner-scoped policies stay exactly as they are.
- `profiles`: remove anon grants and the unused DELETE privilege. Owner-scoped policies stay exactly as they are.
2. Notes
- No data is changed or removed. This only narrows who can touch the tables.
*/

REVOKE ALL ON generation_usage FROM anon, authenticated;
REVOKE UPDATE ON reply_history FROM authenticated;
REVOKE ALL ON reply_history FROM anon;
REVOKE DELETE ON profiles FROM authenticated;
REVOKE ALL ON profiles FROM anon;
