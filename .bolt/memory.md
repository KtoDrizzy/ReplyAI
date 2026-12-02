# Project memory

## Product intent & audience

- ReplyAI: mobile-first (iPhone-first) AI texting assistant web app
- Users paste a received message (optionally with prior context) and get multiple natural-sounding reply suggestions across different tones
- Targeted at casual/social texters who want help crafting replies quickly
- Must remain completely free for end users — no subscriptions, no payment info, no paid third-party APIs

## Brand personality & voice

- Clean, modern, approachable
- Tone variety is the core product feature: Casual, Funny, Flirty, Confident, Supportive, Serious
- Suggestions should sound natural and human, not robotic or generic
- Tone labels are user-facing and should feel friendly and intuitive

## Visual design & UX direction

- Mobile-first layout constrained to phone width; iPhone as primary target
- Blue accent color throughout
- Light and dark mode support with persisted theme preference (toggle)
- Chat-style tappable suggestion cards with one-tap copy
- Quick-pick sample messages for fast testing
- Optional context box for earlier conversation messages
- History accessible via clock-icon drawer (review and delete past generations)
- Uses Tailwind CSS, Lucide React icons, and React hooks (per template conventions)
- Components/modules imported via `@/` path alias

## Decisions, constraints & rationale

- Replaced original OpenAI-powered server with a fully local reply engine to honor zero-cost requirement
- Local engine analyzes message text for intent (invite, apology, vent, compliment, yes/no question, greeting) and topic keywords, then composes tone-specific replies
- Intent detection has priority ordering (e.g., invite checked before greeting) to avoid generic mismatches
- Each tone generator is content-reactive — replies change based on actual message entered, not just tone
- Supabase used for reply history persistence (database table created for this)
- Existing project files preserved; no removals
- TypeScript typecheck and production build must pass before shipping

## Open questions & assumptions

- Supabase connection details are assumed to be configured in the starter project environment
- Local engine quality is bounded by rule-based logic; a real LLM could be added later behind the same interface if cost constraints change
- No user auth mentioned — history may be device/session-scoped (unconfirmed)
- Exact blue accent hex value not specified; chosen during implementation
- No explicit testing framework mentioned beyond manual sanity checks of engine output