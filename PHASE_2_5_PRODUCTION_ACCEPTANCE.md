# Phase 2.5 production release and acceptance

November30,2026 (Asia/Kolkata). **Status: PHASE2.5 PRODUCTION COMPLETE.** All mandatory controlled-rollout acceptance, cleanup and reconciliation checks below passed. Phase1/2 remain functional; Phase3 has not started.

**Later owner-authorized clean start:** all old ledger/history was intentionally removed after separate backup/inventory/explicit approval and a guarded reset. See [clean-start completion](docs/CLEAN_START_COMPLETED.md). The earlier original-record preservation assertions below remain truthful evidence of the release at that time; they are not instructions to restore the subsequently erased ledger. Current normal application source matches the accepted release, financial state is zero, and quota/replay/schema/Auth/services are preserved.

Owner accepts documented application database recovery scope and Auth/Vault/Storage/Cron/platform exclusions, confirms prior backup/key retained separately off-device, chooses controlled production rollout and authorizes the reviewed migration/deployment/test sequence subject to successful preflight. No Phase3.

## Release identity

- Reviewed branch `codex/phase-2-5`, HEAD `1bef29625a432e4cba1632810c61f0de2e979a24`; final audit READY WITH CONDITIONS. No unexpected application changes at entry; only final audit report untracked.
- Production URL: `https://expensetracker-psi-bay.vercel.app/`; accepted application release commit `17b1359691f673a22360a9921320d9ed1c29358f`, deployment `5Fvr1di44qX5Gv3Bjrn5vRoKqoje` observed Ready. Non-forced main push/remote hash verified. Phase2.5 flag=true saved for Production only after migrations; Phase2=true and existing identities/secrets preserved. The subsequent final documentation commit contains identical application/migration code; its current deployment identity is verified separately at final push, without repeating financial tests.
- Existing expensive evidence reused:37 automated tests, lint/typecheck/default build,13 client-bundle scan,0 production vulnerabilities, native16 checks and local HTTP/Chromium. No new source change justifies repeating those suites.

## Preflight

| Gate | Evidence / status |
| --- | --- |
| Supabase source/schema | Read-only preflight confirmed001–009, owner present, public tables RLS,010–013 absent. Fresh/old encrypted inventories confirm unchanged original function definitions/policies, including quota reservation. All migration gates subsequently passed. |
| Backup freshness | Source records changed; NEW native capture2026-11-30T13:57:16Z, run20261130T135659Z, encrypted SHA256909e280a7f40ce8d76bf42be9aed920b19548e48dc521b3e2067eddfa5611b66. Isolated restore/upgrade exact preservation/security passed. Owner explicitly confirmed new archive/key retained separately off-device before migration. No managed-platform recovery claim. |
| Vercel | Authenticated verification completed; Production Phase2=true. Overview confirms Ready productiondf60713/main at intended domain. Phase2.5 absent/default disabled during migrations. Existing AI secrets are write-only; manual evidence below is distinguished from direct inspection. |
| Telegram identity/webhook | Existing AIExpenseTeackerBot identity/private owner chat confirmed, exact production webhook URL,0 pending updates/no recorded error. No webhook change. |
| Recovery scheduler | Exactly one active one-minute job; correct production Vault destination; secret equality checked via private digest/local comparison, recent Cron succeeded and scheduled HTTP200. No secrets displayed. |
| Gemini | AI Studio project visibly Free tier / Set up billing. Owner privately confirmed deployed key belongs to that project, model gemini-3.5-flash-lite, AI_FREE_TIER_ONLY=true, cap10. Existing15-second/explicit-only logic preserved. This binding/configuration evidence is owner attestation because Vercel secrets are write-only; no live request made during preflight. |

## Production migration and deployment

Applied reviewed010, corrected011,012,013 **once, in order**, while Phase2.5 disabled. Every transaction succeeded; exact original-column fingerprints of16 baseline tables/8 views and quota records matched after EACH file. Final owner reconciliation, all public table RLS, anonymous export denial, authenticated confirmation-RPC denial, service-role raw callback-read denial and all four markers passed. PostgREST reload notified. Completed2026-11-30T14:04:36Z. Do not reapply successful files. Git/Vercel release identity verified above.

## Hosted acceptance, cleanup and financial preservation

Passed actual hosted HTTP checks with a real temporary owner session: anonymous dashboard redirect/API401; authenticated dashboard and People/reconciliation; private history/report/quota endpoints (limit10, interval15); authenticated JSON/notes-CSV attachments/no-store; invalid-query400; actual deployed sign-out action clears cookies/redirects; subsequent anonymous dashboard denied and revoked refresh token rejected. Temporary session revoked; owner's existing browser session untouched. No email sent.

