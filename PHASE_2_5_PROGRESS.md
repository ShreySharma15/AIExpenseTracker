# Phase 2.5 implementation progress

Updated November 29, 2026 (Asia/Kolkata). This is the interruption-recovery record. Update after every significant change, test, commit, migration or blocker. Prior incremental evidence remains in Git history.

## Current implementation state

- Entire approved Phase 2.5 scope is implemented locally. Final post-hardening regression32/32, lint, typecheck, production build and code/history/client-bundle audit passed. Production deployment approval checkpoint reached. Final documentation commit/audit is being recorded; production remains untouched.
- Branch: `codex/phase-2-5`. Baseline production/main: `df60713e13bb8ff841fb3bd2f13e36cc395cc4b5`. Latest committed source checkpoint: `5fc23b9`; final release documentation/progress commit is next.
- Read the complete user brief and all 17 sections of `docs/PHASE_2_5_IMPLEMENTATION_PLAN_UPDATED.md`. This specification remains the scope; explicit user boundaries take precedence.
- Latest owner direction: complete local work with isolated local PostgreSQL, synthetic records and mocked external services. There is no separate hosted Supabase test project or Telegram bot; do not wait for those credentials. Hosted interactive checks stay pending.
- No Phase 2.5 production database, environment, webhook, deployment or financial record changes. No live Gemini requests, paid service, model change, counter reset or Phase 3 work. No branch push/merge because it may trigger deployment.
- Existing untracked `docs/USER_GUIDE.md` was preserved, then extended under the authorized Phase 2.5 documentation scope. It is ready to include in the final docs commit; its baseline sections distinguish current production from the undeployed release.

## Requirement tracking

| Stage | Status | Evidence / outstanding gate |
| --- | --- | --- |
| Inspection/preparation | Complete locally | Baseline 12 tests/lint/types/build; read-only production 001–009 markers, deployed df60713, owner browser access and existing 15-second quota interval checked earlier. Dedicated branch and progress file created before implementation. No need to repeat baseline production tests. |
| Parser/categories/notes | Implemented, verified | All approved personal examples, quoted notes, Unicode500, atomic batch errors, legacy syntax, active custom categories/aliases, exact-description learning and historical snapshots. Pure parser, database and built-app tests. |
| Telegram confirmations/edit/undo/duplicates | Implemented, verified locally | Durable opaque owner-bound controls, all fields, preview/confirm, cancel/expiry/stale guard, note removal, batch per-entry actions, recent/search pagination, distinct-message warning/Save anyway, permanent hard replay identities. Mock transport + real isolated RPCs. Hosted button taps pending. |
| Contacts/shared expenses | Implemented, verified locally | Saved/one-time candidates inserted only on final Save; aliases/suggestions never auto-merge; explicit group/contact choice; create/update/rename/archive; all split methods and named payer, exact conservation and resulting obligations. |
| Loans/settlements | Implemented, verified locally | Simplified/legacy routing, explicit one/multi-debt allocations, overpayment/date/stale rejection, same-person explicit opposite netting, note-only auditing and dependent reversal rules. Existing canonical financial RPCs reused. |
| Reports/Gemini | Implemented, verified locally | IST day/week/month/prior/category averages, unified history/search, gross cash/debts, quota/reset; cap exactly10, existing15 seconds and LA day preserved; accepted failure/cancel consumes slot, deterministic/manual unaffected. No implicit AI/provider retry. |
| Export/encryption/logical recovery | Implemented, verified locally | Owner-only private CSV/JSON, IDs/status/notes/relationships, formula escaping, version/count/checksum; AES-256-GCM user key; actual CLI keygen/encrypt/drill, isolated exact-table restore, RLS/FK/CHECK/reconciliation/wrong-key/tamper/no-overwrite. Full hosted/platform backup is separately pending. |
| Compatibility/security/release docs | Implemented; final checks running | Minimal dashboard category/note/search compatibility, no redesign. Actual local HTTP + Chromium smoke passed. Final audit/commit pending; hosted Auth/mobile/Telegram/concurrency/recovery smoke explicitly deferred. |
| Production release | NOT AUTHORIZED / PENDING | Adequate fresh backup and recovery coverage agreement, owner deployment approval, then hosted acceptance. Never mark production complete from local simulations. |

