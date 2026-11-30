# Phase 2.5 release record and approval checkpoint

Reviewed November30,2026. **PHASE2.5 PRODUCTION COMPLETE.** Owner authorized controlled rollout after final READY WITH CONDITIONS audit, accepted recovery exclusions and retained the refreshed archive/key separately off-device.010–013 installed once with exact preservation; Production-only flag enabled; main17b1359 deployed Ready. Hosted acceptance/cleanup passed. [Production acceptance](../PHASE_2_5_PRODUCTION_ACCEPTANCE.md) is the current record; older audits/checkpoints below are historical. Phase1/2 preserved; no Phase3.

## What changes

Deterministic ordinary Telegram entry and batches; separate optional 500-character notes; 13 default categories, custom categories and deliberate-correction learning; readable personal-spending totals; durable review/Edit/Undo and recent browsing; recent-purchase duplicate warnings; saved/one-time contacts, aliases and group management; equal/exact/percent/weight splits; explicit debt allocation and netting; SQL reports and quota status; private CSV/JSON downloads; portable encrypted backup and isolated logical restore.

The dashboard keeps its layout, navigation and appearance. Essential changes add category choices, notes, note-only corrections and description/note search. Loan/settlement financial descriptions are labelled **Description** when Phase 2.5 is enabled, to distinguish the new optional note. Existing Phase 2 flag, owner checks, RLS and canonical accounting RPCs remain in use. Money uses integer paise throughout; loans/repayments/netting are not personal spending.

## Source checkpoints

Baseline `df60713`; increments `da4fa02`, `b384d8b`, `f1c5ac4`, `fbd7788`, `54a3c7f`, `d36a7b6`, `ab04ee6`, `2e87bc2`, `462e710`, `5fc23b9`, checkpoint `9445ab2`, audit corrections `9c2f671`, native recovery/races `ae20877`, audited checkpoint `1bef296`. Approved release17b1359 was fast-forwarded to main, non-forced push verified and deployed Ready as5Fvr1di44qX5Gv3Bjrn5vRoKqoje. Final documentation-only commit retains identical application/migration code; see Git/Vercel for its latest identity.

## Migrations — installed in production

**Already applied in production November30, in this order. Do not reapply.** The descriptions remain the migration inventory; future recovery/release operations require their own explicit authorization.

1. `202611290010_categories_notes.sql`: owner category catalog/aliases/learning, stable category IDs, nullable notes and note revision history; private owner helpers around existing canonical financial operations; old writer compatibility. Backfills category IDs, preserving recorded amounts, dates, descriptions and historical category labels.
2. `202611290011_telegram_interactions.sql`: restricted durable reviews, control/input sessions, atomic confirmation, staged contacts, stale guards and duplicate warnings. Existing personal writers join the owner lock. Review expiry remains 30 minutes.
3. `202611290012_reports_exports.sql`: bounded owner history/search, reports, directories, outstanding debts, quota reads and consistent logical snapshots.
4. `202611290013_flow_recovery.sql`: stable update identities, response cache, opaque choices, compare-and-set flow completion, draft-note replacement, legacy replay checks, token-free recovery snapshots and cleanup RPC.

All exposed new tables use RLS and restricted grants. Interaction state is bot-service RPC only; raw service-role reads are also denied. Owners access read RPCs and their own catalog/ledger; callers cannot supply an alternative owner through the HTTP endpoints. Privileged functions pin `search_path`. Each migration is transactional. SQL Editor runs may not populate Supabase CLI migration history; inspect objects before reapplying anything. Request a PostgREST schema reload after the last migration with `notify pgrst, 'reload schema';`.

Use [read-only marker checks](../supabase/ops/verify-phase25.sql) to identify partial installations. A failed transaction is not permission to edit migration history, drop tables or rerun a successful file blindly.

## Local evidence

