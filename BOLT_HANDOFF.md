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


---

# APPENDIX — COMPLETE NEWER-PROJECT MERGE PLAN

> This appendix incorporates the complete merge plan into the handoff so Bolt and any coding agent can use one document. If older instructions elsewhere in this file conflict with the owner's latest clarification below, the latest clarification wins: preserve the newer project's working AI/key/backend/auth/deployment system exactly as-is.

# ReplyAI — Newer Working Project First, Original Feature Recovery

**Owner's clarified direction (December 2026):** The newer Bolt project is already the working website and working AI system. Its resolved Supabase/API-key setup is not to be changed. The purpose of the merge is to bring over anything valuable that exists in the original GitHub project but is missing from the newer project. If the newer project already contains everything needed, still sync that newer working project into the original GitHub repository so GitHub becomes its shared code home and future development can continue there.

## Source projects and safety

- Original GitHub repository: https://github.com/KtoDrizzy/ReplyAI
- GitHub branch: `main`
- Original pre-merge snapshot: `pre-new-model-merge-backup`
- Original Supabase project (historical): `https://plsuytpfzfspoprlbgsk.supabase.co`
- Original Edge Function (historical): `generate-replies`

The backup branch was created before this merge and must remain intact. Never force-push, delete the backup, reset a database, or perform destructive changes.

**Priority order:**
1. Preserve the newer Bolt project's currently working website, AI generation, and resolved key/secret configuration exactly as they are.
2. Recover original-only product features and useful code from the original GitHub repository.
3. Put the combined/newer working project into this original GitHub repository so future work can happen from one shared repository.
4. Continue development from that working baseline.

The newer Bolt project is the source of truth for the current working AI/key integration. The original GitHub project is the source of truth for identifying potentially missing original features and existing project history/docs. Do not assume the original backend must replace the newer backend.

## ABSOLUTE DO-NOT-TOUCH RULE: working newer AI and key system

The owner explicitly says the newer project's Supabase/API-key issue has already been resolved and wants that working system kept.

**Do not modify, replace, migrate, refactor, or "improve" the newer project's working AI connection or its resolved Supabase/API-key/secret setup as part of this merge.**

In particular:
- Do not replace its current AI endpoint, Edge Function, server function, provider proxy, or secret retrieval mechanism with the original repository's `generate-replies` function.
- Do not move its key from its current working secure location.
- Do not change its secret names, key storage table, access policies, service-role access, environment variables, model configuration, or deployment wiring.
- Do not replace its database/auth provider with the original Supabase project just because the original used it.
- Do not overwrite its working backend/configuration files with older versions from GitHub.
- Do not ask the owner to re-enter, copy, expose, or rotate the working key as part of this merge.
- Do not commit any key or secret to GitHub, frontend code, browser storage, logs, screenshots, or chat.
- Preserve the current working AI behavior and verify it still works after the source sync.

You may inspect the architecture read-only to understand dependencies and avoid breaking it. If you identify a genuine security risk, explain it separately and ask before changing the working system. This merge is not authorization to change it.

The exact implementation of the newer project's resolved key system has not been independently inspected in this repository. Bolt previously reported a private database-table approach after it could not use its secret-setting API, but verify the actual newer source/config rather than assuming that report is exact.

## Merge objective

Do not rebuild the newer project from scratch and do not redesign or rewrite working parts unnecessarily.

1. Inspect the complete newer Bolt project and record its current working files, backend integrations, AI/key configuration, account system, reply history, settings, and features.
2. Inspect the original GitHub project and identify original features/files that are absent from the newer working project.
3. Compare feature-by-feature and file-by-file.
4. Bring across only missing original functionality and necessary supporting code, adapting it to the newer project's architecture.
5. Keep the newer project's layout, working AI system, key setup, backend connections, and current data behavior intact.
6. If the newer project already contains all necessary features, do not make unnecessary application-code changes. Still sync the newer working project into this original GitHub repository, preserving relevant original-only documentation and history.
7. Once synchronized, use this repository as the shared source of truth for continued development.

## Original features to check for — preserve or restore only if missing