Defaults adopted from the approved plan: 500 Unicode-codepoint notes; quoted separators with escaped quote/backslash; Monday week; conservative exact-description category learning; five-minute personal duplicate window; 30-minute review expiry; no hard financial deletion. All money is integer paise; personal spending excludes loans/repayments and uses only Me's share of shared expenses.

## Files changed / responsibilities

- `src/domain/categories.ts`, `notes.ts`, `expense-parser.ts`, `phase25-intents.ts`, `reporting.ts`: deterministic rules, separate metadata, financial routing, calendar/quota presentation.
- `src/domain/expense.ts`, `src/server/ai/gemini.ts`: backward-compatible expanded validation and locally preserved explicit notes/custom labels; pinned approved Gemini model.
- `supabase/migrations/202611290010_categories_notes.sql`: catalog/learning, nullable notes/category IDs, note revisions and canonical mutation adapter. Existing financial algorithm bodies preserved with restricted owner helpers; legacy personal writes share the owner lock.
- `supabase/migrations/202611290011_telegram_interactions.sql`: private state/control/draft/input tables, guards, atomic confirm, staged management/contact writes, duplicate review, permanent closed-source tombstones and retention cleanup.
- `supabase/migrations/202611290012_reports_exports.sql`: scoped history/search/report/directory/debt/balance/quota reads and consistent base logical snapshot.
- `supabase/migrations/202611290013_flow_recovery.sql`: cached update identities, immutable opaque choices, active-flow CAS, draft-note replacement/old-Save closure, legacy replay recovery, token-free schema13 export and scheduler cleanup.
- `src/server/telegram/phase25-engine.ts`, `outbox.ts`, `bot.ts`, `recovery.ts`, `src/server/monitoring.ts`: flag-gated router, durable workflows, bounded messages, safe callback+message delivery, redacted errors and existing scheduler cleanup. Legacy draft handlers remain; /edit and /undo retain direct semantics with extended note/category support.
- `src/server/phase25.ts`, `src/components/note-field.tsx`, existing dashboard/People pages/actions/split form and CSS: minimal category/note/search/audit compatibility. Note-only dashboard edit cannot teach a category. Description labels distinguish new notes without a redesign.
- `src/domain/recovery.ts`, `src/server/exports/{api,encryption,restore}.ts`, `src/app/api/phase25/[resource]/route.ts`: private download/query contracts, checksums/CSV safety, portable encryption and local-only logical restore.
- `scripts/backup.mjs`, `scripts/local-smoke.mjs`, `scripts/audit-release.mjs`, `package.json`: CLI backup/drill, synthetic loopback app harness, tracked/history secret/email/ignore audit, backup command.
- `tests/phase25-*.test.ts`, `tests/helpers/isolated-db.ts`: parser, migration upgrade, notes/catalog, flow/state, Telegram/transport, reporting/quota, authenticated download/encryption/restore and regression fixtures. New tests never load hosted environment files.
- `docs/USER_GUIDE.md`, `docs/SETUP.md`, `docs/CHECKLIST.md`, `docs/PHASE_2_5_RELEASE.md`, `docs/PHASE_2_5_BACKUP.md`, `supabase/ops/verify-phase25.sql`, `.env.example` and this record: supported syntax, evidence, blocked hosted gates, migration order, backup exclusions, exact approval/resumption procedure. New flag defaults false; private environment files unchanged.

## Git checkpoints

| Commit | Verified increment |
| --- | --- |
| df60713 | Production Phase 2 baseline |
| da4fa02 | Approved specification and progress before implementation |
| b384d8b | Deterministic categories/notes/parser |
| f1c5ac4 | Owner category/audited-note migration010 |
| fbd7788 | Gated website compatibility and minimized explicit AI data |
| 54a3c7f | Durable Telegram review/edit/duplicate backend |
| d36a7b6 | Scoped reports/quota/snapshots and calendar helpers |
| ab04ee6 | Financial intent grammar and durable flow recovery |
| 2e87bc2 | Actual Telegram router/workflows/outbox and isolated E2E |
| 462e710 | Private exports, portable encrypted CLI and isolated restore |
| 5fc23b9 | Final guarded loan/AI/correction/cleanup hardening, marker checks, isolated app harness and public source/history/client audit |

Repository-local author/committer uses the approved GitHub noreply email. Never force-push. Subsequent verified hardening/docs commits must be recorded here after creation.

## Migrations

