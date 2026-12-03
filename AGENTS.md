# Stash development rules

- Inspect Git status before changing files. Work on an appropriate development branch.
- Never blindly stage everything. Stage relevant maintained files explicitly, inspect the staged diff, and exclude unrelated user changes.
- Keep internal plans, progress, audits, acceptance evidence and visual galleries in the private external archive or an explicitly ignored workspace. Do not commit them.
- Never commit temporary files, generated galleries, database backups, real financial data, environment secrets, private keys, browser profiles, cookies or sessions.
- Maintain essential public documentation, README and CHANGELOG. Preserve source assets, migrations, lockfiles, operational/recovery scripts and meaningful tests. Check references before relocating documents; preserve important financial, architectural, security and recovery knowledge.
- Keep development archives outside tracked files; do not rely on Git history as their only copy. Never weaken backup storage or off-device key separation.
- Review staged changes for secrets and personal information. Run applicable tests, lint, type checking, production build and security checks before release.
- Preserve owner authentication, RLS/grants, audit/revision history, replay/idempotency protections, integer-paise allocations and Asia/Kolkata financial dates. Never modify real records for testing; use isolated synthetic fixtures and mocked providers.
- Preserve Gemini gemini-3.5-flash-lite, Free-tier-only policy, 10 accepted requests/day, 15-second spacing and existing Los Angeles quota reset semantics. Explicit invocation only; never enable billing, paid fallback or other paid services.
- Never force-push, rewrite history, rotate credentials, change repository visibility/name/license or deploy/modify production without explicit authorization for that operation. Push only when authorized. Production releases additionally require the current reviewed backup/restore/drift safeguards and explicit release authorization. Release authorization does not imply owner notification/channel opt-in or authorization to start Phase 3. Ordinary development stays isolated from production.
- For resumption read `private/phase262/PHASE_2_6_2_PROGRESS.md` and adjacent plan/matrix/audit. Historical archive lives alongside the checkout in `../ExpenseTracker-PrivateArchive`; exact local paths are retained privately. Update private progress at meaningful checkpoints and before interruptions.
