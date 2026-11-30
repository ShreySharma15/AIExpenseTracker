# Phase 2.5 implementation progress

Updated November 30, 2026 (Asia/Kolkata). This is the interruption-recovery record. Update after every significant change, test, commit, migration or blocker. Prior incremental evidence remains in Git history. **The November30 audit remediation state below supersedes older completion/checkpoint claims.**

## Current implementation state

- November30 owner FINAL PRODUCTION AUTHORIZATION supersedes earlier no-deployment boundaries: accepts application/platform recovery exclusions and confirms old archive/key retained separately off-device; selects controlled rollout; authorizes corrected010–013, coordinated push/merge/deploy/flag and narrow Phase25Test hosted acceptance/cleanup **only after mandatory preflight passes**. No Phase3. Current release stage: PREFLIGHT; no production mutation/deployment has occurred in this release attempt.
- Reviewed HEAD1bef296 matches final independent READY WITH CONDITIONS audit. Only untracked final-audit input existed at entry; no application/migration/test changes since reviewed commits. Existing expensive37/native16/build checks are reused unless new concerns arise. Current-session network sandbox denies DNS; read-only DB preflight succeeded using authorized network escalation. Owner provided Vercel email verification code; verified session acquired, Phase2 flag true. Existing AI/model/key/cap settings are write-only secrets in Vercel, so key/project binding and values cannot be assumed from the variable names.
- Fresh source preflight2026-11-30T13:56:26Z: source17, intended owner present, RLS enabled, baseline009 present,010–013 absent. Original capture has changed personal/revision/postings/quota/draft/queue records, so old backup is not the current recovery point. Fresh encrypted native capture/isolated restore running under run20261130T135659Z (session78514), using a private copy of audited tooling with key root read from retained capture metadata (avoids relocated LOCALAPPDATA). No original tooling/application changes.
- Phase2.5 implemented locally; audit defects A02–A07/A10 corrected in9c2f671. Native recovery/races verified by ae20877. Final37/37, lint/types/build passed. **Current production release IS authorized subject to gates; hosted Phase2.5 acceptance remains pending.** Historical no-deployment statements below describe prior checkpoints only.
- Branch: `codex/phase-2-5`. Baseline production/main: `df60713e13bb8ff841fb3bd2f13e36cc395cc4b5`. Current remediation source commits9c2f671 and ae20877; documentation commit is next. No push/merge.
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
| Export/encryption/logical recovery | Verified application recovery | Fresh native production public archive encrypted/decrypted with separately stored key copy; restored16 tables/8 views and checked original fingerprints/catalog/grants/RLS. Local010–013 preserves originals/quota; native16 checks pass. Auth/platform recovery and off-device key copy/coverage acceptance remain manual. |
| Compatibility/security/release docs | Audit corrections verified; final docs/checks running | Minimal dashboard changes; A07 actual Chromium required archived-category choice and successful preserving replacement passed. Current full tests37, lint/types/build and security audit evidence recorded below. Hosted Auth/mobile/Telegram/recovery checks deferred. |
| Production release | NOT AUTHORIZED / PENDING | Owner acceptance of recovery exclusions/key retention and a hosted test/controlled rollout decision, then separate deployment approval and hosted acceptance. Never mark production complete from local checks. |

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

CURRENT RELEASE OVERRIDE: production010–013 committed successfully2026-11-30T14:04:36Z, original financial/operational/quota fingerprints preserved after EACH file, owner reconciliation/security/markers passed, PostgREST reload notified. Do not rerun them. Fresh backup run20261130T135659Z captured13:57:16Z/restored/verified and owner confirmed new archive/key retained separately off-device. AI Studio observed Free tier; owner privately confirmed actual deployed key/project/model/free-only/cap10 because Vercel secrets are write-only. Current baseline functions/policies exactly match encrypted old/fresh snapshots; raw psql multiline comparison was unsuitable and superseded by exact JSON definition comparison. Cron active one-minute, correct Vault URL/local secret equality, recent scheduler HTTP200 and unchanged bot/private owner/webhook/zero backlog/signup disabled verified. Vercel productiondf60713 Ready/main; origin/main fetched and confirmed ancestor of HEAD. Next: locally commit pre-deployment docs/audit, set Production-only Phase2.5 flag and coordinate non-forced main push, verify actual deployment, then narrowly scoped Phase25Test hosted acceptance and cleanup. Private state private/phase25-production-release-state.json is authoritative for committed migration files. Earlier resume instructions are historical.

