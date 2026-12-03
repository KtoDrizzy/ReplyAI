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
- Edge Function reads GROQ_API_KEY (or OPENAI_API_KEY) from server-side environment secrets. Groq model selection is configurable with the server-side REPLYAI_MODEL secret; the current safe default is `openai/gpt-oss-120b`, which Groq currently lists as a production model.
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
5. Keep GROQ_API_KEY only in server-side function secrets. Test it server-side with a status request and one generation request. Do not expose the key in frontend bundles. The current GitHub Edge Function now checks that the configured model ID actually appears in Groq's `/models` response before reporting `connected`; it also returns a clear model-unavailable diagnostic. Set `REPLYAI_MODEL` server-side to the exact active chat model selected for the newer project, if known. Do not guess the model ID.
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


## Model integration update (December 2, 2026)

The exact model ID selected by the separate/new Bolt project was not present in the conversation or repository handoff, so it must not be invented. The current backend is ready for a model change through the server-side `REPLYAI_MODEL` setting, without editing frontend code. Groq's official supported-models page currently lists `openai/gpt-oss-120b` as a production model; this remains the current default unless a different exact model ID is confirmed.

The Edge Function was updated in GitHub to:
- Validate that the configured Groq model is actually returned by Groq's authenticated `/models` endpoint before reporting AI as connected.
- Show a specific diagnostic if the API key works but the configured model is not available.
- Return a clear model-unavailable error during generation instead of a generic upstream error.
- Remove wording that suggested users should send API keys in chat.

Official model reference: https://console.groq.com/docs/models

This GitHub change is not automatically deployed to Supabase. The deployed Edge Function must be redeployed after syncing/pulling the repository.

## Instructions for any AI coding agent taking over

Use this repository as the source of truth: `KtoDrizzy/ReplyAI`, branch `main`. Do not rebuild from a blank template, replace Supabase Auth with a different auth system, discard migrations, or create a second database. First inspect the whole repository and compare it with the live preview/current app. Preserve all existing functionality and existing user data.

The user needs the agent to make changes and provide a working live preview on an iPhone browser. Import/connect this GitHub repository directly if the platform supports it. Work in small, reviewable changes and commit changes back to `main` (or a clearly named branch and PR if direct main writes are not supported). Do not ask the user to copy code between files.

Before modifying:
1. Identify the currently selected Groq model in the newer app, if it is available in that app's source/configuration. Report the exact model ID. If unavailable, independently select a current production chat model from Groq's official models page and state the exact ID; do not use deprecated or preview-only IDs for production.
2. Integrate that model into the existing Supabase Edge Function using the server-side `REPLYAI_MODEL` setting. Keep the provider key in Supabase Edge Function Secrets. Never place secrets in frontend code, GitHub, browser storage, screenshots, prompts, or chat transcripts.
3. Compare the newer app's layout with the current app and port the visual improvements into the existing React app without removing features listed above.
4. Keep the existing Supabase project URL and data. Confirm frontend environment values point to the same Supabase project where the Edge Function is deployed.
5. Inspect every migration and verify authentication, per-user history ownership, and RLS. Specifically investigate the `user_id` default/trigger issue described above.
6. Run typecheck, lint, build, and real mobile browser tests. Test AI status and a real generation request using the configured model, all tones, refinements, sign-up/sign-in, history save/read/delete, and sign-out/sign-in.
7. Provide a live preview URL the user can open on iPhone. Explain exactly how GitHub changes sync to the preview and how the user can return to Bolt later without losing commits.

Do not claim a test passed unless it was actually run. Do not say the model is connected until a real authenticated status check and generation request both succeed.


## Newer Bolt project merge instructions

A separate, more detailed merge plan is now maintained in [NEW_MODEL_MERGE_PLAN.md](./NEW_MODEL_MERGE_PLAN.md). Read it before importing or synchronizing the newer Bolt project.

A safety snapshot of the original repository was created on branch `pre-new-model-merge-backup`. Do not modify or delete that branch. Do not replace the original Supabase backend with Bolt Database without the owner's explicit approval. The newer project's source has not yet been independently inspected, so its exact model ID, backend, and secret-storage implementation must be verified before integration.


## Owner clarification — newer working project is authoritative for AI/key setup

The owner has clarified that the newer Bolt project already has a working website and AI, and that its Supabase/API-key issue is resolved. **Do not touch or replace that working AI connection, key/secret storage, backend function, model configuration, or deployment wiring during the merge.** The earlier instructions in this handoff that recommend adapting the newer AI implementation to the original Supabase Edge Function are superseded by the more recent owner direction.

The merge direction is now:
- Treat the newer Bolt project as the working application baseline.
- Inspect the original GitHub project only to identify features and useful files that the newer project genuinely lacks.
- Restore only missing original features, adapting them to the newer project's existing architecture.
- If the newer project already has everything, still sync its source into this original GitHub repository so GitHub becomes the shared source of truth for future work.
- Preserve the newer project's existing accounts/data/backend as they are. Do not replace its auth/database or migrate data without explicit approval.
- Preserve the original repository's useful docs and the `pre-new-model-merge-backup` branch.

