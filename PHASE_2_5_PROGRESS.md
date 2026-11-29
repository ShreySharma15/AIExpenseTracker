# Phase 2.5 implementation progress

Updated: November 29, 2026 (Asia/Kolkata). This is the interruption-recovery record. Update it after each significant step, test result, commit, migration change or blocker; do not wait for a whole stage to finish.

## Current state

- Production Phase 1/2 source baseline: `df60713e13bb8ff841fb3bd2f13e36cc395cc4b5` on `main` at task start.
- Resumed November 29: inspected Git/specification/progress and verified partial work. Parser/intent/interaction/flow tests passed 8/8; added forced-review and draft-note CAS/replay tests, which passed. Lint and typecheck passed. No production changes.
- Read backend 012 is committed as `d36a7b6`. Simplified/legacy shared/debt intent grammars are implemented and targeted tests passed; latest Unicode-message-limit hardening needs a quick parser rerun. Telegram routing, generic contact/debt-choice flows, export downloads/encryption/restore and final local E2E remain pending. Hosted tests are explicitly deferred by the owner, not a reason to stop local work.
- Read the user's attached implementation brief completely. It authorizes the entire Phase 2.5 scope, sequential verified stages, a dedicated development branch, and meaningful commits. It does not authorize production migrations, production deployment or new production financial test writes.
- Required finalized specification: `docs/PHASE_2_5_IMPLEMENTATION_PLAN_UPDATED.md`. Initially absent, then available after the user reconfirmed the path. **Read completely: all 17 sections, including the acceptance matrix and proposed defaults.** It is the implementation specification; the user's explicit boundaries take precedence over document instructions.
- Existing untracked `docs/USER_GUIDE.md` predates this task and must be preserved. Do not accidentally include unrelated files or ignored data in commits.
- No production data, configuration, webhook or billing changes have been made for Phase 2.5.

## Scope and stage tracking

Statuses mean actual implementation/evidence, not intent. Expand this checklist into the finalized specification's individual requirements once that file is available.

| Stage | Status | Requirements and verification still needed |
| --- | --- | --- |
| 1. Inspection/preparation | In progress | Read finalized plan; inspect architecture/migrations/security; verify existing 10/day Gemini cap and interval; establish fresh tests/lint/types/build; check actual browser access and read-only production configuration; create branch; establish adequate encrypted backup/recovery before any approved production change. |
| 2. Parser/categories/notes | In progress | Pure parsing/notes/inference tested; catalog persistence, learning lifecycle, schema and live compatibility still pending. |
| 3. Telegram usability | Pending | Readable confirmations, daily/monthly totals, Edit/Undo buttons, note editing/removal, recent browsing, durable state, potential duplicates, cancel/replay safeguards. |
| 4. Contacts/shared expenses | Pending | Telegram saved/one-time contacts, aliases/ambiguity, group recognition/management, simplified group input, all split methods, notes, previews and precise obligations. |
| 5. Loans/settlements | Pending | Simplified lend/borrow, multi-debt selection, explicit allocations, balances/netting, notes, confirmation and reversal safeguards. |
| 6. Reports/Gemini | Pending | Exact approved deterministic commands/reports; exactly 10/day; preserve existing interval if present; remaining requests/reset in IST; explicit /ai only; existing concurrent quota protection. |
| 7. Export/backup/recovery | Pending | Approved CSV/JSON exports with relationships, notes/categories/history; encrypted backup and verified isolated restore; never restore over production. |
| 8. Verification/release preparation | Pending | Unit/integration/database/migration/financial/concurrency/security/regression checks, lint/types/build/audit; actual isolated/preview UI and Telegram checks if access/credentials permit; docs and production approval checkpoint. |

## Completed steps

