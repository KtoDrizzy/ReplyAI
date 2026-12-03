# Project memory

## Product intent & audience

- ReplyAI: mobile-first (iPhone-first) AI texting assistant web app
- Users paste a received message (optionally with prior context) and get multiple natural-sounding reply suggestions across different tones
- Targeted at casual/social texters who want help crafting replies quickly
- Must remain completely free for end users — no subscriptions, no payment info
- Email/password user accounts added so history is private per user and syncs across devices; accounts are also the identity layer for a future iPhone keyboard

## Brand personality & voice

- Clean, modern, approachable
- Tone variety is the core product feature: Casual, Funny, Flirty, Confident, Supportive, Serious
- Suggestions should sound natural and human, not robotic or generic

## Visual design & UX direction

- Mobile-first layout constrained to phone width; iPhone as primary target
- Blue accent color throughout; light/dark mode with persisted toggle
- Chat-style tappable suggestion cards with one-tap copy
- Quick-pick sample messages; optional context box for earlier conversation messages
- History accessible via clock-icon drawer (review and delete past generations)
- Clean sign-in screen shown when signed out (email + password, no confirmation email); sign-out button in header
- Header includes a "Check AI status" button: shows plain-English state (connected with model name / no key / key rejected / service down / network unreachable), green shield when live; deliberately cannot add a key itself; status checks don't consume generation quota
- Style-matching and reply refinement features exist in the app
- Tailwind CSS, Lucide React icons, React hooks; `@/` path alias for modules

## Decisions, constraints & rationale

- Reply provider: Groq API (free tier), replacing an earlier fully local rule-based engine; Groq key shared in chat was auto-revoked — fresh `GROQ_API_KEY` must be added via Secrets panel, not chat
- User accounts implemented on Supabase auth (sign-up signs straight in, email confirmation off by default)
- History privacy enforced at database level via RLS scoped to the signed-in user, not just the app
- Security audit: `rate_limit_hits` table had full anon/authenticated grants with RLS but zero policies; grants revoked so only the server function can touch it (prevents rate-limit reset abuse)
- Server-side rate limiting protects free quota: 30 generations per hour per user
- GitHub sync requires platform-level one-time authorization via the GitHub icon on the Bolt homepage (not possible from app code or chat); user still pending this action
- Status-check endpoint added so the frontend can verify AI connectivity honestly
- Existing project files preserved; TypeScript typecheck and production build must pass before shipping

## Open questions & assumptions

- Waiting on user to supply a fresh Groq API key and complete GitHub authorization
- Whether existing anonymous history needs migration into user accounts once they sign up
- Supabase connection details assumed configured in the starter environment
- Exact blue accent hex chosen during implementation, not specified
- No explicit testing framework beyond manual sanity checks