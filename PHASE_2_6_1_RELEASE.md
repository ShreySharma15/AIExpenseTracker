# Stash Phase 2.6.1 — local release candidate

Status: **LOCAL IMPLEMENTATION VERIFIED — READY FOR OWNER REVIEW. NOT DEPLOYED.** Branch `codex/phase-2-6-1`, baseline `9da198c`. No push, merge, hosted migration, production financial test or configuration change is authorized by this work. Phase 3 and notifications remain unstarted.

## Implemented scope

| Stage | Change | Checkpoint |
|---|---|---|
| 1 | Immediate month/tab/navigation feedback, guarded freshness, fewer redundant authenticated reads | `6674f80` |
| 2 | Deterministic explicit shared categories, directory ambiguity clarification, existing split methods retained | `df45f46` |
| 3 | Same-record shared metadata/category/date/coverage/note revisions; clear financial replacement review and settlement dependency restrictions | `409abda` |
| 4 | Compact Shared marker, personal share primary, canonical all-date source links and exact settlement status | `428c614` |
| 5 | Durable Telegram obligation buttons, full/partial/multiple allocations, remaining amount, edit/cancel/final review | `31b7d8c` |
| 6 | Relevant settlement directions, explicit full/custom proposals, safe repayment wording, replay recovery | `b604e3e` |
| 7 | Contacts default and Contacts → Groups → Activity order, explicit group returns, existing filters and pending feedback | `3017eaf` |

No automatic FIFO allocation, automatic netting, provider invocation, financial-history rewrite, hidden credit or private persistent cache was introduced. All money remains integer paise. Production Gemini stays pinned to `gemini-3.5-flash-lite`, Free-tier-only, 10 accepted requests/day, 15-second spacing and existing Los Angeles quota date. The isolated preview intentionally disables provider calls; it does not change production quota or configuration.

## Verification and limitations

Stage evidence, harness failures and exact source/build identities are recorded in [progress](PHASE_2_6_1_PROGRESS.md) and ignored `private/phase261/` artifacts. Requirement coverage is in [the matrix](PHASE_2_6_1_REQUIREMENTS_MATRIX.md).

- Complete seven-stage source: **61/61 automated tests**, lint, typecheck, default Turbopack production build and technical HTTP smoke passed. Build `PoIY7SJtTa6C7cUqqNySi`; source SHA256 `9789ea216f0c2485d60a23772a92bccf9fd9b279419eaeb3dabb31ec7edcb464`.
- **29/29 native PostgreSQL checks** passed in `private/native-drills/mx72sn4u/evidence.json`: encrypted synthetic baseline restore/001–019 upgrade, original/quota fingerprints and real independent-connection races/authorization. Initial timeout occurred before seed/migrations; after the interrupted cluster completed normal crash recovery, the unchanged drill passed. The local native cluster was then cleanly stopped. Managed Auth/Vault/Storage/Cron/platform services were not cloned.
- Actual fresh Chromium: **14 financial workflows**, **16 navigation/session/freshness regressions**, **48 Light/Dark route/size axe scans with zero violations**, System/reduced-motion/keyboard checks and Stage7 Contacts/group-return/filter/archive/pending checks at390/1440 passed. These are separate scopes, not added together as unique automated unit tests.
- Production and development dependency advisory audits: **zero vulnerabilities**; no package changes. Final staged source/history/ignored-path/public-client/personal-email audit passed:272tracked files,720reachable history blobs/commits and24public client bundles. Final handoff commit is local only; use git log for its exact hash.
- Independent baseline-to-current source audit: no mandatory finding remains after parser-role, replay and group-return fixes. Independent parser/category/recovery/CSV/shared-status probes passed. The reviewer inspected recorded browser summaries and did not rerun database/build/browser suites. See [independent audit](PHASE_2_6_1_AUDIT.md).
- Physical Android installed PWA, touch keyboard/IME, genuine assistive technology, real Telegram taps, authenticated hosted timing and owner visual acceptance are pending. Local Chromium and mocked Telegram transport are not equivalent to these checks.
- Stage1 before/after local request graphs and injected-delay acknowledgement measurements are in [performance](PHASE_2_6_1_PERFORMANCE.md). They do not establish a hosted/Android speed guarantee or production database region.

## Local preview and review

The preview is running as a hidden local process with realistic **synthetic** expenses, contacts, groups and partial debts. Start a test session at http://127.0.0.1:3101/session, then open the populated dashboard at http://127.0.0.1:3100/?month=2026-11. There is no test password; never enter production credentials. The session lasts24hours from fixture startup. Only the disposable local database changes when you experiment.