- Inspected starting Git state: `main` synchronized with `origin/main`, latest `df60713`; only the existing untracked user guide was present.
- Read the attached implementation brief and recorded its boundaries.
- Searched for the finalized plan and checked for applicable `AGENTS.md` in the checkout and parent directories; none found during initial inspection.
- Created this file before feature implementation.
- Read the complete finalized plan after it became available. Adopt its proposed defaults: 500 Unicode-character notes, escaped quoted notes, Monday-start reporting week, conservative exact-description learning and a five-minute duplicate-review window.
- Fresh baseline: 12/12 tests, lint, typecheck and production build passed. Production dependency audit: zero vulnerabilities.
- Browser access actually inspected: owner production dashboard, Telegram private chat and empty message composer, Vercel project showing deployed `df60713`, and authenticated Supabase SQL Editor. No Telegram message or financial mutation was submitted.
- Read-only production SQL confirmed Phase 1/2 markers through 009 and the existing quota function's 15-second interval. Local settings match the pinned model, Free-only policy and cap 10. SQL quota uses an owner advisory transaction lock and America/Los_Angeles day boundaries.
- Implemented pure `parsePersonalInput` with typed valid/ambiguous/invalid/unsupported results, all specified personal examples, exact grouped amounts, dates, atomic batch validation, legacy pipes/coverage and conservative debt-intent rejection.
- Implemented local 13-category keyword inference, exact learned-context precedence, active custom-category/alias lookup and ambiguity checks. Catalog persistence/lifecycle and deliberate-correction learning are NOT wired yet.
- Implemented separate notes, 500 Unicode-character validation, escaped quoted separators, literal financial words inside notes and legacy coverage-colon preservation. Four targeted parser/category/note tests pass. Initial quoted-backslash validation failed once, was fixed, and the same suite passed 4/4 on rerun.
- Drafted migration 010: stable owner-scoped category catalog/aliases/learning, null-note backfill, category IDs, audited Phase 2 note versions and idempotent `phase25_mutate`. Canonical personal financial functions gain note/category fields; existing shared/void financial bodies are factored into restricted owner helpers without changing accounting rules. Metadata-only Phase 2 notes work even with linked repayments and cannot alter amounts/allocations.
- Targeted database run passed all 5 tests (3 existing Phase 2 + 2 new migration/notes tests), including upgraded legacy data, custom category rename/archive, cross-owner/anonymous denial, note history, stale writes, source replay, Unicode length and service-role shared/void operations. A generated SQL dollar-quoting syntax error and an incorrect test assumption about another owner's seeded default categories were fixed before this successful rerun.

## Files modified

- `PHASE_2_5_PROGRESS.md` — new progress/resumption record.
- `docs/PHASE_2_5_IMPLEMENTATION_PLAN_UPDATED.md` — user-supplied approved specification, now present; preserve it with the initial checkpoint for resumability.
- `src/domain/categories.ts` — category context, deterministic rules and exact normalized lookup.
- `src/domain/notes.ts` — separate note extraction, quoting/escaping and Unicode length validation.
- `src/domain/expense-parser.ts` — Phase 2.5 pure parser; not yet used by live handlers.
- `tests/phase25-parser.test.ts` — required examples, notes, categories, monetary/date ambiguity and batch validation.
- `supabase/migrations/202611290010_categories_notes.sql` — new isolated-tested migration; NOT applied to production.
- `tests/phase25-database.test.ts` — upgrade preservation, catalog lifecycle, canonical mutation, note audit and authorization tests.
- `.env.example` — added disabled `EXPENSE_PHASE_2_5_ENABLED`; documented daily cap default 10, without changing private/local or Production settings.
- `src/server/phase25.ts` — typed category-context and canonical mutation adapter, flag and personal form validation.
- `src/components/note-field.tsx` — codepoint-aware optional note input; existing styles/focus extended to textarea only.
- `src/app/page.tsx`, `src/app/actions.ts`, `src/app/people/page.tsx`, `src/app/people/actions.ts`, `src/app/people/split-form.tsx`, `src/app/globals.css` — minimal flag-gated category/note fields, note display/audit, shared/debt note-only edits; no navigation/chart/theme redesign.
- `src/domain/expense.ts`, `src/server/ai/gemini.ts`, `tests/phase25-ai.test.ts` — preserve legacy validation by default, allow expanded categories explicitly, keep explicit notes/custom category labels local and validate model notes with mocked requests only.
- `supabase/migrations/202611290011_telegram_interactions.sql`, `tests/phase25-interactions.test.ts` — durable private callback/input state, duplicate confirmation, staged-contact rollback and stale snapshot tests.
- `supabase/migrations/202611290012_reports_exports.sql` — bounded owner-scoped history/search/report/directory/quota reads and single-statement logical snapshot, excluding ephemeral tokens/platform secrets.
- `src/domain/reporting.ts`, `tests/phase25-calendar.test.ts`, `tests/phase25-reports.test.ts`, `tests/helpers/isolated-db.ts` — IST/LA calendar helpers and isolated accounting/read/security/quota fixtures.
- `src/domain/phase25-intents.ts`, `tests/phase25-intents.test.ts` — simplified/legacy equal/exact/percent/weight splits, named payer/group candidates, loans/repayments and balance/settle intent; separate notes and no personal fallthrough for ambiguous financial intent.
- `src/domain/expense-parser.ts`, `tests/phase25-parser.test.ts` — latest change counts the 1,000-character message limit by Unicode codepoints, so a valid 500-emoji note is not rejected as overlong merely because of UTF-16 encoding.
- Preserve existing `docs/USER_GUIDE.md` until its authorized Phase 2.5 documentation update is ready.

