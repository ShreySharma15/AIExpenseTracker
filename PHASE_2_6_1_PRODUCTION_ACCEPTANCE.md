# Phase 2.6.1 production acceptance — December 3, 2026

**RELEASED WITH OWNER-AUTHORIZED DEFERRALS.** No known critical financial, security or data-integrity defect remains. Phase3 and UX005 notifications are unstarted. Additional owner visual/local Telegram review was explicitly waived; optional manual/device checks below are deferred, not passed.

## Deployment and preserved state

- Production: https://expensetracker-psi-bay.vercel.app/ ; existing bot: https://t.me/AIExpenseTeackerBot .
- Application release commit `e9dff75745015f1aae465aad4be97ddee11b7b9b`, Vercel `8aL93ojFBYy1zUhFuUVKBPJ3jct7`: authenticated Brave interface confirmed Ready / Production / Current / exact source and alias; GitHub target-project deployment status success. Later documentation-only commit/status is recorded in Git and ignored release evidence; application code is unchanged.
- Main fast-forwarded from9da198c and pushed normally; no remote changes overwritten. Existing GitHub–Vercel integration used. Two Vercel contexts already existed on9da; only the requested expensetracker target was used for release verification. No new project/integration/paid service created.
-018 then019 applied once in one guarded transaction. All35 original table/view projections, RLS/ACL and owner reconciliation checked after EACH migration. Immediate independent read-only31-relation comparison matched the sealed current baseline. Public function definitions exactly match the tested upgraded isolated restore; private helper/browser-bot/anonymous access denied. Recovery15 confirmed under its documented service-role authorization.
- Current original financial/metadata/quota row multisets and permanent replay identities verified across31 stable relations after acceptance. Normal cache redaction and new probe identity are allowed; no financial exceptions. No actual expenses, shares, balances, people, groups, categories, learned rules, notes, audit history, owner identity, AI usage or permanent update identities were reset/deleted/changed for testing.

## Recovery evidence

The first051608Z backup became stale after legitimate owner activity:new financial activity and matching settlement allocations. Read-only comparison against the immutable local baseline proved the comparison correct; all old financial/metadata/quota rows remained exact. Nothing was rolled back or overwritten.

The refreshed baseline/archive is **20261203T053226Z**, encrypted archive `backups/pre-phase26_1-20261203T053226Z.dump.enc`, SHA256 `e1f623e000cc368b3e0463c3c8dc730e07ae2adb85b78f227b0e77ddb8ad9591`. Verified TLS repeatable-read native capture; decryptability/separate key copy; isolated native restore of26public tables/9views with exact records/catalog;018019 upgrade preservation/RLS/grants/reconciliation;30native integrity/independent-session races passed. Owner explicitly retained THIS refreshed archive and its key separately off-device. Old archives retained. Exact executor ROLLBACK→absence assertion→COMMIT rehearsal and script/SQL/migration/archive bindings passed before production apply. Local restored cluster cleanly stopped afterward.

Managed Auth passwords/sessions, Vault, Storage, Cron/net/platform and production role credentials remain the previously accepted recovery exclusions; UUID stubs/role mapping are not a full managed-platform restore. A live authorized recovery15 snapshot passed current-source JSON/checksum/allCSV validation and encrypted-copy roundtrip; contents retained only in restricted ignored encryption, not public docs. This verifies DB+adapter, not a browser download.

## Verification results