- Production 001–009 previously verified; SQL Editor history is not necessarily reflected in CLI migration history. Do not reapply blindly.
- Created 010–013; applied only to disposable PGlite fixtures. Fresh database suite applies all001–013. Upgrade fixture now starts with001–009 personal/shared/loan data and an accepted AI quota record, applies010–013, and compares original financial fields/counter preservation.
- Production Phase 2.5 applied: **NONE**. Production flag/webhook/deployment unchanged. Separate explicit approval required.
- Rollback is a flag pause/forward fix, never dropping ledger data. New-category editing may be unavailable through legacy forms while paused. Read release runbook before any rollout.

## Test ledger

| Check | Evidence |
| --- | --- |
| Initial baseline | 12/12 tests, lint/typecheck/build passed; production dependency audit0 vulnerabilities |
| Parser/category/note increment | 4 targeted passed after fixing escaped-backslash validation and TypeScript narrowing |
| Catalog/migration increment | Targeted5 passed; full18/18 passed; lint/types passed; dollar-quote generation and fixture category assumption corrected before passing |
| AI/website compatibility increment | Mock AI/security6/6, lint/types/build passed; conditional Supabase projection typing fixed |
| Durable interaction increment | Targeted4/4 and3/3 passed; stale/group/cancel/replay/duplicate/contact rollback/expiry/RLS tests |
| Read-backend increment | Reporting/calendar/quota4/4 passed; helper path/JWT reset mistakes fixed |
| Intent/flow resumption | Targeted8/8 then forced review/draft-note CAS/replay test passed; lint/types passed |
| Telegram wiring | Actual engine → isolated PostgreSQL RPCs + mocked provider/transport passed; later expanded to each edit field, alias/group, learning, explicit allocation/netting, quota10/interval/manual fallback and concurrent redelivery |
| Recovery/CLI | 2/2 passed, including actual keygen/encrypt/drill; exact table/history restore, archived labels, reconciled balances/RLS, corrupt key/file/manifest and nonempty-target rejection. Fixture constructor-name guard replaced with runtime instanceof before passing |
| Full regression | 32/32 passed (session37726); post-hardening session81627 passed32/32; final loan-preview guard rerun session44033 passed32/32 |
| Final lint/typecheck/build | Earlier production build passed; session96220 passed lint/types/build; final sequence session19093 passed lint/typecheck/build. Fixture-only unused-variable warnings were removed |
| Dependency audit | npm audit --omit=dev --audit-level=low: zero vulnerabilities |
| Built HTTP smoke | Passed anonymous redirect/API401, owner dashboard/notes/categories, note search, People/notes/reconciliation, private export and actual server-action save using only synthetic loopback configuration |
| Actual local Chromium | Passed personal create, note-only version2/history/unchanged spending, note search, shared note-only edit/reconciliation, logout and dashboard denial afterward. Temporary tab closed and fixture stopped |
| Secret/email audit | Initial tracked+reachable-history audit passed100 files/183 blobs+commits. Rerun after staging newly added docs/scripts and after final commits; no output ever includes matched secret values |
| Hosted interactive/multi-connection tests | Pending by explicit owner direction; local serialized PGlite and mocked Auth/transport are not proof of hosted button/Auth/mobile/concurrency behavior |

No unresolved application test failure currently known. Earlier fixture/parser/SQL-generation failures are recorded above with successful reruns. A running or interrupted check is never success.

## Backup and provider constraints

- Existing ignored pre-Phase-2 encrypted Phase1 ledger snapshot is preserved. It excludes newer Phase2 data/Auth/Vault/queue and is not adequate current recovery coverage.
- Local logical schema13 recovery covers19 application tables with notes/history; excludes Auth credentials/sessions, Vault/platform/storage, ephemeral drafts/leases/callback tokens. Restores only to an empty disposable local PGlite database. Full hosted PostgreSQL/platform restore remains unverified.
- No Docker, Supabase CLI, pg_dump/psql or approved database connection/admin token was available on PATH/in configuration. The backup runbook gives direct/session connection, secret-file, pg_dump/encrypt/isolated restore steps and platform dependencies. Do not approve production migration until adequate recovery coverage is agreed.
- Public official Gemini model/pricing docs read November29 confirm Free-tier text input/output and structured-output support. Actual project quota/billing status was not freshly inspected; owner previously confirmed unbilled Free quota. No live generation used. Preserve model gemini-3.5-flash-lite and cap10. Existing reserve_ai_request in002 enforces atomic reservation,15seconds, LA day; reset is displayed in IST with DST-aware instants. Failure/cancel consumes accepted slot; no provider retry/model fallback.

