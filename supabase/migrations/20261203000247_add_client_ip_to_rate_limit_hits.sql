/*
# Add client_ip to rate_limit_hits

1. Modified Tables
- `rate_limit_hits`: adds `client_ip` (text) so the generate-replies edge function can
  count requests per client and enforce an hourly cap protecting the free AI tier.
2. Security
- No new grants: this table remains edge-function-only (service_role). Anon and
  authenticated users cannot read or write it through the Data API.
- Index on (client_ip, created_at) keeps the per-hour count query fast.
*/

ALTER TABLE rate_limit_hits ADD COLUMN IF NOT EXISTS client_ip text;

CREATE INDEX IF NOT EXISTS rate_limit_hits_client_ip_created_at_idx
ON rate_limit_hits (client_ip, created_at);