1. Inspect this record, `PHASE_2_5_AUDIT_REMEDIATION.md`, `git status --short --branch` and latest commits. Continue existing remediation; do not repeat completed features or production credential diagnosis.
2. Source credential worked on the one authorized retry; encrypted source capture and isolated native restore PASSED. Never reset the password or repeat failed authentication automatically. No new production connection is needed for existing evidence.
3. Final suite session42032 PASSED37/37; production build session75417 PASSED; lint/types session50338 PASSED. Native16-check restored-catalog evidence private/native-drills/mx2bj5dm/evidence.json is complete. No active test/browser/server session remains. Do not repeat checks without a new reason.
4. Source commits9c2f671 and ae20877 are verified. Final docs commit is identified by title "Record Phase 2.5 audit remediation and verified recovery checkpoint" in `git log`; confirm clean tree and final `node scripts/audit-release.mjs`. No push/merge/deployment. Never stage ignored private/backups files.
5. Stop for owner acceptance of Auth/platform exclusions, secure off-device archive/key retention, and choice of separate Free hosted tests or controlled production rollout. Production010–013, flags/settings/webhook/deployment/financial writes require separate approval. No Phase3.

## Interruption recovery

Record last successful step, current sessions/failures/uncommitted work and exact next commands before stopping. All databases used here are disposable; no hosted fixture cleanup is required. Another session should trust verified commits/evidence, review partial work, and continue pending steps without rebuilding working features. Never purchase capacity to work around usage/context limits.

## Final hardening and documentation increment

- Fixed dashboard learning to require a deliberate category-ID change; note-only corrections cannot teach mappings. Preserved legacy /edit and /undo with custom categories and omission-preserves-note behavior. Added explicit empty-/ai help without a provider request, quota text on AI cancellation, full recovered AI item previews, safe provider quota/unavailable wording and no premature cache overwrite by an in-flight duplicate request.
- Revalidated displayed loan before/after gross balances at Save under the existing owner accounting lock; a competing loan now makes that preview stale. Extended tests cover both Telegram callback authorization and every edit field, concurrent identical updates, cap10/15-second/manual fallback, legacy correction and competing loan previews.
- Cleanup is wired into the existing recovery worker; stale callback/input bodies are bounded while permanent replay/audit data remain. Group add cannot silently overwrite an existing group; name/alias changes require explicit pipe values.
- The final hardened local smoke harness was rebuilt with synthetic settings and passed all HTTP checks (session54511). It blanks every private env-file key in the child, enforces its own build-ID marker for skip-build, uses loopback-only services and does not modify private configuration. Actual browser evidence remains the earlier passed synthetic local run; no hosted UI claim.
- Release/user/setup/checklist/backup documents and safe marker SQL are complete. Marker/privilege SQL passed the upgraded fixture. Latest full regression32/32 and lint/types/build passed; final commits and docs audit are next. Production approval remains pending.

Final verification collected: session44033 passed32/32, session19093 passed lint/typecheck/production build; hardened local HTTP smoke session54511 passed; dependency audit0 vulnerabilities. Audit now includes13 generated public client bundles and found no configured sensitive values, credential formats or personal emails. No known application bug remains. Hosted/full-platform restore prerequisites remain explicit, not silently completed.

## Historical November29 checkpoint — superseded by November30 audit remediation