## Exact next steps to resume

1. Inspect this record, `git status --short --branch` and latest commits; do not redo committed implemented stages.
2. Final test session44033 and lint/type/build session19093 completed successfully. Do not repeat them unless code changes or a new concern justifies it.
3. Documentation and source are finalized. Verify the latest docs commit and clean tree, then run `node scripts/audit-release.mjs` if resuming. No further implementation/testing is pending unless a new finding appears; do not rerun working features unnecessarily.
4. Hardening source commit is `5fc23b9`; the subsequent commit titled "Document verified Phase 2.5 deployment approval checkpoint" contains the final guide/runbooks/checklist. Use `git log -1 --format=%H` for its exact self-identifying hash. Do not push/merge or enable deployment automatically.
5. Stop at the concrete production approval checkpoint: local implementation complete; request an owner decision about separate Free hosted testing vs controlled approved rollout after current backup/recovery agreement. Hosted prerequisites/checks are listed precisely in the release and backup runbooks. No Phase3.

## Interruption recovery

Record last successful step, current sessions/failures/uncommitted work and exact next commands before stopping. All databases used here are disposable; no hosted fixture cleanup is required. Another session should trust verified commits/evidence, review partial work, and continue pending steps without rebuilding working features. Never purchase capacity to work around usage/context limits.

## Final hardening and documentation increment

- Fixed dashboard learning to require a deliberate category-ID change; note-only corrections cannot teach mappings. Preserved legacy /edit and /undo with custom categories and omission-preserves-note behavior. Added explicit empty-/ai help without a provider request, quota text on AI cancellation, full recovered AI item previews, safe provider quota/unavailable wording and no premature cache overwrite by an in-flight duplicate request.
- Revalidated displayed loan before/after gross balances at Save under the existing owner accounting lock; a competing loan now makes that preview stale. Extended tests cover both Telegram callback authorization and every edit field, concurrent identical updates, cap10/15-second/manual fallback, legacy correction and competing loan previews.
- Cleanup is wired into the existing recovery worker; stale callback/input bodies are bounded while permanent replay/audit data remain. Group add cannot silently overwrite an existing group; name/alias changes require explicit pipe values.
- The final hardened local smoke harness was rebuilt with synthetic settings and passed all HTTP checks (session54511). It blanks every private env-file key in the child, enforces its own build-ID marker for skip-build, uses loopback-only services and does not modify private configuration. Actual browser evidence remains the earlier passed synthetic local run; no hosted UI claim.
- Release/user/setup/checklist/backup documents and safe marker SQL are complete. Marker/privilege SQL passed the upgraded fixture. Latest full regression32/32 and lint/types/build passed; final commits and docs audit are next. Production approval remains pending.

Final verification collected: session44033 passed32/32, session19093 passed lint/typecheck/production build; hardened local HTTP smoke session54511 passed; dependency audit0 vulnerabilities. Audit now includes13 generated public client bundles and found no configured sensitive values, credential formats or personal emails. No known application bug remains. Hosted/full-platform restore prerequisites remain explicit, not silently completed.

## Production deployment approval checkpoint reached

- Complete local implementation and all local acceptance stages are verified. Final source commit `5fc23b9`; final docs commit is identified by its title above and `git log`. No active tool/test/server/browser session remains necessary.
- Final results:32 tests passed,0 failed; lint/typecheck/production build passed; production dependency audit0 vulnerabilities; actual local HTTP and Chromium tests passed; actual encrypted CLI/isolated restore passed. Fresh+001–009 upgrade and marker/privilege checks passed. Secret/email/ignore audit passed for source/history and13 client bundles; rerun after final documentation commit as the final read-only check.
- Remaining gates are intentionally hosted/approval work: fresh adequate production backup/full recovery coverage agreement, choice of isolated Free hosted testing vs controlled rollout, explicit migration/deployment authorization, then hosted Auth/mobile/Telegram/concurrency/recovery checks. See exact steps in `docs/PHASE_2_5_RELEASE.md` and `docs/PHASE_2_5_BACKUP.md`.
- No Phase2.5 production migrations applied, no environment/webhook/deployment changes, no production test writes or live Gemini calls. No push/merge and no Phase3. Next session starts from this checkpoint, not from implementation stages already committed.
