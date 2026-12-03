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