- Complete local implementation and all local acceptance stages are verified. Final source commit `5fc23b9`; final docs commit is identified by its title above and `git log`. No active tool/test/server/browser session remains necessary.
- Final results:32 tests passed,0 failed; lint/typecheck/production build passed; production dependency audit0 vulnerabilities; actual local HTTP and Chromium tests passed; actual encrypted CLI/isolated restore passed. Fresh+001–009 upgrade and marker/privilege checks passed. Secret/email/ignore audit passed for source/history and13 client bundles; rerun after final documentation commit as the final read-only check.
- Remaining gates are intentionally hosted/approval work: fresh adequate production backup/full recovery coverage agreement, choice of isolated Free hosted testing vs controlled rollout, explicit migration/deployment authorization, then hosted Auth/mobile/Telegram/concurrency/recovery checks. See exact steps in `docs/PHASE_2_5_RELEASE.md` and `docs/PHASE_2_5_BACKUP.md`.
- No Phase2.5 production migrations applied, no environment/webhook/deployment changes, no production test writes or live Gemini calls. No push/merge and no Phase3. Next session starts from this checkpoint, not from implementation stages already committed.

## November 30 audit remediation — IN PROGRESS / NOT READY

- Owner authorized focused remediation A02–A07/A10, reproducible build/smoke/bundle/dependency checks A09, official free native PostgreSQL installation and read-only encrypted production backup plus isolated restore/concurrency A01/A08. No production migrations, deployment/settings/webhook/financial changes, push or merge authorized.
- Independent audit `PHASE_2_5_AUDIT.md` is untracked input, preserved unchanged. Its NOT READY finding supersedes the prior local-completion recommendation. Baseline for remediation:9445ab2; branch codex/phase-2-5, no preexisting code changes.
- Read user brief and audit; all ten findings will receive explicit status/evidence in PHASE_2_5_AUDIT_REMEDIATION.md. Native DB credentials may require private owner entry; continue independent code/tool work if blocked. Do not request secrets in chat or reset the production password.
- Initial inventory: PostgreSQL tools absent from PATH and standard PostgreSQL directories; broader off-PATH search and actual hosted version metadata pending. No production connections made.
- Next: focused engine/export/flag/category fixes with execution-path regressions; inspect authenticated Supabase metadata read-only, locate/install official matching native tools, prepare restricted credential files and isolated server; collect actual backup/restore/race evidence where access permits.

November30 remediation increment: A02/A04/A05/A06 focused code and execution-path tests added. A02, A05, A06 and existing engine regression passed; A04 found unsupported-currency errors were still staging a read-only split-help menu (no financial write). Changed invalid-currency result to bypass staging; targeted rerun pending. A03 preserves revision notes/status/timestamps; A07 stable-ID replacement form/action is implemented, rendered submission tests pending. A10 strict release artifact requirement implemented, regression test pending.
Native metadata read-only: server17.11, migration009 present, Phase2.5 absent, public table RLS true, extensions pg_cron/pg_net/pg_stat_statements/pgcrypto/plpgsql/supabase_vault/uuid-ossp. Older off-PATH bundled tools13.4 are incompatible. Official EDB17.12 Windows zip SHA256 verified and extracted under ignored private/postgresql17; no system service/PATH or production setting changed. Restricted private directory before templates/downloads. Source password entry requested privately in private/pgpass.conf; no password read/displayed/reset.

November30 source credential test: owner configured pgpass privately but warned password was uncertain. Made exactly ONE `psql -X -w` source connection test using dashboard-provided CA, sslmode=verify-full and default_transaction_read_only=on. TLS connected; server rejected password authentication (exit2). No retry/reset or backup attempted afterward. Owner notified; production A01 and restored-production A08 are BLOCKED pending correct private password and explicit one-retry authorization.
Official PostgreSQL17.12 native server is running only at127.0.0.1:55432 with SCRAM and a random private local credential; identity checks passed. A first unused initdb cluster was never started and contains no financial data; only secure-data is active. Isolated local password uses a separate pgpass file to avoid concurrent owner edits of the source file. No OS service or broad PATH changes. AI Studio ExpenseTracker project visibly reports Free tier / Set up billing; no billing control or key was revealed/changed.

