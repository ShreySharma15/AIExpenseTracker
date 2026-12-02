# Stash Phase 2.6 production release

**CONCLUDED WITH EXPLICIT OWNER-ACCEPTED DEFERRALS — December 2, 2026 (Asia/Kolkata).** The owner authorized deferring remaining manual netting and genuine Telegram acceptance without further synthetic creation. These tests are **not passed**. No known unresolved critical financial, security or data-integrity defect remains in the reviewed/tested scope. This does not certify every possible interaction/device. Phase3 has not started.

Production: https://expensetracker-psi-bay.vercel.app/ . Existing bot **@AIExpenseTeackerBot** unchanged.

## Deployment and recovery

- Application source3e1403e0dc14fc4f3b65ceca17940b841d435dcc, Vercel deploymentH5LcKKu371t3nRcwNBg4ZizgmR8g verified Ready in the actual interface. Final documentation/tool commit is in Git/progress and changes no application logic/configuration.
- Additive014→015→016→017 committed once together, preserving originals/views/quota/ACL/RLS and reconciliation after each. No earlier migration reapplied, reset or restore over production.
- Fresh encrypted native public archive20261201T175600Z passed TLS-consistent capture, decrypt/integrity, isolated restore/upgrade/catalog/RLS/grants/fingerprints/quota checks. Owner retained archive/key separately off-device. Managed Auth credentials/sessions, Vault, Storage, Cron/net/platform exclusions remain accepted; not full platform disaster recovery.
- Compatible rollbackb3b19ca8f98d0325abcd522abcfcc08287aacb07 retains current recovery validation with former app; isolated schema14 JSON/allCSV and webpack build passed. Unchanged old binary rejects schema14 exports. Retain additive schema/all legitimate new records; never restore or down-migrate production for rollback.

## Actual verified coverage

| Area | Evidence and limits |
|---|---|
| Owner authentication | Actual owner sign-in/dashboard and Sign out passed. Back settled at login?expired=1; private Export redirected to login. Temporary verification session closed. Naturally elapsed hosted expiry was not tested; local expiry/revocation tests are separate. |
| Security | Anonymous private routes redirect to login; private session/directory/report APIs and recovery/webhook reject missing authorization401. Signed malformed JSON400 without valid update. RLS/migration markers and owner/signup settings verified read-only. |
| Personal | Actual Review made no financial entry, Confirm saved once. Duplicate Cancel closed/disabled save. Reviewed correction producedv2 andv1/v2 history; canonical void removed active effect and retained history. |
| Shared | Actual Equal100→34/33/33paise; Exact101→25/26/50 with non-owner payer; Percent25/25/50 and Weights1/1/2→25/25/51. Wrong sum/99percent/zero weight blocked. Contacts/alias/group/scoped details passed. |
| Loans/repayments | Actual lend100/borrow40/partial receive25 and overpay rejection passed. Owner renamed receipt Repayment safely identified by exact new synthetic source/contact graph as75paise; fullpay60 cleared40+20payable. Net readiness/unequal rejection/zero-cash review passed; final manual net save DEFERRED. |
| Dashboard/design | Actual mobile/desktop shell, privacy, Dark+reload/System/Light, chart controls/selection/drilldown/calendar fetch, filtered Insights/Reports, contained scroll/sidebar passed. Local96 unique route/theme axe variants zero, affected rechecks recorded separately; no physical/AT equivalence. |
| Catalog/search/help | Default13 identities/current names preserved. Test category/alias/style saved then archived; original learning untouched. Actual transaction/alias search, masking, Help/searchable Telegram guide passed. UX001–004 remain pending unchanged. |
| Exports | Actual filtered summary CSV matches exact totals with distinct record types. Full schema14 recovery JSON checksum/counts and personal CSV named fields match. Encrypted private copies retained; only two fresh full plaintext downloads removed. Managed exclusions documented. |
| Gemini | Actual Settings Gemini3.5 Flash-Lite/Free-only10/day/15seconds/LA-midnight reset in IST; accepted usage0/10. Owner privately reconfirmed write-only unbilled-project key/model/free/cap unchanged. Model metadata checked; no new live generation/quota reservation/reset. Current-release Telegram AI taps DEFERRED; local provider/quota/race/error tests passed. |
| Telegram | Existing bot/private-owner chat/exact production webhook verified read-only; zero pending/no last error. Signed rejection and local command/callback/replay tests passed. Genuine current-release add/edit/undo/AI Cancel/old-Save acceptance DEFERRED, not inferred from simulations or prior releases. |
| Recovery/PWA | Correct Vault destination, active one-minute Cron and five successive recent automatic HTTP200 after cleanup. Public manifest/192/512/maskable dimensions and public-only SW verified. Installed Android/IME/splash/actual AT remain unverified optional coverage. |

## Cleanup — committed and checked independently read-only

Only Phase26Test20261202A journal identities, including graph-verified renamed receipt, targeted. Personal test was already voided. Exact SQL rehearsed in disposable PGlite using fresh encrypted snapshot: authorization denial, forced-failure exact rollback, settlement-first voids, zero balances, archive, all original/unrelated rows/quota/replay preservation and idempotent replay PASS. Independent source/hash review closed mandatory findings.

First production attempt failed during a row lock **before mutation or started/commit marker**: authenticated intentionally lacks group UPDATE needed by SELECT FOR UPDATE. Read/row locks moved before owner-role restriction; all writes stayed authenticated canonical RPCs. Corrected isolated42501 regression/fresh rehearsal/read-only precheck/independent review passed; no uncertain COMMIT retry.

Guarded cleanup then committed **10 canonical voids**, dependent settlements first, **3contacts/1group archived**; custom category already archived. **Zero active synthetic personal/Phase2 rows and zero outstanding synthetic balances** verified. No pending marked reviews. Alias/label/void/revision/permanent replay history remains visible with historical filters/exports by design.

Before COMMIT every original baseline row and unrelated pre-cleanup logical row remained exact, including quota/replay/audit. Independent post-commit read-only capture again verified every original row, test void/archive state and reconciliation. No hard financial deletion, new expense/net, quota/config/webhook/billing change or backup removal.

## Tests and deferrals

- Final rerun **48/48 tests, lint, typecheck PASS**. Exact cleanup/recovery/authorization/rollback/idempotency/post-commit verification PASS. Existing unchanged-application production build,24 native restored-catalog checks and14 actual local mobile workflows retain scope. Earlier23 synthetic native checks are separate.
- Source/history/configured-secret/personal-email/real client-bundle audit passed; final documentation checkpoint gets its own audit. Operational scripts are not public endpoints.
- **Owner DEFERRED:** manual current-release net confirmation; genuine current-release Telegram add/edit/undo and AI Cancel/old-Save acceptance. No new synthetic creation required.
- **UNVERIFIED optional:** physical Android/IME/rotation/Back/OS splash, actual TalkBack/Narrator and naturally elapsed hosted session. Browser/axe/local expiry tests are distinct.
- Four UX001–004 backlog items preserved. Phase3 unstarted.

Private evidence is Git-ignored under private/phase26/release/. Durable started/committed marker makes cleanup one-time; uncertain completion requires read-only inspection, never automatic apply replay. Never reuse the historical clean-start reset.
