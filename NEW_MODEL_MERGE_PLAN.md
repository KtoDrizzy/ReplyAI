# ReplyAI — Newer Bolt Project Merge Plan

**Purpose:** Prepare the original repository for a safe merge of the newer, reportedly working Bolt project. This document is a merge instruction set, not evidence that the newer project's source has already been inspected or merged.

## Source of truth and safety backup

- Original repository: https://github.com/KtoDrizzy/ReplyAI
- Main branch: `main`
- Pre-merge backup branch: `pre-new-model-merge-backup`
- Existing Supabase project URL: `https://plsuytpfzfspoprlbgsk.supabase.co`
- Existing Supabase project ref: `plsuytpfzfspoprlbgsk`
- Existing Edge Function: `generate-replies`

Treat the original repository and original Supabase project as the production foundation unless the owner explicitly approves a migration. Do not force-push, delete repository files, replace the Supabase project, reset a database, or overwrite production data.

The backup branch is a snapshot of the original `main` branch at the time this preparation was made. Keep it intact.

## What is known about the newer project

The owner reports that the newer Bolt project currently has a working website and working AI, with the modernized interface and fixes to the Groq integration. Bolt's own report stated that its newer project uses Bolt Database for accounts/data. That statement has not been independently verified against the newer source code.

**Do not assume Bolt Database is compatible with the original Supabase Auth, reply history, or settings.** Inspect the newer project source and identify its actual authentication provider, database, Edge Functions/server functions, AI provider, model ID, and secret-storage method before merging.

The newer project's purpose is to supply the interface and fixes, not to silently replace the original users, data, or backend.

## Required final architecture

Unless the owner explicitly approves otherwise:

1. Keep the original Supabase project as the canonical backend for existing accounts and user data.
2. Keep Supabase Auth and the existing reply-history database/RLS model.
3. Port the newer UI and useful frontend improvements into the original React/Vite application.
4. Port only verified AI/backend fixes. Adapt them to the original Supabase Edge Function rather than leaving the app dependent on a second, disconnected backend.
5. Keep the Groq API key server-side only. Prefer Supabase Edge Function Secrets (`GROQ_API_KEY` and, if needed, `REPLYAI_MODEL`). Never commit keys or put them in frontend `VITE_*` variables, browser storage, logs, or prompts.
6. Use the exact supported model ID verified from the newer project's source/config or Groq's current official model list. Do not guess or silently substitute a model.
7. Keep the current Supabase project URL and its existing users/data. The frontend's `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` must belong to that same project.

If the newer project's AI only works through Bolt Database or a Bolt-hosted secret, extract the implementation pattern and adapt it to the original server-side function. Do not copy a Bolt-specific database dependency into the original app without proving it is required and preserving the original data.

## Original functionality that must remain

- Supabase email/password sign-up, sign-in, sign-out, and existing user accounts.
- Per-user reply history: save, list, and delete, with correct Row Level Security.
- Six tones: Casual, Funny, Flirty, Confident, Supportive, Serious.
- Incoming message and optional conversation context.
- Personal texting-style examples and their existing persistence behavior.
- Five-reply generation (or existing configured count), one-tap copy, and refinements: shorter, friendlier, more confident, more natural.
- Light/dark themes, sample messages, AI status checker, responsive mobile/iPhone layout.
- Existing server-side rate limiting and all other original features discovered during inspection.

Do not replace authentication with Bolt Database accounts unless a complete, explicitly approved migration plan preserves existing users and login access.

## Merge procedure — follow in order

### Phase 1: Inspect, do not write

1. Inspect the complete original repository on `main`.
2. Inspect the complete newer Bolt project source, including package files, app entry points, components, auth, database, AI function, environment-variable names, and deployment configuration.
3. Produce a file-by-file comparison: newer-only files, original-only files, and conflicting files.
4. Identify which backend the newer project actually calls and where its provider secret is stored.
5. Report the exact Groq model ID and how it was verified.
6. Do not push or overwrite files during this inspection phase.

### Phase 2: Make a safe integration branch

1. Create a new branch from current `main`, for example `merge/newer-bolt-improvements`.
2. Keep `main` and `pre-new-model-merge-backup` unchanged while integrating.
3. Merge selectively. Preserve original-only files unless they are demonstrably obsolete and the owner approves removal.
4. Resolve conflicts in small, reviewable groups. Do not wholesale replace the repository.
5. Keep secrets out of GitHub. Never ask the owner to paste secrets into chat.

### Phase 3: Backend and data compatibility

1. Preserve the original Supabase project and existing database.
2. Review all existing SQL migrations, RLS policies, and reply-history ownership.
3. Investigate the known `user_id` issue: migration `20261203003005_scope_reply_history_to_users.sql` describes a default `auth.uid()`, but inspect whether the actual column default or a secure trigger exists. The client insert in `src/lib/supabase.ts` currently does not explicitly send `user_id`. Verify the live schema before making any migration.
4. Ensure users can insert/read/delete only their own history.
5. Ensure the frontend uses the original Supabase Auth session and original project.
6. Adapt the newer AI implementation to the original `supabase/functions/generate-replies/index.ts` endpoint. Do not leave production generation dependent on an unrelated Bolt Database unless explicitly approved.
7. Confirm the function's CORS, request/response contract, model configuration, rate limiting, and error handling.
8. Never claim the AI works based only on a green UI indicator. Test an actual status request and actual generation request.

### Phase 4: Verify and report

Run, where the environment supports it:
- `npm run typecheck`
- `npm run lint`
- `npm run build`

Then test:
- Sign up/sign in/sign out using the original Supabase Auth.
- AI status check against the original Supabase function.
- Actual generation for all six tones.
- Each refinement action.
- Copy.
- Save, reload, list, and delete reply history.
- Personal style persistence.
- Light/dark theme.
- Mobile/iPhone layout.
- RLS isolation between users.
- No provider key in built frontend assets or browser network requests.

If a test cannot be performed because credentials, live deployment access, or a device are unavailable, mark it **not verified**. Never report an unrun test as passed.

## Deployment and synchronization rules

- The merge branch is for review and preview. Do not deploy destructive database changes.
- Once the owner approves the integration, merge the reviewed branch into `main`.
- The owner uses Bolt for preview/deployment. Explain whether Bolt automatically syncs from GitHub or requires a manual pull/re-import; do not assume automatic two-way sync.
- Redeploy the Supabase Edge Function separately if its source changed. A GitHub commit alone does not deploy it.
- Existing Supabase secrets and Bolt environment variables are not stored in this repository and cannot be copied by Git sync.
- Provide a live preview URL and clearly state what is deployed versus merely committed.

## Owner constraints

The owner works from an iPhone, has no computer, and does not code. Perform repository work directly where possible. Give only one simple account/secret/permission step at a time when owner action is unavoidable. Do not ask them to inspect code or troubleshoot logs manually.

## Definition of done

One cohesive ReplyAI app combines the newer project's improved interface and verified AI fixes with the original project's complete feature set, original Supabase authentication and data, and secure server-side AI configuration. The original backup remains untouched, the reviewed changes are in GitHub, the preview is accessible on iPhone, and test results are honest and explicit.