November30 password-reset dependency review (read-only, no reset): application uses Supabase HTTPS/Auth/Data API with publishable/server API keys, not a Postgres password. No direct database URL/password variables in local configuration or current Vercel variable-name inventory. Production Cron metadata: recovery uses net.http_post plus existing Vault URL/CRON_SECRET=true; direct password/dblink URI references=false; database-password-named Vault entry=false; foreign mapping password=false; other postgres clients at inspection=0. Official Supabase role docs state managed services update automatically; external hardcoded database clients must be updated. Offline/unknown external services cannot be exhaustively ruled out. Owner may manually reset the postgres database password without changing app API keys/login/Telegram/CRON settings; local source pgpass must be updated afterward and connection retest separately authorized. No reset, setting change, retry or credential reveal performed.

November30 verified native synthetic evidence: scripts/native-verify.mjs passed13 checks on PostgreSQL17.12 using independent psql processes and observed real lock waits. Native public archive was encrypted/decrypted, restored into a separate local database, exact original fingerprints and 010–013 financial/quota preservation passed. Races passed: final quota slot, same confirmation, distinct identical messages, competing repayments, source void/payment, note/void, stale balances, canonical group change/confirm, old/new personal writer and legacy edit/note confirmation; non-superuser denial/reconciliation passed. Earlier fixture errors (empty PGSERVICE, direct group-table update lacking grants, JSON text p_value) were corrected before passing. This uses synthetic records/Auth stubs, NOT production backup/managed catalog/Auth recovery. Private evidence private/native-drills/mx2b24lz/evidence.json; production A01/restored-data A08 still blocked.
A07 built HTTP rendered replacement tests passed rename/stable-ID, archived placeholder/rejection, deliberate active choice, preserved notes and exact allocations. Default production Turbopack build and isolated fixture build both passed; prior audit worker failure not reproduced in this execution environment. npm audit reports0 production vulnerabilities. Installing binary assets under private exposed ESLint scanning generated tools and exhausting heap; added only private/backups/uploads exclusions, leaving all source/tests/scripts checked. Final full suite/lint/types running session1063.

November30 authorized single credential retry succeeded (exit0), PostgreSQL major17, read_only=on, with source sslmode=verify-full. pg_stat_ssl describes the pooler's backend leg and is not proof of client TLS; libpq verified-TLS configuration is mandatory. No password reset performed by the agent. Production backup/isolated restore is now proceeding under the original explicit authorization; no production writes/migrations/settings changes.
Focused A02/A04/A05/A06 engine tests passed4/4, including extended 12-item long-note duplicate evidence. Full suite37/37, lint/typecheck/build passed before the additional passing long-note assertion. A10 artifact regression passed. First local remediation commit will contain focused source fixes and executable regressions; no push.

November30 A01 capture now PASSED: one authorized credential retry succeeded, then original authorized read-only snapshot capture/export completed with pg_dump17.12 against source17.11. Encrypted public-schema archive plus encrypted catalog/fingerprint manifest under ignored backups/private; separate ACL-restricted key/copy outside repository under LOCALAPPDATA. Decryption/checksum verified and capture plaintext deleted. Auth credentials/sessions, Vault/Storage/Cron/net/platform remain excluded. Isolated production-data restore running; no production writes. Never confuse pg_stat_ssl on pooler backend with client verification (client enforces verify-full).
A07 actual local Chromium PASSED archived required-selection validation, explicit Food choice, successful replacement/reconciliation, preserved note and 50/50-paise allocation. Browser tab closed. Focused remediation commit9c2f671; no push.