**32 actual implemented-screen screenshots** are in `E:\Projects\ExpenseTracker\private\phase261\preview\`; `gallery.json` records every path, source/build and errors[]. Includes Home in all mobile/desktop Light/Dark variants, Transactions, Insights, Reports, Contacts, Groups, contact/group detail, shared detail/metadata editor, personal/shared forms, repayment, Settings and Categories. Example files: `home-390-light.png`, `home-1440-dark.png`, `shared-metadata-390-light.png`, `shared-metadata-1440-dark.png`, `contacts-390-light.png`. These are rendered application screenshots, not design concepts.

Before screenshots remain under `private/phase261/screenshots/before-*`; final matching performance screenshots are `final-home-*`, `final-people-*`, `final-month-pending-*`, `final-tabs-pending-*`. Stage3 history/replacement/metadata screenshots remain source-bound to their stage evidence; Stage7 Contacts screens are `stage7-contacts-*`. Telegram proof is actual isolated state-machine/RPC output, not screenshots of genuine Telegram. Full-page screenshots may show fixed navigation at its viewport anchor; inspect the running app for scrolling behavior.

Read-only screenshots contain synthetic data only and are Git-ignored. Existing encrypted backups are untouched. Native tests are complete and their separate cluster is cleanly stopped. The loopback preview remains running; ignored PID/log metadata is in `private/phase261/current-preview-process.json` and `preview.{stdout,stderr}.log`. Restart only the verified helper/Next child when needed, never arbitrary application processes.

Review these workflows first:

1. Home previous/next month: immediate requested-month acknowledgement, old totals hidden while pending, correct final totals.
2. People: Contacts first; Groups and Activity remain directly accessible. Group detail → All groups and group creation → Cancel return to Groups.
3. Shared detail: personal share on lists, full bill/shares/obligations/status in detail. Change description/category/date/note/coverage; verify one version/revision and unchanged financial allocations.
4. Review financial changes: compare original/proposed payer/group/method/cash/personal share/balances. Cancel preserves the original. Linked repayments block financial replacement while allowing metadata edits.
5. Telegram after a separately approved controlled release: explicit shared category, partial/multiple debt allocation, relevant full/custom settlement, Cancel/old Save/duplicate/stale review/Undo. Local automated tests cover these transitions with real isolated RPCs and mocked transport; a real test bot is not configured.

## Pending migrations and production approval gate

Only these new additive files are pending hosted application, in order:

1. `supabase/migrations/202612020018_shared_metadata.sql`: nullable shared coverage and metadata revision snapshots, compatible canonical mutation wrapper; recovery schema15 with null-only13/14 import compatibility. No financial backfill.
2. `supabase/migrations/202612030019_telegram_debt_context.sql`: source metadata enrichment, optional group-label guards/locking, small durable interaction pointers and bot-only hydration. No new financial tables or increased payload limits.

Both passed independent source review and isolated native restored-copy checks in their recorded scopes. Do not apply them merely because this document exists. No new environment variables, model, billing, webhook, Cron destination or infrastructure service is required.

After separate owner visual and release authorization:

1. Inspect Git/deployment/schema drift and pending interactions. Reverify all preflight tests and current original/quota/replay fingerprints. Confirm current services remain Free tier.
2. Capture a fresh encrypted native backup; verify decryptability and isolated restore with current tools; explain managed Auth/Vault/Storage/Cron/platform exclusions. Have the owner retain the new archive and key separately off-device. Existing historical backups remain untouched.
3. Schedule a short write maintenance window using the existing approved operational controls; prevent old pending callbacks/flows from being processed across an incompatible version transition. Preserve permanent update identities, quota, audit history and real records. Review the exact operational procedure before changing anything.
4. Apply only pending018 then019 once, verifying catalog/RLS/grants/reconciliation and original/quota fingerprints after each; reload the API schema. Never reapply migrations001–017, drop objects, reset data or restore over production.
5. Audit and non-force publish only the separately approved source, deploy that exact commit, verify readiness/auth/private cache denial/old Phase1/2 flows/new server actions and Telegram/recovery compatibility. Existing feature flags and Free-only Gemini configuration remain unchanged.
6. Perform a minimal owner-approved synthetic hosted acceptance set, distinguish UI taps from API checks, reverse synthetic payments before their sources and verify zero active synthetic balances plus unchanged original records. Do not test against real financial records.

## Recovery and rollback

Prefer rolling forward or a reviewed UI compatibility rollback retaining current canonical server mutations, bot flow/pointer handling and export/recovery code. Keep018/019 and all metadata/revision/financial/quota/replay data intact. A pre018 app cannot validate schema15 web exports; an old bot engine cannot safely understand newly pending interaction shapes. A raw rollback to baseline is not a verified full rollback. Pause writes through the existing approved mechanism if integrity is uncertain; review pending interactions and current state before resuming. Never use a destructive down migration, quota reset, replay deletion, or production restore as an ordinary application rollback.

## Deferred scope

Original Phase2.6 manual netting/Telegram acceptance deferrals remain deferred, not retroactively passed. Hosted/device checks above and owner approval remain open. UX005 notifications, Phase3 receipt/voice/bank/reminders and unrelated redesign are excluded. Telegram remains bounded to20 outstanding obligations and the existing maximum payment; use the dashboard beyond those bounds. Final long source labels may be abbreviated on the final review, with exact full labels shown on selection/proposal pages and exact amounts retained.
