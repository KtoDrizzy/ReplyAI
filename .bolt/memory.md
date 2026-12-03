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
- Tailwind CSS, Lucide React icons, React hooks; `@/` path alias for modules

## Decisions, constraints & rationale

- Originally used a fully local rule-based reply engine (intent + topic keyword analysis with priority-ordered intent detection) to honor the zero-cost requirement; content-reactive per-tone generators
- Later reintroduced a real AI provider: Groq API (free tier) now powers reply generation
- Server-side rate limiting deployed to protect the free AI quota: 30 generations per hour per user, enforced on the server so it can't be bypassed
- Groq API key previously shared in chat was auto-revoked (exposure); app can't generate replies until a fresh `GROQ_API_KEY` is provided — prefer adding it via the Secrets panel rather than chat
- Supabase used for reply history persistence
- User wants to sync project work with GitHub; this requires a one-time GitHub authorization from the Bolt homepage (outside the project chat) — attempted/pending user action
- Existing project files preserved; TypeScript typecheck and production build must pass before shipping

## Open questions & assumptions

- Waiting on user to supply a fresh Groq API key and complete GitHub authorization
- Supabase connection details assumed configured in the starter environment
- No user auth — history may be device/session-scoped (unconfirmed)
- Exact blue accent hex chosen during implementation, not specified
- No explicit testing framework beyond manual sanity checks of engine output