| Check | Evidence/status |
|---|---|
| Local regression |61/61 tests; lint/typecheck/default Turbopack build PASS on exact application source; no source changes since |
| Native |30/30 on refreshed actual restored copy using separate synthetic owners; all original rows/quota preserved |
| Actual isolated browser |14 financial workflows,16 navigation/session/freshness regressions,48 zero-violation axe/layout variants, System/reduced-motion/keyboard, Stage7mobile/desktop PASS;32screens |
| Dependency/source audit |Production+development advisories0; source/history/public-client/secret/email audits PASS; final docs checkpoint audited separately |
| Production owner UI |Actual signed-in Brave Home/Settings and Contacts-first People/reconciled ledger read; no credentials/cookies extracted |
| Security/PWA |Anonymous private-route/API denial, webhook/recovery authentication, signed malformed-body400, Stash manifest/icon dimensions and exact public-only SW source PASS |
| Telegram live API probe |One signed nonfinancial `/quota Phase261Test20261203A`; duplicate identical POST produced one delivered terminal/scrubbed job and one permanent response identity;10/day/15s response, no AI invocation/financial record/draft |
| Recovery services |Existing active minute Cron, correct Vault destination, five fresh successful automatic HTTP200/no failures; queue0/no delivery error |
| Provider |Owner-confirmed unbilled project binding retained; four saved secret variables unchangedNov9metadata in Vercel; actual Settings enabled pinned3.5/Freeonly/10/day/15seconds. Metadata-only model check, no generation/billing/configuration changes |

The post-schema helper initially used the wrong caller context for owner export, then tried a restricted managed Auth table. Read-only diagnosis proved actual functions/security correct; the checker was corrected to use the configured owner and documented service-role RPC. No permission expansion, app fix, migration retry or data change occurred. Earlier guard helper findings (job check before locks, untracked-source fence and identifier digits) were fixed/reviewed/rehearsed before use.

## Improvement coverage

| UX | Actual status |
|---|---|
|001|Released deterministic shared categories, renamed/custom/alias handling and directory clarification; local actual-RPC tests, production definitions/source verified; manual Telegram taps deferred |
|002|Released audited same-record metadata edits and guarded financial replacement; local/30native proof, production schema/definitions and read-only controls verified; no real record edited |
|003|Released shared category correction with historical snapshots; same scope as002 |
|004|Released compact shared marker, personal-share primary, same-ID/all-date links, named exact settlement status; isolated browser and production source verified |
|005|**NOT IMPLEMENTED / DEFERRED.** No push permission, subscriptions, preference UI, push scheduling or delivery; no notification secrets/services enabled |
|006|Released durable full/partial/multiple obligation buttons, remaining allocation, final explicit review/edit/cancel; local actual-RPC/native guards; real financial Telegram taps deferred |
|007|Released relevant directions/full/custom/explicit net/zero protection and deterministic repayment grammar; same verification limits as006 |
|008|Released pending feedback/freshness/fewer redundant reads. Local month acknowledgement14.4/14.8ms andtabs5.2/6.2ms at390/1440 with900ms injected delay; no hosted Android performance guarantee |
|009|Released Contacts→Groups→Activity, Contacts default; actual production owner page confirms Search contacts/reconciled; group return paths tested locally |

## Cleanup, deferrals and operation

No production synthetic financial/contact/group/category records were created. Therefore no financial reversal, void, archive or cleanup write was needed; zero active Phase261Test financial records/balances. Only the nonfinancial probe's permanent replay identity remains; its job payload/reply are scrubbed and terminal. Existing real records and current quota usage remain intact.

**DEFERRED — NOT PASSED:** additional manual Telegram category/allocation/full/custom/net/edit/Undo taps; new production financial server-action saves; physical installed Android/IME/keyboard/TalkBack/actual assistive technology and device timing; push delivery is not applicable becauseUX005 is not implemented. Original Phase2.6 acceptance deferrals remain deferred. Local mocks/native/Chromium are not relabelled physical or manual hosted tests.

No essential owner action remains once final documentation push/deployment is verified. Resume ordinary use; no reset/cleanup/migration rerun. For a critical incident pause affected writes using existing approved controls, retain018019/data/replay/quota, and roll forward or use a reviewed compatibility build retaining current server/bot/export/recovery. A raw pre018 rollback cannot validate recovery15/new pending flows; never restore an old backup over live data or drop additive metadata/history. See release/progress for exact private evidence paths. Phase3 requires separate authorization.