Passed actual Telegram Web interactions: command-free `0.05 Phase25Test tea, Food: original note`; distinct duplicate shows both original/incoming notes; Cancel; `/last`; Edit→Note→`/value Phase25Test updated note`→Save; Undo→Save. Native database asserts one expense with createV1/editV2/voidV3 and the exact updated note. One explicit `/ai I spent 0.08 on Phase25Test snack today` produced a structured review; clicked Cancel, then its OLD Save. Both returned closed-action responses, and the database verifies the cancelled draft has no ledger entry. Exactly one live request was used; displayed4/10 used,6 remaining (preexisting3 retained). No quota reset or exhaustion test. Native accessibility truncates long Telegram history, so later interactions used fresh screenshots/coordinates. An unrelated backup reminder was closed by the owner.

Signed production webhook/API acceptance is separate evidence, **not user button taps**: quoted-note `/add` batch; custom category, deliberate correction and exact-description learning; contacts/alias/group; equal34/33/33, exact40/60, percentage50/30/20 and weights1/2; lending/borrowing; explicit selected repayments and opposite-debt netting; daily/week/month reports, balances and quota; stale loan preview rejected after an intervening synthetic loan; unknown-contact cancellation creates no orphan; identical signed-update replay produces one financial effect. Cached-response assertions, source rows and completed inbox/outbox delivery were verified. Expired synthetic callback acknowledgments did not suppress the financial result.

Actual owner dashboard UI saved `Phase25Test dashboard` with0.12/Food and a separate note. Hosted history/search was filtered to synthetic records. Narrow browser layout at approximately308 CSS pixels (771-pixel window at250% zoom) showed wrapped navigation and usable labelled transaction controls; zoom restored to100%. This is hosted responsive-browser evidence, **not a physical-phone test**. Existing Phase1 PWA/offline evidence was reused because service-worker behavior did not change.

Automatic recovery passed after enqueueing one nonfinancial `/last Phase25Test scheduler` job directly, with no manual recovery call. Existing Cron completed it, delivered/scrubbed its queue payload/reply and cleared an expired response body belonging ONLY to a known synthetic update. Cron run succeeded and scheduled HTTP200 occurred after probe creation. Permanent replay identities and audit history remain. All signed synthetic inbox/outbox jobs ended `done` with scrubbed terminal payloads/replies.

Cleanup passed: synthetic settlements reversed before source events; personal tests voided; zero-balance synthetic people/groups/custom category archived; synthetic learned mapping forgotten. No active Phase25Test financial row, no nonzero synthetic balance, no orphan unknown contact. All synthetic split allocations sum exactly. Owner reconciliation and actual non-superuser cross-owner RLS denial passed.

Final original-row verification compared the fresh restored baseline against production using the original-column row-hash multisets across16 public tables/8 views. **Every original row remains unchanged**, including original quota rows; additional synthetic audit history and one accepted AI quota row are expected. No original financial entry was edited/deleted. Private evidence: `phase25-hosted-http-evidence.json`, `phase25-hosted-telegram-evidence.json`, `phase25-final-database-evidence.json`, `phase25-cleanup-evidence.json`, `phase25-scheduler-evidence.json`, `phase25-outbox-evidence.json` and encrypted `phase25-final-preservation.enc` under ignored `private/`. The isolated local server was cleanly stopped.

Release secret/email audit passed for tracked source/reachable history/ignore rules and13 local built client bundles. An additional read-only production scan inspected7 JavaScript bundles actually referenced by the public login page; no configured sensitive values or credential formats were found. This is not mislabelled a complete production route-bundle inventory. No financial content, keys or personal emails were added to documentation/Git. Final changes are documentation only; reviewed application code, dependencies and migrations remain unchanged.

## Remaining limitations and manual checks

No mandatory manual acceptance check remains. Physical-phone/PWA reinstall smoke is optional; narrow hosted browser/PWA baseline evidence is distinguished above. Natural token-expiry waiting was not repeated: actual hosted logout/cookie denial/revoked refresh passed and prior Phase1 expiry coverage remains. Hosted quota was not exhausted; native independent-session last-slot/race evidence is accepted by the final audit. Full managed Auth/Vault/Storage/Cron/platform disaster recovery remains excluded by the owner's explicit acceptance. The backup is the verified pre-release recovery point; take fresh documented backups as new real records accumulate. Gemini remains explicit-only, pinned, Free-tier-only,10/day and15 seconds apart. No paid service, billing/model change, dashboard redesign or Phase3.

## Resume

Do not reapply001–013 or repeat completed financial smoke. Inspect Git/Vercel identity if resuming during the documentation-only final deployment. Thereafter use the current user guide; no further development is authorized. Preserve secrets/backups privately and all services free.