## Git commits

- Existing baseline: `df60713` — Record verified Phase 2 production release.
- `da4fa02` — initial Phase 2.5 approved scope and resumable progress checkpoint; branch `codex/phase-2-5`.
- `b384d8b` — tested pure deterministic categories/notes/parser increment.
- `f1c5ac4` — tested owner-scoped category and audited-note migration 010.
- `fbd7788` — flag-gated website category/note compatibility and minimized explicit-AI input; tests/lint/types/build passed.
- `54a3c7f` — verified durable Telegram review/edit/duplicate backend and tests.
- `d36a7b6` — tested unified read/report/quota/snapshot backend and IST/LA calendar helpers.
- Commit verified increments, including this record, after each meaningful change. Never force-push or commit secrets, financial exports, local environment files or backup keys.

## Database migrations

- Existing 001–009 belong to Phase 1/2. The release record says they are installed in production through SQL Editor; CLI migration history may not list them. Do not reapply blindly.
- Phase 2.5 migrations created: `202611290010_categories_notes.sql`.
- Drafted `202611290011_telegram_interactions.sql` for private bot-only durable drafts, control tokens, field-input sessions, replay receipts, staged contacts, duplicate review and guarded atomic confirmation. Migration 010 additionally serializes legacy personal writes with the same owner lock for duplicate-review races; production has neither migration.
- Drafted `202611290012_reports_exports.sql`; applied only in disposable test fixtures. Its snapshot is logical application data, NOT a full hosted/platform backup. JSON/CSV delivery/encryption/restore are still pending.
- Phase 2.5 migrations applied locally/isolated: 010 in disposable PGlite fresh/upgraded fixtures; targeted tests passed.
- Phase 2.5 migrations applied to production: **none; separate explicit approval required**.

## Verification ledger

| Check | Current-task result |
| --- | --- |
| Tests | Fresh baseline: 12 passed, 0 failed. |
| Lint / typecheck / production build | Fresh baseline: all passed. |
| Dependency audit | Fresh production-dependency audit: zero vulnerabilities. |
| Financial invariants and RLS review | Pending current inspection; preserve integer paise, exact sums, owner scope, audit and atomic/idempotent mutations. |
| Gemini cap / 15-second interval | Local cap 10/model pinned/Free-only verified; interval exists in migration 002 and deployed function. Preserve it. No live generation used. |
| Browser access: Vercel / Supabase / Telegram | Authenticated existing sessions and dashboard verified read-only; no production financial test writes. |
| Isolated UI / Telegram end-to-end | Pending; separate bot/project may require credentials. Never replace production webhook. |
| Encrypted backup / isolated restore | Pending Phase 2.5 workflow. Existing Phase 1 ledger-only snapshot is not a complete current backup. |
| Production writes/deployment | Not authorized for Phase 2.5; not attempted. |

Targeted Stage 2 suite: 4 passed after fixing the initial escaped-backslash failure. Lint and typecheck passed; the initial TypeScript sentinel narrowing issue was corrected and rerun successfully. No outstanding failure in this increment.

Migration increment: targeted Phase 2/database suite 5 passed; full regression 18/18 passed; lint passed. Typecheck initially found missing test query-result types; explicit types were added and the rerun passed. No outstanding failure. No production migration attempted.

Compatibility increment: targeted AI/provider/security suite 6/6 passed, including local-only explicit notes/custom category override, empty-note preservation, length rejection and fail-closed model/cap checks. Typecheck, lint and production build passed. A conditional Supabase projection required explicit result typing; resolved. Website runtime/UI interactions with Phase 2.5 enabled have NOT been tested yet.