- Sign up, sign in, and sign out.
- Existing account system and user-specific data behavior.
- Private reply history: save, view, and delete.
- Six tones: Casual, Funny, Flirty, Confident, Supportive, Serious.
- Incoming message and optional conversation context.
- Personal texting-style examples and persistence.
- Multiple generated replies.
- One-tap copy.
- Refinements: shorter, friendlier, more confident, more natural.
- Light/dark themes.
- Sample messages.
- AI status display/checker (keep the newer working implementation if present).
- Mobile-first and iPhone-friendly layout.
- Existing rate limiting and other useful safeguards, if compatible with the newer backend.
- Any additional original features discovered during inspection.

Do not assume a feature is missing just because its implementation differs. Confirm the feature works in the newer project before deciding to port anything.

## Account and data preservation

The owner wants the newer working app preserved. Before any change to authentication or data storage:

1. Identify which auth provider and database the newer project actually uses.
2. Identify which auth provider and database the original project uses.
3. Determine whether the newer project already contains the accounts, history, and settings that must remain in place.
4. Do not migrate, merge, delete, overwrite, or replace either project's user data as part of a code sync.
5. Do not replace the newer project's current auth/database with the original Supabase setup without explicit owner approval.
6. If original-only user data might need to be carried over, stop and propose a separate data migration plan. A GitHub code merge does not migrate database records or accounts.

Original Supabase migrations, RLS policies, and backend files should be preserved as historical/original implementation where useful, but they must not be wired into the newer app in a way that displaces its working backend.

## Safe GitHub synchronization procedure

### Phase 1 — inspect the newer project first (no writes)

1. Inspect the full newer Bolt project source, including package files, application entry points, components, auth, data access, AI calls, backend functions, environment-variable names, secret storage, and deployment configuration.
2. Record the current working AI/key flow and mark every file/configuration involved as **protected — do not change**.
3. Run/read the current app's feature list and compare it with the original repository.
4. Produce a clear list of: (a) features already present in newer project, (b) original features genuinely missing, (c) original-only docs/config worth retaining, and (d) conflicts.
5. Do not change the working project or its backend during this phase.

### Phase 2 — prepare a safe GitHub sync

1. Use the existing repository `KtoDrizzy/ReplyAI`; do not create a disconnected replacement repository.
2. Keep `pre-new-model-merge-backup` unchanged.
3. Create a new integration branch from current `main`, such as `sync/newer-working-project`.
4. Copy/sync the newer project's current working source into that branch.
5. Preserve original-only documentation and useful project history, including `BOLT_HANDOFF.md` and this merge plan. Keep original backend/migration files if useful for reference, but ensure the newer app does not accidentally import or invoke obsolete original backend code.
6. Resolve each conflicting file intentionally. Newer working app/config wins for files needed to preserve its functioning behavior. Original-only features are ported only when genuinely missing and compatible.
7. Never overwrite protected AI/key/backend configuration with old GitHub versions.
8. Do not include any secrets, real keys, credentials, database dumps, or private user data in GitHub.
9. Show the planned file additions/replacements/preserved files before pushing if the platform supports review. Do not force-push.

### Phase 3 — restore only missing original functionality

1. Implement only features confirmed missing from the newer app.
2. Adapt any restored feature to the newer app's existing architecture and backend. Do not introduce a second conflicting auth/database/AI system.
3. Keep the newer interface and all currently working behavior.
4. Keep the AI/key configuration untouched.
5. If a feature cannot be restored without changing the working AI/key system or migrating data, stop and explain the tradeoff for owner approval.

### Phase 4 — verify

Run available checks:
- `npm run typecheck` (if configured)
- `npm run lint` (if configured)
- `npm run build` (if configured)

Test the newer project's existing working behavior before and after sync:
- AI status and a real AI generation request.
- All six tones.
- Reply refinements.
- Copy.
- Sign up/sign in/sign out, where test accounts are available.
- Save, view, and delete history.
- Personal style.
- Settings and themes.
- Mobile/iPhone layout.

Do not claim a test passed unless it was actually run. If live credentials or deployment access are unavailable, mark the test **not verified**. Never make test changes to production user data.

## After synchronization

