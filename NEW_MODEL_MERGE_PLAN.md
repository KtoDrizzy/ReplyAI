# ReplyAI merge plan — consolidated into the handoff

The complete merge plan, owner clarifications, protected-system rules, product roadmap, owner-only preview requirements, and prebuilt-module integration instructions have been consolidated into one canonical document:

**[Open the complete BOLT_HANDOFF.md](./BOLT_HANDOFF.md)**

Use that single document for the next Bolt synchronization and all future coding work. This file is retained as a pointer so existing references do not break. Do not follow older standalone copies or recreate a separate plan.

The controlling rule remains: the newer Bolt project's working AI connection, API-key/secret handling, backend functions, model configuration, authentication/data backend, and deployment wiring must be preserved untouched during synchronization. Restore only genuinely missing features from the original repository, adapted to the newer architecture.