Interaction increment: tests plus existing Phase 2 suite passed 4/4, then interaction/upgrade/notes rerun passed 3/3 after preview/type hardening. Covers distinct-message duplicate warnings, differing notes, within-batch duplicates, Save anyway replay, cancelled drafts, durable field edit/cancel, stale controls, undo confirmation, staged-contact cancellation/rollback, changed-group rejection, expiry and direct state access denial. Latest SQL renders before/after previews and validates input JSON types. Lint/typecheck passed. These are isolated PGlite tests, not real Telegram button tests or multi-connection hosted concurrency proof.

Read-backend increment: reporting/calendar/quota suite 4/4 passed. Verified exact personal-share vs cash/debt totals, metadata-only invariance, notes/literal-percent search, owner/anonymous isolation, pagination bounds, typed unified history, snapshot exclusions, IST midnight/Monday/leap-month boundaries, LA DST reset instants, 15-second throttling and final-slot reservation logic. Initial test helper path and JWT fixture-reset mistakes were corrected; rerun passed. Lint/typecheck passed. No real Gemini request was used.

Intent grammar increment: 2 targeted tests passed plus typecheck. Covers approved shared/debt examples, all split methods, zero exact shares, fixed/relative dates, named payer, group candidate, count validation, notes and legacy compatibility; malformed/ambiguous financial intent never becomes personal spending. Lint/type session `57048` was started; latest parser Unicode change still needs its targeted rerun before commit.

## Known bugs, blockers and constraints

- **Latest user direction:** no separate Supabase test project or Telegram test bot exists. Continue the entire local implementation with an isolated local database, synthetic records and mocked external services. Do NOT wait for hosted credentials. Hosted interactive checks remain pending and are not claimed passed. After complete local implementation/testing, the owner will decide about hosted isolation or a controlled production rollout following adequate backup/recovery verification.

- Specification access blocker resolved: full finalized plan is now readable.
- No newly diagnosed application bug yet.
- Local machine has no Docker, Supabase CLI, psql or pg_dump on PATH and no configured database connection/admin token. PGlite is available for isolated PostgreSQL integration/restore tests. Full platform backup and a separate Telegram test bot are not yet available; record these as verification/deployment prerequisites rather than use production for destructive tests.
- Keep all services Free-only. Never buy credits, link billing, add a paid fallback or raise the Gemini cap.
- Do not redesign the dashboard, add dark mode, start Phase 3, or introduce receipts, voice, AI reports or reminders.
- Use synthetic records in isolated environments. Production testing that creates/changes records needs separate approval.

## Exact next steps to resume

1. Read this record, run `git status --short --branch` and inspect recent commits. Preserve unrelated work.
2. Follow the fully read `docs/PHASE_2_5_IMPLEMENTATION_PLAN_UPDATED.md`, especially acceptance matrix section 15. Record any material conflict with explicit user instructions.
3. Baseline and browser access already passed; do not repeat without a reason. Preserve the pre-existing untracked user guide.
4. Rerun parser/intent tests and lint/types for the latest Unicode change, then checkpoint this grammar increment. Read backend is already committed as `d36a7b6`.
5. Implement durable generic choice menus: extend bot-only stage actions to support opaque `flow` tokens with server-owned choices and stable replay source, and persist active flow state in `phase25_input`. Unknown contacts get saved/one-time/existing/cancel choices; stage candidates until final financial confirmation. Multiple debts require explicit one/multi allocation, never FIFO. Same-name groups vs contacts must be resolved explicitly.
6. Wire the Phase 2.5 Telegram handler behind the disabled flag, before legacy fallback; honor Phase 2 flag, only explicit /ai, authenticate both update kinds, and use RPC state rather than memory. Render daily/monthly personal totals, per-entry Edit/Undo controls, review/cancel, /last and management/read commands. Use bounded safe batch outbox responses if a callback needs both acknowledgment and a message; preserve old delivery behavior.
7. Expose scoped history/report/quota and CSV/JSON download endpoints; implement manifest/checksum, CSV formula safety, portable local encryption and isolated restore verification; wire existing search to notes. Finish docs and local browser/transport tests with mocks, leaving hosted interactive tests pending as authorized.
8. After each significant step, record files/test outcomes/current state/next action here and make verified commits. Stop before production migrations/deployment or financial test writes and present concrete approval steps.

## Interruption protocol