- Push the combined newer working app to the existing GitHub repository on a review branch, then merge to `main) after checking the diff and build.
- Confirm the exact branch and commit containing the newer app.
- Explain how to connect/reopen that repository in the original Bolt workspace.
- Do not assume Bolt auto-syncs in both directions. State whether a manual pull/re-import is needed.
- Do not redeploy or modify the newer AI/key backend unless required and explicitly approved.
- A GitHub code sync does not transfer private secrets, database records, user accounts, or deployment settings. Preserve those in their existing working service.

## Owner constraints

The owner works from an iPhone, has no computer, and does not code. Perform repository work directly where possible. Give one simple account/permission step at a time only when owner action is unavoidable. Do not ask the owner to inspect code or troubleshoot logs manually.

## Definition of done

The newer working ReplyAI remains intact, including its resolved Supabase/API-key/AI system. Any genuinely missing original features are added without disrupting that system. The resulting working project is synchronized into `KtoDrizzy/ReplyAI`, with a preserved pre-merge backup, no leaked secrets, a usable live preview, and honest test results. If no original features are missing, the newer app is still synchronized to GitHub and becomes the baseline for future development.


## Private owner-only development preview (new requirement)

The owner wants ChatGPT-assisted development to inspect the actual rendered ReplyAI preview and diagnostics. This must be implemented only after the newer working project has been synchronized and its actual auth/backend architecture has been inspected.

### Access boundary — owner account only

- The development preview, diagnostics, and any development-only controls must be restricted to the owner's own authenticated ReplyAI account.
- Do not rely on an obscure URL, frontend-only route guard, client-side user ID check, or a shared secret embedded in the browser.
- Enforce authorization server-side on every protected request using the existing newer project's authenticated session and trusted server-side identity.
- Allow only the explicitly designated owner account ID. Do not grant access to all signed-in users.
- Deny access by default when signed out, when the session is invalid, or when the owner identity cannot be verified.
- Do not expose another user's messages, history, profile, settings, account details, or private data through preview/diagnostic endpoints.
- Do not expose AI provider keys, Supabase service-role credentials, secret-table contents, environment values, auth tokens, or private backend configuration.
- Keep the preview read-only. No endpoint may change production data, account settings, secrets, AI configuration, or deployment settings.
- Do not add remote shell, arbitrary code execution, unrestricted database queries, or general-purpose admin access.
- Do not create a public preview URL. Use the platform's authenticated preview/share mechanism if available; if ChatGPT cannot authenticate to that mechanism, explain the limitation rather than weakening access controls.
- Keep this feature separate from the working AI generation/key system. Do not modify its endpoint, secret storage, model settings, backend function, or deployment wiring to implement preview access.

### Implementation sequence

1. First sync the newer working project into this repository and inspect its actual auth provider and account identity model.
2. Ask the owner to identify/confirm the exact account that should be the sole authorized owner if it is not unambiguously available from trusted project configuration. Never guess an account ID.
3. Add a server-verified owner allowlist using a non-secret account identifier stored in the platform's supported server-side configuration. Never hardcode a guessed ID or trust a client-supplied ID.
4. Add only minimal read-only preview/diagnostic functionality that the platform actually supports. Prefer the platform's own authenticated preview sharing over building a custom remote browser.
5. Verify that a second ordinary account and a signed-out visitor are both denied, and that the owner account can access only its own preview/diagnostics.
6. If the hosting platform cannot securely expose the preview to ChatGPT, stop at the secure owner-only preview and provide the supported manual connection step. Do not weaken authentication to make a link work.

Do not implement this against the original GitHub auth code before the newer working project is synced. Its current auth/backend may differ, and the newer project remains authoritative.


# ReplyAI product roadmap — broader vision and future improvements

This roadmap captures product ideas for the owner and future coding agents. It is a direction-setting backlog, not permission to implement everything at once. Keep the current working newer app stable, preserve its AI/key system, and prioritize features by user value, reliability, privacy, and implementation cost. Do not delay a working launch for speculative features.

## Product principles

- ReplyAI should help people communicate in their own voice, not make everyone sound like the same generic AI.
- Fast, natural, useful replies matter more than flashy features.
- The app must work beautifully on an iPhone first, while remaining usable on desktop and Android browsers.
- Give users control over personalization, saved information, and privacy. Never silently learn from private messages.
- Be transparent when AI is uncertain, unavailable, or using a different capability.
- Keep the basic experience simple. Advanced features should be optional and progressively disclosed.
- Never use private user messages for training or analytics unless a future, explicit, informed opt-in design is approved.
- Build in small, testable increments. Avoid adding several new systems or dependencies at once.

## Phase A — launch-quality foundation (highest priority)

1. **Mobile-first polish:** test common iPhone screen sizes, Safari, safe-area spacing, keyboard behavior, scrolling, tap targets, text sizing, and dark/light themes.
2. **Reliable generation states:** clear loading, retry, timeout, offline, rate-limit, and service-unavailable states. Prevent duplicate submissions and preserve the user's unsent input after errors.
3. **Useful reply controls:** easy copy, regenerate, favorite/save, and refine actions. Make copied/saved feedback clear and accessible.
4. **Reply quality:** return meaningfully different options rather than five near-duplicates; keep replies concise by default and respect the requested tone and context.
5. **Onboarding:** a short optional first-use walkthrough explaining paste message → choose tone → generate → copy. Include a sample that can be tried without sending personal data.
6. **Account experience:** clear sign-up/sign-in, password reset, sign-out, session expiry handling, and understandable account errors. Keep each user's records private.
7. **History quality:** search/filter history, reopen a past generation, favorite useful replies, and delete individual entries or all history with confirmation, if supported by the existing data model.
8. **Accessibility:** semantic labels, screen-reader support, keyboard navigation, sufficient contrast, reduced-motion support, and clear focus indicators.
9. **Quality gates:** automated checks, error handling, dependency review, and a repeatable mobile test checklist before each release.

## Phase B — make replies feel personal (core product differentiation)

1. **Personal texting profile:** optional user-controlled preferences such as short vs. detailed, emoji frequency, punctuation, slang level, formality, humor, and warmth.
2. **Writing samples:** let users add, preview, edit, and delete examples of their own writing. Explain exactly what is saved and where.
3. **Style strength control:** let users choose whether the AI should lightly or closely follow their examples, without copying sensitive sample content into unrelated replies.
4. **Per-conversation context:** allow optional context for the current request without saving it permanently unless the user chooses to.
5. **Saved tone presets:** allow custom combinations such as "my normal texting", "work professional", "dry humor", or "warm but not too much".
6. **Feedback loop:** simple optional feedback on a generated reply (helpful/not helpful and why). Use it to improve that user's preferences only when clearly explained and consented to; do not silently train on private messages.
7. **Personalization controls:** view, edit, pause, reset, export, and delete saved preferences and writing samples.

## Phase C — richer everyday texting assistance

1. **Conversation-aware replies:** optional multi-message context, with clear controls for which messages are included.
2. **Screenshot import:** allow a user to select a screenshot, extract visible text on-device or through a secure, disclosed processing path, let them review/edit extracted text, and only then generate a reply. Never upload or retain screenshots unexpectedly.
3. **Voice input:** optional speech-to-text for the message/context field, with a review step before generation.
4. **More useful reply intents:** answer a question, keep a conversation going, politely decline, apologize, set a boundary, clarify a misunderstanding, flirt, show support, or end a conversation respectfully.
5. **Adjustable reply length:** short, balanced, or detailed.
6. **Context-aware safeguards:** avoid inventing facts, commitments, feelings, or personal experiences the user did not provide. Flag when a response assumes missing information.
7. **Language support:** detect the incoming message language and optionally reply in that language or translate, with a user-controlled choice.
8. **Favorite replies and reusable snippets:** let users keep their own frequently used phrases and insert them into drafts.

## Phase D — convenience, retention, and platform experience

1. **Installable web app (PWA):** evaluate add-to-home-screen support, app icon, splash screen, and safe caching of only non-sensitive assets. Do not cache private messages or credentials in an unsafe way.
2. **Fast start:** remember non-sensitive UI preferences and the last selected tone; never unexpectedly restore private message content on a shared device.
3. **Responsive desktop layout:** make the website comfortable on larger screens without compromising the iPhone experience.
4. **Helpful empty states:** sample prompts, examples, and explanations when history or favorites are empty.
5. **Product feedback/contact:** a clear way to report bugs or suggest features without attaching private conversation text by default.
6. **Release notes:** communicate meaningful changes and known issues in plain language.
7. **Privacy and trust pages:** plain-language privacy policy, terms, AI limitations, data retention explanation, and contact/support route before public launch. Ensure policy matches actual data handling; never claim practices that are not implemented.
8. **Search discoverability:** basic page metadata, share preview, and accessible public landing-page content, while keeping signed-in app content private.

## Phase E — future iPhone-native experience (long-term vision)

The owner's larger goal is to use ReplyAI while texting in other apps, with minimal app switching. A website alone cannot install a system-wide iOS keyboard or read other apps' conversations. Treat this as a separate native-app project after the web product is stable.

Explore, in order:
1. **Share extension / share-sheet workflow:** let a user intentionally share selected text into ReplyAI, generate a response, then copy or share it back.
2. **Native iOS app:** provide a secure signed-in experience and shared account preferences/history where appropriate.
3. **Custom iOS keyboard extension:** investigate Apple's keyboard-extension restrictions, permissions, network access, text-field limitations, and user privacy before promising functionality. The keyboard must work with user-initiated text and must not secretly read messages from other apps.
4. **Screenshot and clipboard workflows:** use explicit user actions and OS permissions; never assume unrestricted access to another app's content.
5. **Cross-device continuity:** sync only user-approved preferences and data through the existing secure account model.

Do not promise that ReplyAI can automatically monitor, read, or inject replies into every messaging app. iOS controls what extensions can access, and each integration must follow platform rules.

## Phase F — responsible operations and sustainable growth

1. **Owner-only operations view:** a private, server-authorized owner account area for aggregate service health, release status, and non-sensitive diagnostics. Do not expose customer messages, passwords, tokens, API keys, secret tables, or unrestricted database controls.
2. **Privacy-safe service metrics:** track aggregate counts such as generation success/failure, latency, and error categories without recording message contents or personal identifiers unnecessarily.
3. **Abuse prevention:** server-side rate limits, request size limits, authentication checks, and protections against automated abuse. Apply limits fairly and explain them to users.
4. **Cost controls:** monitor provider usage and set safe server-side limits/alerts where supported. Never expose provider credentials to the browser.
5. **Backups and recovery:** document database backup/restore and deployment rollback procedures before public growth.
6. **Security review:** verify access controls, row-level ownership, input validation, dependency updates, and secret handling before launch and periodically afterward.
7. **Support process:** simple bug-report intake, issue triage, and a public status/known-issues message if service reliability requires it.

## Suggested prioritization

**Build before public launch:** Phase A essentials, account privacy checks, clear privacy/terms pages that match reality, reliable generation/error handling, and mobile Safari testing.

**Build after launch based on real usage:** Phase B personalization, improved history/favorites, Phase C intents and screenshot import, and PWA improvements.

**Explore as a separate project:** Phase E native iPhone app, share extension, and custom keyboard. Do not let this block the web launch.

**Keep owner-only:** development preview, internal diagnostics, deployment/release controls, and aggregate operations tools. Enforce permissions server-side for the designated owner account only. Ordinary users must never see or access these tools.

## Feature acceptance checklist

For every new feature, confirm:
- It solves a real user problem and has a clear place in the interface.
- It works on iPhone Safari and does not break existing mobile behavior.
- It respects account boundaries and server-side authorization.
- It does not expose secrets or another user's information.
- Users understand what data is sent, saved, or retained.
- It has loading, empty, error, and success states where relevant.
- It can be tested without modifying real users' production data.
- Existing AI generation, key storage, auth, history, and deployment remain intact unless the owner explicitly approves a separate change.
- The change is documented and can be rolled back safely.


---

## Owner priority — minimize Bolt work and preserve its token budget

The owner is working from an iPhone, has no coding experience, and wants the ChatGPT/GitHub workflow to carry as much of the development as possible. **Do not spend Bolt tokens on work that can be completed safely in GitHub by the coding assistant.**

### Division of work

**ChatGPT / GitHub assistant should do as much as possible directly in the repository:**
- Inspect and understand all available source files before editing.
- Compare original features with the newer synced app and identify actual gaps.
- Port and integrate compatible missing features into the newer app architecture.
- Build and refine the interface, responsive behavior, accessibility, error states, validation, and user-facing copy.
- Add tests and configuration only when compatible with the newer project's actual tooling.
- Review security boundaries, account scoping, privacy, and data handling.
- Update documentation, changelog, and this handoff as work progresses.
- Make small, reviewable commits on a working branch; preserve the backup branch and never force-push.
- Re-read changed files and inspect diffs after each logical change.
- Avoid unnecessary dependencies and avoid touching protected AI/key/backend/auth/deployment files.

**Bolt should be used only for tasks that require Bolt's own environment or cannot be performed through GitHub:**
1. Open/import the newer working project and perform the one-time source synchronization to the existing GitHub repository/review branch.
2. Resolve any platform-specific GitHub connection or import permission that only the owner can approve.
3. Provide or refresh the live Bolt preview when the GitHub-hosted preview cannot do so.
4. Run the actual project build/typecheck/lint and browser preview checks if those cannot be run elsewhere; report exact output rather than making broad claims.
5. Perform only any final platform-specific deployment action that the owner explicitly approves.

Do not ask Bolt to redesign, rewrite, rebuild, refactor, or independently implement the roadmap by default. Do not ask it to re-solve the working AI connection or API-key setup. Do not spend tokens asking it to explain code that can be inspected from GitHub. If ChatGPT can safely make a repository change, it should make that change directly and leave Bolt out of it.

### Minimal synchronization request

When the newer project is ready to sync, give Bolt this single instruction:

> Read this complete BOLT_HANDOFF.md. The newer project currently open in Bolt is the authoritative working app. Preserve its working AI connection, Supabase/API-key handling, backend functions, model configuration, authentication/data backend, and deployment wiring exactly as they are. Do not rebuild or redesign the app and do not implement roadmap features. Compare the newer project with the original repository only to identify missing files/features, then synchronize the newer project's current source into KtoDrizzy/ReplyAI on a new review branch, preserving this handoff and the pre-new-model-merge-backup branch. Do not include secrets or user data. Show the file conflict summary and resulting branch/commit. Stop after synchronization; ChatGPT will handle the remaining repository development. Only run platform-specific checks that ChatGPT cannot run through GitHub, and report exact results.

### Working rules after synchronization

- Treat the synced newer app as the source of truth; do not reintroduce old app files wholesale.
- Before changing code, inspect the newer package manifest, entry points, auth/session handling, AI request path, data layer, and deployment configuration.
- Mark the AI/key/backend/auth/deployment files as protected and avoid editing them unless a specific integration demonstrably requires it and the owner approves.
- Integrate the prepared `src/lib/` modules only where useful; do not add dead UI or pretend an unconnected helper is a finished feature.
- Make all safe code/documentation/test improvements directly in GitHub, with small commits and clear summaries.
- Keep a short list of genuinely unavoidable owner/Bolt actions. Do not send the owner a long technical checklist.
- Never claim a feature is complete until it is connected to the app, tested, and usable in the preview.
- If a build or test requires the Bolt runtime, ask Bolt to run only that specific check after the code is prepared; do not hand the implementation back to Bolt.


## Owner account — full access to every feature, including paid features

The owner requires their own ReplyAI account to have full privileges across the entire product, including every feature that is otherwise restricted to paid plans, subscriptions, premium tiers, or paywalls.

Implementation requirements after the newer working project is synced and its real authentication/entitlement architecture is inspected:

- Grant the owner's account a permanent owner-only entitlement override covering all current and future product features, including premium/paywalled features.
- Verify the owner identity server-side on every privileged request using the authenticated session and a trusted, explicitly confirmed owner account ID. Never trust a client-supplied user ID, role, plan, or boolean flag.
- Do not guess or hardcode an unverified owner account ID. Obtain/confirm the exact account identity when the newer project's auth information is available.
- Keep this override separate from and do not modify the working AI connection, API-key/secret storage, model configuration, backend functions, or deployment wiring.
- Preserve normal subscription, payment, plan limits, and paywall behavior for every other account. This is an owner entitlement, not a general bypass or a removal of monetization.
- Apply the entitlement consistently to both UI visibility and server-side/API authorization. Hiding a paywall in the frontend alone is not sufficient.
- Ensure the owner can access features even if those features are otherwise premium-only, without requiring the owner to purchase a subscription.
- Add tests proving the designated owner receives all entitlements, ordinary users retain their actual plan entitlements, and unauthenticated/forged client requests cannot claim owner privileges.
- Document the owner override and its secure configuration. Never expose secrets or grant broad admin/database access as a side effect.

Do not implement this against the original repository's old auth system. Wait until the newer project has been synced and the actual account/entitlement model is inspected, then implement the smallest secure change compatible with that architecture.


## Development progress after newer-project synchronization (December 4, 2026)

The newer project's source is synchronized on `bolt-sync-newer-project`. ChatGPT-assisted development has begun on that review branch only.

Completed safe UI integration:
- Added `src/components/SavedReplies.tsx` and a Saved tab.
- Added a Save control to generated reply cards.
- Saved replies use the existing `reply-favorites.ts` helper and are stored locally under the authenticated user's ID. They are not sent to the AI service or database.
- Copy and remove controls are available in the Saved tab.

Still pending:
- Personalization and reply-intent modules are not connected to generation. The current Edge Function request contract accepts only message, tone, conversation context, style examples, and count. Do not pass unsupported prompt fields or change the newer working backend/key setup without explicit review.
- Voice input, screenshot/OCR, feedback, and local-data export/deletion are not yet exposed in the UI.
- Owner-only premium entitlement and private preview are not implemented. The owner's authenticated Supabase user ID has not been verified, and no owner ID may be guessed. Implement server-side authorization only after the real auth/backend identity source is available.
- No build, typecheck, live preview, authenticated generation test, or mobile end-to-end test has been independently run by ChatGPT. No GitHub Actions push workflow ran for the latest commit.

Latest reviewed branch commit at this update: `e14e99fd9de6da81981f10dcd6b009756631ecf6`. Keep all work on this review branch until code review and actual app checks are complete. Do not merge to `main`, deploy, or apply migrations as part of this progress update.

Additional safe UI integration after the first progress note:
- Added `LocalDataControls` to My Style, with explicit-confirmation deletion and export for the existing browser-local personalization, saved-reply, and feedback stores only.
- The UI explicitly states that Supabase account data, server-side reply history, and saved texting-style examples are not included. No server-side deletion or database changes occur.

Latest branch commit: `1cd8d1a20230f367431944d644f786333c01d785`. These changes remain unbuilt and untested in a real browser; verify the Vite build and iPhone preview before treating them as release-ready.


## Additional feature integration progress (December 4, 2026)

The review branch now includes these further UI integrations:
- Voice typing in the composer using the existing browser SpeechRecognition adapter. It is user-started/user-stopped, does not save audio in ReplyAI, and is shown only when the browser exposes SpeechRecognition. Browser support and microphone behavior still require device testing; iOS keyboard dictation remains a fallback.
- Ten selectable reply intents. The selected intent guidance is sent through the existing `conversationContext` field; no new request field or Edge Function/backend/key change was made.
- Personalization settings for reply length, emoji use, formality, humor, style strength, slang, punctuation, and custom instructions. Preferences are stored locally per authenticated user and their guidance is included in the existing `conversationContext` field during generation. Existing AI endpoint contract remains unchanged.
- Helpful/not-helpful feedback on generated replies, stored locally without message or generated reply text.
- Native share-sheet options for generated and saved replies, with copy fallback where sharing is unsupported.
- Composer now syncs fields when reopening a history item. Profile texting-style input is capped at the backend's existing 1,200-character limit, and missing profile values clear stale local state.
- Local-data deletion now reloads the app after successful deletion so visible in-memory preferences are cleared too.

Privacy/architecture notes:
- No new server request fields, tables, migrations, secret handling, auth configuration, AI model selection, or Edge Function code were changed by these integrations.
- Personalization and intent guidance travel in the existing conversation-context string, which is user-provided request context. This is a compatibility bridge, not a dedicated system-level instruction channel; validate output quality during preview before release.
- Voice recognition availability depends on the browser and may be unavailable on iOS Safari; the UI only appears when the browser exposes the API.
- Screenshot OCR is still not integrated because no OCR provider/adapter is configured. The existing screenshot module validates local images only and intentionally does not upload them.
- Owner-only premium entitlement/private preview remain pending until the actual owner auth identity and trusted server-side authorization source can be verified. Do not guess an owner ID or use client-side flags.

Verification status:
- Source files and branch commits were fetched again after these edits to confirm integration points.
- No independent Vite build, TypeScript check, unit test, browser preview, microphone test, share-sheet test, live AI request, or iPhone end-to-end test has been run. Do not call these changes release-ready until Bolt or another supported runtime verifies them.
- No merge to `main`, deployment, database migration, or backend/key/auth modification has occurred.

Latest source changes are committed on `bolt-sync-newer-project`; verify the current branch head through GitHub before any later merge.

Build automation preparation:
- Added `.github/workflows/ci.yml` to run `npm ci`, `npm run typecheck`, and `npm run build` on pushes to `main` / `bolt-sync-newer-project` and pull requests targeting `main`.
- GitHub currently reports no workflow runs or commit status checks for the workflow commit, so this automation has not yet produced a build result. Do not treat the workflow file's presence as a passing build. A runtime with Actions execution or Bolt is still needed to verify it.
