# Phase 2.5 implementation progress

Updated: November 29, 2026 (Asia/Kolkata). This is the interruption-recovery record. Update it after each significant step, test result, commit, migration change or blocker; do not wait for a whole stage to finish.

## Current state

- Production Phase 1/2 source baseline: `df60713e13bb8ff841fb3bd2f13e36cc395cc4b5` on `main` at task start.
- Stage 1 baseline/read-only checks passed. Parser and migration 010 are committed and verified. Disabled-by-default website/category/note compatibility and explicit-AI note/category handling passed targeted tests, lint, types and build and are ready for a checkpoint. Telegram routing, note search and Stages 3–8 remain pending.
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
- Preserve existing `docs/USER_GUIDE.md` until its authorized Phase 2.5 documentation update is ready.

## Git commits

- Existing baseline: `df60713` — Record verified Phase 2 production release.
- `da4fa02` — initial Phase 2.5 approved scope and resumable progress checkpoint; branch `codex/phase-2-5`.
- `b384d8b` — tested pure deterministic categories/notes/parser increment.
- `f1c5ac4` — tested owner-scoped category and audited-note migration 010.
- Commit verified increments, including this record, after each meaningful change. Never force-push or commit secrets, financial exports, local environment files or backup keys.

## Database migrations

- Existing 001–009 belong to Phase 1/2. The release record says they are installed in production through SQL Editor; CLI migration history may not list them. Do not reapply blindly.
- Phase 2.5 migrations created: `202611290010_categories_notes.sql`.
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

## Known bugs, blockers and constraints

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
4. Compatibility checks/build passed; checkpoint current changes if not already committed (inspect Git log). Migration 010 is already committed as `f1c5ac4`.
5. Implement migration 011 for owner-scoped durable callback drafts, conversation input state, one-time confirmation/cancel/replay, authoritative control snapshots and five-minute duplicate review (including batch duplicates). Lock by owner before state rows; reuse `phase25_mutate` for every financial commit. Validate complete batches before saves and revalidate contact/group/obligation snapshots before confirmation. Only service-role bot RPCs may issue/consume opaque tokens. Keep tokens out of recovery exports.
6. Implement management adapters and deterministic Phase 2.5 split/loan grammars and real Telegram handler behind the flag. Unknown contacts must be staged or separately confirmed/disclosed, never silently created. Preserve Phase 2 flag behavior.
7. Add unified bounded history/reporting, quota reset/remaining, CSV/JSON exports and encrypted isolated recovery drill; then wire note search and finish docs/browser tests. All remaining stages still require implementation; do not stop after parser/schema.
8. After each significant step, record files/test outcomes/current state/next action here and make verified commits. Stop before production migrations/deployment or financial test writes and present concrete approval steps.

## Interruption protocol

Before an intentional stop, record the exact last successful action, any running command/session, failed assertion, uncommitted changes, fixture state and the next command. On resumption, verify the repository against this document; trust tested committed work and avoid reimplementing completed features. Never treat an interrupted test or pending deployment as success. Service/usage limits are reasons to preserve a resumable checkpoint, not to purchase additional capacity.