Read [NEW_MODEL_MERGE_PLAN.md](./NEW_MODEL_MERGE_PLAN.md) before syncing. It contains the current authoritative merge instructions and explicitly protects the newer working AI/key system.


## Owner-only development preview requirement (December 2026)

The owner wants a way for ChatGPT-assisted development to inspect the actual rendered ReplyAI preview and safe diagnostics. Any such feature must be restricted to the owner's individual account only.

- Do not implement this until the newer working project has been synced and its actual auth/backend has been inspected.
- Enforce the owner-only permission on the server for every protected request; a hidden URL or frontend-only check is not sufficient.
- Allow only the explicitly designated owner account ID. All other accounts and signed-out visitors must be denied.
- Keep access read-only and expose no other users' data, private messages, history, settings, credentials, API keys, auth tokens, service-role keys, secret storage, or backend configuration.
- Do not add arbitrary code execution, shell access, unrestricted database access, or production admin controls.
- Do not alter the newer project's working AI connection, API-key/secret storage, model configuration, backend functions, or deployment wiring to create this feature.
- Use an existing authenticated preview-sharing mechanism if supported. Never make the preview public or weaken account security just to let an external assistant connect.
- If the platform cannot securely grant ChatGPT preview access, preserve the security boundary and explain the limitation.
- The detailed implementation and verification requirements are in NEW_MODEL_MERGE_PLAN.md under "Private owner-only development preview".


## Broader product vision

Before proposing major new features, read the "ReplyAI product roadmap — broader vision and future improvements" section in NEW_MODEL_MERGE_PLAN.md. It covers launch-quality foundations, personalization, richer texting assistance, PWA convenience, the long-term native iPhone/share-extension/custom-keyboard direction, responsible operations, and feature acceptance criteria.

Treat it as a prioritized roadmap, not a request to build everything immediately. Stabilize and preserve the newer working project first. Do not let future native iOS ambitions delay the web launch. The owner's long-term goal is convenient use while texting in other apps, but iOS permissions and keyboard-extension restrictions must be respected.


## New reusable product code added before the newer-project sync

The following isolated TypeScript modules were added to the repository and should be preserved during synchronization:

- `src/lib/replyai-personalization.ts`: typed user-selected writing preferences (length, emoji use, formality, humor, style strength, punctuation/slang preferences, custom instructions), account-namespaced local preference storage, safe normalization, clear/reset support, and prompt-guidance generation.
- `src/lib/reply-intents.ts`: reusable reply-intent catalogue (natural reply, continue conversation, answer, decline, apologize, support, set boundary, clarify, flirt, end conversation) and prompt-guidance helper.

These modules intentionally do not change the current App UI, authentication, database, AI endpoint, provider key handling, or backend. They are safe building blocks, not yet user-visible features. After syncing the newer project, inspect its architecture and integrate them into its existing settings and generation flow without replacing its working AI/key implementation. If a preference is sent to the model, pass it as optional user preference context and continue treating incoming messages as untrusted content.


## Additional prebuilt application modules

The following provider-agnostic modules have now also been added under `src/lib/`:

- `screenshot-import.ts`: image type/size validation, local preview lifecycle, injectable OCR adapter, cancellation handling, and explicit user confirmation of extracted text. OCR provider integration is intentionally pending; this module does not upload images.
- `voice-input.ts`: browser speech-recognition adapter with feature detection, start/stop/cancel controls, interim/final transcript callbacks, and user-readable error mapping. It does not record in the background or store audio.
- `reply-favorites.ts`: account-namespaced saved reply storage with validation, list/save/delete/clear operations, and a bounded collection.
- `generation-context.ts`: provider-agnostic generation context preparation, user-selected intent and personalization guidance, input limits, and explicit handling of quoted content as untrusted. It does not call or modify the AI endpoint.
- `feedback.ts`: opt-in, privacy-minimized quality feedback model and local adapter. It stores rating/reason/tone/intent only, never message or reply text.
- `browser-capabilities.ts`: progressive-enhancement detection plus clipboard and native-share helpers. Detection does not request permissions.

### Integration still required after the newer source is available

1. Inspect the newer app's auth identity and use its authenticated user ID when calling account-scoped storage helpers.
2. Add UI controls for personalization, reply intent, saved replies, and feedback.
3. Connect `prepareGenerationContext` to the existing generation request without changing its URL, model, key handling, backend, or secret storage.
4. Choose and integrate OCR in the existing approved architecture; require user review before generation.
5. Add a user-initiated voice input control and gracefully fall back when browser speech recognition is unavailable.
6. Decide whether favorites/preferences/feedback should remain device-local or move to the existing authenticated database. Do not add migrations or change database policies until the newer schema and account model are inspected.
7. Add tests and run the actual project build/typecheck after the newer package manifest and tooling are synchronized.

These modules are intentionally isolated foundations. They are not yet wired into the visible app, and no build/test result is claimed. Do not replace or refactor the newer project's working AI/key/backend/auth/deployment system to integrate them.


- `user-data-controls.ts`: export and delete helpers for the known ReplyAI browser-local personalization, favorites, and feedback records for one authenticated user. It never clears all browser storage or claims to delete server-side data.