| Requirement | Evidence |
| --- | --- |
| Approved parser examples, dates, decimals, grouped amounts, atomic invalid batches, quoted notes | `phase25-parser.test.ts`; no provider calls |
| Categories, deliberate learning, rename/archive history, legacy writers, metadata-only financial invariance | `phase25-database.test.ts` |
| Upgrade preservation | Migrations 010–013 applied over synthetic 001–009 personal/shared/loan rows; original financial columns and accepted quota record retained |
| Durable Edit/Undo, each personal field, note clear, expiry/cancel/stale, cross-owner access | Interaction/flow/Telegram tests |
| Unknown contact rollback, one-time/saved choice, alias and group resolution | Actual isolated RPCs through the new Telegram engine, mocked transport |
| Split/debt intent grammars and exact conservation | Intent, existing Phase 2 and Telegram tests; 100 paise → 34/33/33; equal/exact/percent/weights |
| Multi-debt allocation, overpayments, netting, linked reversal order, reconciliation | Phase 2/database/Telegram tests; no FIFO or hidden credit |
| Reports, IST boundaries, elapsed/full-day averages, prior periods, gross cash/debt distinction | Reporting/calendar tests against canonical ledger data |
| Gemini cap, interval, duplicate reservation, cancelled draft, failure/manual fallback | Quota/provider/Telegram mocks and SQL; no live generation requests |
| Authorization, RLS, secret redaction, owner-only downloads, bounded query validation | Database/provider/recovery tests and built HTTP smoke |
| CSV injection/quoting, JSON checksums, encryption, wrong key/tamper, no-overwrite restore | Recovery tests including actual CLI keygen/encrypt/drill; exact table/history comparison and reconciled balances |
| Existing dashboard plus minimal new controls | Built Next.js HTTP fixture: owner/anonymous behavior, notes/search, People/notes, export and real form submission |
| Actual local browser | In-app Chromium: create personal expense, note edit/version 2/history, note search, shared note edit/reconciliation, logout and subsequent login redirect |

Current suite passed **37/37**, lint/typecheck and default Turbopack production build passed; dependency audit found **0 production vulnerabilities**. Source/reachable-history/ignore and13 built client-bundle checks passed with the corrected fail-closed artifact audit. Built HTTP and actual Chromium verify corrected category replacement. Independent native PostgreSQL sessions passed16 checks on a restored production public catalog, including actual row/advisory lock waits, canonical monthly totals, original-data/quota preservation and RLS. PGlite tests alone remain serialized evidence. Native target uses same-UUID Auth stubs/local owner mapping; hosted Auth and Phase2.5 transport/mobile acceptance are pending.

The reproducible local HTTP/browser fixture is:

```powershell
node --disable-warning=ExperimentalWarning --experimental-strip-types scripts/local-smoke.mjs --serve
```

It applies all migrations to disposable in-memory PGlite and builds with explicit synthetic service configuration, overriding all environment-template names. It does not edit `.env.local`. Ports 3100/3101 bind loopback only. After its checks pass, open `http://127.0.0.1:3101/session` for the local synthetic owner dashboard; stop with Ctrl+C. `--skip-build` is only safe immediately after this same fixture build, never after an ordinary production-configured build. Logs are ignored under `private/`. The fixture cannot prove actual Telegram button behavior or real Supabase authentication. Do not point its backend at a hosted service.

## Gemini policy and operations