November30 A01/A08 isolated production-data verification PASSED. Source capture time2026-11-29T20:50:57Z (November30 IST); archive contains16 public tables/8 views. Restored only to loopback127.0.0.1:55432 with SCRAM and same owner UUID stubs. Exact original public table/view fingerprints, policies, constraints/indexes/triggers/function definitions/security/config/grants/default ACLs verified. Explicit local role-owner/grantor remapping and ACL order/owner-default equivalence; pg_dump17.12 adds only a cosmetic text alias in phase2_postings compared with source17.11. Initial timestamp fingerprint mismatch was a local timezone fixture issue, corrected by UTC normalization; no source recapture or financial correction required. Catalog equivalences were inspected before migrations.
Applied010–013 to isolated target ONLY; original source columns/views/quota rows unchanged, owner reconciliation and actual non-superuser owner/cross-owner/anon/private-state denial passed. Encrypted manifest/catalogs retain private evidence; all known native dump plaintext copies removed after successful restore. Exclusions remain Auth credentials/sessions, Vault/Storage/Cron/net/platform; full managed project recovery is not claimed. Separate secure off-device key copy/owner acceptance of exclusions remain manual release decisions.
Native independent-connection suite extended and PASSED16 checks on the restored production public catalog with NEW synthetic owners only. Adds real row-wait contact rename/confirmation and canonical legacy/new repayment overlap, plus per-recorded-month new report vs canonical spending/paid/received and owner history/export RPC smoke. Original restored owners' financial/quota rows unchanged afterward. Evidence private/native-drills/mx2bj5dm/evidence.json; restored evidence private/production-recovery/20261130T000001Z/restore-evidence.json. Earlier wholly synthetic13-check evidence remains separate.
Automatic approval review blocked optional recursive removal of the unused never-started initial local cluster. It remains under ignored private/native-pg17/data with no financial records, never listening; secure-data is the only active server. No bypass or retry of deletion. New native scripts lint/typecheck verification running; application source commit9c2f671 already locally committed and audited; no push/merge/deploy.

## November30 final remediation checkpoint

- Commits9c2f671 (application/regressions) and ae20877 (native backup/restore/race tooling) verified. Final docs include original independent audit unchanged, A01–A10 remediation matrix, updated checklist/setup/release/backup/user guide and this recovery record.
- Final37/37 tests, lint/typecheck and default production build passed; npm production audit0 vulnerabilities. Actual final build has13 public client bundles; full staged/committed source/history/artifact audit must pass before reporting completion.
- Fresh encrypted production **application** archive and isolated native010–013 upgrade passed, with original table/view fingerprints/catalog/security/quota unchanged. Independent native16-check suite passed on that catalog, including monthly canonical report/RPC smoke and real lock waits. Hosted Auth/platform recovery and interactive acceptance remain unverified.
- Synthetic local HTTP fixture stopped (session80011 intentionally interrupted after passed checks); Chromium temporary tab closed. Local native secure-data server cleanly STOPPED with pg_ctl (exit0). Restricted on-disk restored database retains private records; no local worker/provider/Telegram/Cron is attached. Unused never-started initial cluster retained after policy-blocked optional removal; no financial records there.
- Resume local native server only when needed: `.\private\postgresql17\pgsql\bin\pg_ctl.exe -D private/native-pg17/secure-data -l private/native-pg17/server.log -o "-h 127.0.0.1 -p 55432 -c log_statement=none -c log_min_error_statement=panic" -w start`. Use only local pgpass; never change restore host to production or rerun completed migrations.
- Next action is an OWNER release decision: accept application-vs-platform recovery exclusions, retain archive/key separately off-device, choose separate Free hosted testing or explicitly controlled production rollout. No production migrations/flags/settings/webhook/financial tests/deployment/push/merge/Phase3 authorized. No automatic credential retries; no password reset was performed by the agent.

Production release increment: 202611290010_categories_notes.sql committed successfully; exact original-column fingerprints of all16 source tables/8 views and quota rows preserved. Phase2.5 still disabled.

Production release increment: 202611290011_telegram_interactions.sql committed successfully; exact original-column fingerprints of all16 source tables/8 views and quota rows preserved. Phase2.5 still disabled.

Production release increment: 202611290012_reports_exports.sql committed successfully; exact original-column fingerprints of all16 source tables/8 views and quota rows preserved. Phase2.5 still disabled.

Production release increment: 202611290013_flow_recovery.sql committed successfully; exact original-column fingerprints of all16 source tables/8 views and quota rows preserved. Phase2.5 still disabled.
