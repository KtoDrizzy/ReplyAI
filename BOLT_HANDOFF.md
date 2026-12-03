# ReplyAI — New Bolt Account Handoff

## Important: continue the existing project, do not rebuild from scratch

Repository: https://github.com/KtoDrizzy/ReplyAI
Default branch: main
Project type: Vite + React + TypeScript + Tailwind CSS
Primary target: mobile-first iPhone web experience

The full tracked source is already in this GitHub repository. In a new Bolt account, connect GitHub and import/open **KtoDrizzy/ReplyAI**. Do not start from a blank template and do not overwrite the existing design or features.

## Product requirements

ReplyAI is a free AI texting assistant. A user pastes an incoming text, optionally supplies conversation context and examples of their own texting style, chooses a tone, and receives several natural replies they can copy. Keep the app mobile-first and polished.

Existing product features to preserve:
- Email/password sign-up and sign-in through Supabase Auth
- Private per-user reply history, with view/delete controls
- Tone choices (Casual, Funny, Flirty, Confident, Supportive, Serious)
- Optional prior-conversation context
- Optional personal texting-style examples, saved locally in the browser
- Reply refinement actions (shorter, friendlier, more confident, more natural)
- One-tap copy
- Light/dark theme
- AI connection status check
- Sample messages
- Server-side rate limiting (intended limit: 30 requests per hour per client IP)

## Current architecture

- Frontend: Vite, React 18, TypeScript, Tailwind, lucide-react.
- Supabase JS client: src/lib/supabase.ts
- Supabase Edge Function: supabase/functions/generate-replies/index.ts
- Supabase config: supabase/config.toml
- SQL migrations: supabase/migrations/
- AI provider currently implemented: Groq, with optional OpenAI fallback.
- Frontend expects VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY at build time.
- Edge Function reads GROQ_API_KEY (or OPENAI_API_KEY) from server-side environment secrets.
- Do not put any AI provider key in frontend code, Vite VITE_* variables, GitHub, browser storage, or chat. The provider key must remain server-side.

## Current reported blocker

The user has saved GROQ_API_KEY in Supabase Edge Function Secrets and redeployed generate-replies, but the app still reports “No AI connected.” The user reports that Supabase function logs show no entries. The function URL they provided is:

https://plsuytpfzfspoprlbgsk.supabase.co/functions/v1/generate-replies

Opening that URL in Safari returned “Method not allowed.” This alone is not conclusive because a browser may issue a request method other than the function's expected GET/POST.

GitHub source currently has a GET handler in generate-replies/index.ts that returns JSON status values: connected, not-configured, key-rejected, provider-error. The frontend checkAiStatus() in src/lib/supabase.ts sends GET to the URL assembled from VITE_SUPABASE_URL. Therefore first verify which Supabase URL the running Bolt build actually uses, then verify that the matching Supabase project has the current function deployed. Do not assume the Groq key is bad or ask the user to rotate it without evidence.

## Required repair work

1. Import the existing repository and inspect all files before changing anything.
2. Check environment configuration. Confirm VITE_SUPABASE_URL points to the intended Supabase project and VITE_SUPABASE_ANON_KEY belongs to that same project. Never display or log the anon key or provider key.
3. Compare the frontend's configured project with the Supabase project where generate-replies is deployed. Add a safe diagnostic that displays only the project hostname/ref, never keys.
4. Confirm the deployed Edge Function matches the current GitHub source and that its GET status route works. Deploy the function to the correct project if needed.
5. Keep GROQ_API_KEY only in server-side function secrets. Test it server-side with a status request and one generation request. Do not expose the key in frontend bundles.
6. Review and repair the database migrations and authentication/RLS behavior.
7. Run npm run typecheck, npm run lint, and npm run build. Fix all errors before claiming success.
8. Test the full user journey on mobile: sign up/sign in, check AI status, generate replies, refine, copy, view history, delete history, sign out, and sign back in.
9. Report exactly what was changed, which tests passed, and any manual setup still required.

## Known code issue to inspect

Migration supabase/migrations/20261203003005_scope_reply_history_to_users.sql says new reply_history rows receive DEFAULT auth.uid(), but the SQL shown in that migration adds user_id without setting DEFAULT auth.uid(). Meanwhile saveGeneration() in src/lib/supabase.ts inserts message, tone, context, and replies but does not include user_id. Unless another migration or database trigger supplies user_id, authenticated inserts may fail the owner-scoped RLS policy. Verify the live schema and fix safely (for example, set a suitable default or use a secure trigger), preserving existing data and ownership rules.

## Important migration choice

The user asked whether the AI key can be configured in Bolt instead of Supabase. Do not simply move the key into client-side code. If Bolt provides a supported server-side secret/function runtime, it may host the AI proxy and store GROQ_API_KEY privately. If that is not available, keep the Supabase Edge Function as the secure AI proxy. Supabase Auth and reply history are separate concerns; do not remove them unless a complete replacement for authentication, database storage, and row-level privacy is designed and tested.

Do not migrate or delete the existing Supabase project or database just to fix the AI connection. Preserve the existing backend until a verified replacement is working.

## User constraints

The user is working from an iPhone, has no computer, has no coding experience, and currently has no Bolt tokens. Keep instructions simple and perform repository changes directly when possible. Do not ask the user to manually inspect code or troubleshoot technical logs. Do not ask them to paste secrets into chat. The user wants a complete working product and does not want existing progress discarded.

## Security note

A previously shared Groq key was reported as auto-revoked. Never reuse it. The current secret value is not available in this repository and cannot be copied from GitHub. The user must enter a fresh provider key into a secure server-side secret manager when the new deployment is ready.
