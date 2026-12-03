/*
# Lock down rate_limit_hits to service role only

1. Security
- Revokes the broad anon/authenticated grants that were applied by default on this
  table. The rate counter must only be writable/readable by the generate-replies
  edge function (service_role). Users have no reason to touch it via the Data API,
  and leaving grants open invites tampering with the abuse-protection counter.
- RLS stays enabled; with no grants, no role other than service_role can reach it.
*/

REVOKE ALL ON rate_limit_hits FROM anon, authenticated;