Before an intentional stop, record the exact last successful action, any running command/session, failed assertion, uncommitted changes, fixture state and the next command. On resumption, verify the repository against this document; trust tested committed work and avoid reimplementing completed features. Never treat an interrupted test or pending deployment as success. Service/usage limits are reasons to preserve a resumable checkpoint, not to purchase additional capacity.

## Resume checkpoint — durable choice and draft-note recovery

- Added migration 013 (local only): permanent redelivery identities, short-lived cached responses, opaque choices, active-flow compare-and-set, note replacement reviews and legacy replay protection. Hardened 011 cancellation/expiry tombstones and one-active-input enforcement.
- New tests cover wrong-owner access, immutable choices, cancelled/expired roots, hash mismatch, token-free recovery export, forced AI review, old Save closure after note edit and exactly-once replacement Save. Passed targeted checks and lint/typecheck.
- Files: migration 011/013, tests/phase25-flow.test.ts, intent grammar and parser Unicode tests. Production applied: none.
- Next: wire a flag-gated Telegram engine using these RPCs, mocked transport/AI and isolated PGlite; then exports/encrypted recovery, local E2E and release documentation. Hosted checks pending by explicit owner instruction; no hosted credentials needed for local work.

## Telegram wiring increment (local)

- Implemented `phase25-engine.ts`: owner authorization, permanent update replay cache, deterministic personal entry, durable Edit/Undo/notes, duplicate Save-anyway, staged saved/one-time contacts, exact alias resolution, explicit group choice, all split methods, explicit debt allocations/netting, management commands, reports, recent pagination and explicit AI quota display. Existing flag-disabled and legacy callbacks/commands remain available.
- Wired disabled Phase 2.5 flag in bot; added safe batch outbox so an expired callback acknowledgment does not suppress the saved result. Added redacted storage monitoring. Migration 013 note-input snapshot retains a safe readable preview.
- Tests: actual isolated RPCs plus mocked AI/transport passed 3/3 (flow and Telegram suites). Includes duplicate/replayed saves, field edit/cancel, undo audit, unknown-contact cancellation, multi-debt allocations, exact rounding, aliases/groups, custom category learning, note clear/replacement and cancelled AI protection. Initial test-adapter JSON-string handling and saved-action inference issues were fixed before this passing run. Lint/typecheck are running in session 75717; do not assume success until read.
- No hosted writes. Next: finish scoped authenticated downloads, CSV/JSON manifests, portable encryption and isolated restore, dashboard note search, then full regression and release docs.

Telegram increment final checks: targeted 3/3, lint and typecheck passed (session 75717 completed). Engine/outbox + bot wiring ready for checkpoint; encryption/export work is newly in progress and not yet verified.

## Export and isolated recovery increment

- Added owner-authenticated `/api/phase25/history`, `/report`, `/quota` and `/export`; strict bounded queries, private/no-store downloads, JSON manifest/counts/checksum, CSV scopes and spreadsheet formula escaping. Existing dashboard search now includes notes behind the disabled flag.
- Added portable AES-256-GCM backup helpers and local CLI with user-owned key, no-overwrite writes, permission restrictions and disposable PGlite-only restore. Category rewrite triggers are suspended only inside that isolated restore transaction to preserve archived historical labels; FK/CHECK constraints and financial reconciliation remain enforced. No production restore path exists in the tool.
- Isolated recovery/API tests passed 2/2, including exact table/history comparison, archived renamed categories, notes, receivables, RLS/anonymous denial, checksum corruption, wrong key, ciphertext tampering and refusal to overwrite nonempty targets. The initial minified constructor-name guard was replaced with `instanceof PGlite`; the rerun passed. CLI workflow still needs end-to-end execution. Lint/typecheck session 36670 is pending inspection.
- Production migration/deployment unchanged. Next: verify CLI workflow, extend failure/concurrency tests, local application smoke, then docs/security audit/final checks.

Export/recovery checkpoint: the actual CLI keygen → encrypt → isolated drill passed using synthetic data; key files were restricted and all temporary fixture files were removed. Targeted 2/2 plus lint/typecheck passed (session 36912). Full hosted PostgreSQL/platform backup remains a deployment prerequisite, not claimed by the logical drill. Newly added Telegram hardening (validation errors, no premature AI duplicate-cache result, fresh guarded reads and cap/interval tests) needs its targeted rerun.