- Pinned `gemini-3.5-flash-lite`, `AI_PROVIDER=gemini`, `AI_FREE_TIER_ONLY=true`, `GEMINI_DAILY_REQUEST_LIMIT=10`. Phase 2.5 fails closed if the configured daily cap differs from 10. No model switching, billing activation or live quota consumption occurred.
- Existing `reserve_ai_request` in migration 002 uses an owner advisory transaction lock, a **15-second** accepted-request interval and **America/Los_Angeles** calendar days. No counter reset or quota-function replacement is introduced. Accepted requests consume a slot on cancellation or failure; confirmation/edit/report/manual entry consume none.
- `/quota` and AI responses show remaining requests and the timezone-aware reset in IST. A provider 429/failure makes no ledger entry and suggests manual entry. A duplicate accepted request never invokes Gemini again. Interrupted provider processing can exhaust retries without a draft; check `/last`, then use manual entry.
- Official [model capabilities](https://aistudio.google.com/docs/models/gemini-3.5-flash-lite) and [pricing](https://aistudio.google.com/docs/pricing#gemini-3.5-flash-lite), checked November29, confirm structured output and Free-tier text input/output. [Rate-limit documentation](https://aistudio.google.com/docs/rate-limits) says limits are project-dependent and reset at midnight Pacific. November30 authenticated AI Studio project list visibly showed ExpenseTracker as **Free tier / Set up billing**. No key revealed or billing action taken. This is observed project state; the deployed key-to-project binding and runtime policy must still be reconfirmed before rollout.
- Ordinary notes and custom category overrides are kept local during explicit `/ai`. Amounts/dates/common expense words still reach the provider. Do not submit sensitive financial details to the unpaid provider.
- Existing one-minute recovery invokes `phase25_cleanup` while the feature is enabled. Expired reviews/input are pruned after retention, cached callback bodies expire after seven days, and permanent replay identities/audit records remain. No new paid scheduler is used.
- `phase25_storage` logs only a fixed actionable message. Existing webhook/recovery/provider logging remains redacted. Never enable request-body logging, include source text in monitoring, or treat a failed Telegram reply as proof that its financial write failed.

## Recorded release sequence — completed November30

1. Accept the [verified application backup coverage/exclusions](PHASE_2_5_BACKUP.md) and securely retain archive/key off-device in separate locations. Fresh native production public capture/isolated restore passed November30; see remediation report for capture time/hash. Full managed Auth/Vault/Storage/platform recovery is excluded. Recheck freshness/source drift before the actual release; capture again only when needed and authorized. Old Phase1-only backup remains insufficient by itself.
2. Choose a separate Free hosted test project/bot or a specifically approved controlled production smoke after backup. No isolated hosted credentials currently exist; local work does not wait for them.
3. Review the final branch diff, tests, secret/email audit and migration marker checks. Obtain explicit approval before merge/push that triggers deployment, production schema application, environment changes, webhook changes or production financial tests.
4. Keep `EXPENSE_PHASE_2_5_ENABLED=false` while applying pending 010–013 in order to the intended project. Inspect each success and schema reload. Do not reapply 001–009. Compare original ledger counts/hashes privately and verify RLS.
5. Deploy the approved source with the new server-only flag **true**. Preserve `EXPENSE_PHASE_2_ENABLED=true`, current owner/bot/webhook/recovery destination, pinned Gemini model/Free-only policy/cap 10, and all existing secrets. No new secret is required. Backup keys stay local; never add them to Vercel or `NEXT_PUBLIC_*`.
6. Verify owner login/logout, dashboard notes/search, the manual acceptance below, recent Cron HTTP 200 and redacted operational errors. Run no production test until its scope is approved. Keep any host-only steps unchecked until observed.
7. Clean up by voiding synthetic settlements first, their sources second, then personal expenses. Archive zero-balance synthetic contacts/groups; retain audit history and all real records.

To pause, set only the Phase 2.5 flag false and redeploy approved source; retain additive schema and records. Legacy writers preserve missing notes. New-category editing and enhanced controls are unavailable while paused, so avoid editing those rows through an older form. Prefer a forward fix. Never roll back by dropping ledger tables, deleting revisions or restoring over live production without a separate recovery decision.

## Hosted acceptance — completed with explicit evidence boundaries

Current evidence is in the production acceptance report. Real Telegram user interactions passed simple/comma-category entry, duplicate comparison/Cancel, Edit/Note/Save/Undo and explicit AI Cancel→old Save rejection. Signed production webhook/API cases separately passed quoted batches, categories/learning, people/aliases/groups, equal/exact/percent/weights, debt allocation/netting, reports/stale/replay. They are not described as user button taps. Hosted real Auth/dashboard/private downloads/logout and responsive narrow browser controls passed. Physical phone was not tested; unchanged Phase1 PWA/session-expiry evidence is retained, while actual hosted logout/revoked-refresh checks were newly executed. The extended checklist below remains a regression reference, not a claim every permutation was repeated in production:

1. Owner login/logout/session expiry with the real hosted Auth service, desktop/mobile note controls and basic keyboard/focus/label checks. Existing offline shell should remain public-only; no financial offline writes.
2. Real Telegram buttons: `0.05 Phase25Test tea: original`, distinct repeated message → duplicate warning → Cancel/Save anyway; Edit amount/description/category/date/note; clear a note; confirmed Undo; old/expired/wrong-user callback denial; refresh with `/last`.
3. Saved/one-time contact cancellation; contact/group ambiguity; group change between preview and Save; every split method; named payer and 34/33/33 rounding. Debts: lend 5/return 2; borrow 4/repay 1; explicit multiple-debt allocation/netting and dependent reversal order.
4. Explicit AI draft → Cancel → old Save creates nothing; note replacement closes old Save. Verify cap 10 and reset text without exhausting live quota; project billing remains unlinked. Deterministic entry still works when AI is paused/exhausted.
5. Real multi-connection last-slot quota, concurrent confirmations and competing debt payments on an isolated hosted target, or an explicitly agreed controlled rollout equivalent. Ensure one write and correct balances.
6. Authenticated CSV/JSON downloads, formula-safe text, fresh encrypted backup/isolated restore with agreed platform exclusions, automatic cleanup/recovery HTTP 200 and safe retry after reply failure.

See [USER_GUIDE.md](USER_GUIDE.md) for current supported syntax. Native multi-connection gate was closed by the final audit and was not needlessly repeated on live production. Automatic nonfinancial Cron delivery/cache cleanup, scheduled HTTP200, exact original-row preservation, zero active synthetic records/balances and audit-retaining cleanup passed. **Release status: COMPLETE.** Remaining limitations are accepted platform recovery exclusions and optional physical-device checks; no mandatory manual gate remains.
