# Project memory

## Product intent & audience

- ReplyAI: mobile-first (iPhone-first) AI texting assistant web app
- Users paste a received message (optionally with prior context) and get multiple natural-sounding reply suggestions across different tones
- Targeted at casual/social texters who want help crafting replies quickly
- Must remain completely free for end users — no subscriptions, no payment info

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
- Header includes a "Check AI status" button: shows plain-English state (connected with model name / no key / key rejected / service down / network unreachable), green shield when live; deliberately cannot add a key itself; status checks don't consume generation quota
- Tailwind CSS, Lucide React icons, React hooks; `@/` path alias for modules

## Decisions, constraints & rationale

- Originally used a fully local rule-based reply engine to honor the zero-cost requirement; later reintroduced Groq API (free tier) as the reply provider
- Server-side rate limiting protects the free AI quota: 30 generations per hour per user, enforced server-side
- Groq API key previously shared in chat was auto-revoked; app can't generate replies until a fresh `GROQ_API_KEY` is added — prefer the Secrets panel over chat
- Supabase used for reply history persistence
- GitHub sync: platform-level one-time authorization via the GitHub icon on the Bolt homepage (not possible from app code or chat); once authorized, syncing is automatic on every change — user still pending this action
- Status-check endpoint added to the server function so the frontend can verify AI connectivity honestly
- Existing project files preserved; TypeScript typecheck and production build must pass before shipping

## Open questions & assumptions

- Waiting on user to supply a fresh Groq API key and complete GitHub authorization
- Supabase connection details assumed configured in the starter environment
- No user auth — history may be device/session-scoped (unconfirmed)
- Exact blue accent hex chosen during implementation, not specified
- No explicit testing framework beyond manual sanity checks