# Phase 2.6.1 progress

## Current authority / interruption recovery

December2,2026 (Asia/Kolkata). Branch codex/phase-2-6-1 from verified latest main9da198c. No production changes/push/merge/deployment authorized. Real ledger active; never use production for mutation tests. Original requirements retained in PHASE_2_6_1_IMPLEMENTATION_PLAN.md. Approved design unchanged; all new functionality deterministic, no Phase3/notifications/paid services.

## Stage status

| Stage | Status | Checkpoint |
|---|---|---|
|1 Performance | COMPLETE LOCAL; hosted/device timing limitations retained | next Stage1 checkpoint |
|2 Telegram categories | IN PROGRESS: investigation follows Stage1 checkpoint | pending |
|3 Shared edit | PENDING stage2 gate | pending |
|4 Shared visibility | PENDING stage3 gate | pending |
|5 Repayment allocation buttons | PENDING stage4 gate | pending |
|6 Settlement shortcuts | PENDING stage5 gate | pending |
|7 Contacts-first | PENDING stage6 gate | pending |

Completed: read complete authorized brief/current release/acceptance/UX backlog and architecture; clean main equals fetched origin/main9da198c; requested branch created. Previous Phase2.6 manual net/Telegram deferrals remain unpassed, not undone by this phase.

Files created: implementation plan/progress/requirements matrix. Migrations created/applied: NONE. Commits: baseline9da198c; run git log for subsequent checkpoints. Tests: prior production48/native24/browser14 evidence only; new baseline pending. Known blockers: none; physical Android/private hosted performance access not established, will remain unverified if unavailable.

## Stage1 investigation

Inspecting actual server request graph before selecting changes. Existing stashData invokes5 independent RPCs after getUser; People invokes6 even on directory tabs; Insights adds directory hydration then extra annual/comparison/group requests. These are source observations, not measured causes. MonthPicker uses query Links and native GET month form; no localized pending UI. Financial forms already retain busy/idempotent authoritative confirmations. No architecture rewrite/cache change justified yet.

## Exact next steps

Stage1 local gate passed. Record its checkpoint hash from git log, then investigate and implement Stage2 deterministic Telegram category grammar/resolution using actual saved category/group/contact contexts. Do not repeat completed performance/browser suites. No production changes/push/deployment. Stages3�7 follow sequentially.


## Stage1 measured baseline / chosen solution

Synthetic default Turbopack build PASSED after clearing only resolved workspace .next failed artifacts; initial sandbox and one cache-reusing authorized CSS-worker failures retained privately. Fixture network connection needed normal local-process permission (sandbox EACCES); no production query/mutation. Public production GitHub Vercel success/main9da198c/login200; public trace bom1::iad1 is an observed edge/function hop, not proof of DB region or private-page latency.

HTTP three-run medians with no injected backend delay: Home82ms/5RPC; PeopleGroups59/6,Contacts46/6,Activity39/6; Transactions66/7; Insights101/9; Reports47/7; Settings25/1. These are local SSR/read measurements, not production Android. Actual fresh Chromium390/1440 with900ms injected navigation delay: month completion1133/1135ms, no pending acknowledgement/old totals still visible at213/142ms sample; Contacts completion1080/1104ms with Groups still selected/no pending at sample. Before screenshots private/phase261/screenshots/before-*.png, measurements performance-before-{http,browser}.json. Initial browser selector matched header+hero month controls; scoped to hero and baseline passed, no app change.

Smallest proposed changes: client month/GET navigation with immediate requested-period status and hide only stale period data; disable duplicate month requests while pending. Optimistic People tab selection/localized panel skeleton; ordinary Links use official useLinkStatus without forced private-data prefetch. Remove unused page RPCs, parallelize directory/Insights reads and use React request-only ownerSession memoization (no cross-request private caching). Freshness on authenticated return/reconnect/revisit/explicit refresh while respecting unsaved drafts; retain exact server-confirmed mutation/idempotency guards. Existing Next dynamic loading prefetch is retained; no full persistent financial cache or offline writes. Primary framework references: https://nextjs.org/docs/app/api-reference/functions/use-link-status and https://react.dev/reference/react/cache . Region/database bottlenecks will not be asserted without measurements. Stage1 app implementation begins only now; later stages remain pending.


## Stage1 implementation in progress (not yet gate-passed)

Implemented request-scoped React ownerSession memoization; explicit Home/ledger/Insights/report read profiles, parallel report filters/detail and independent Insights queries; People loads only current directory/activity/group-editor data and contact debt/detail reads parallel. No new cache persistence, dependency, migration or production change. Added pending Links using official useLinkStatus, read-only QueryForm client navigation, MonthPicker requested label/loading/duplicate tap guard, optimistic People tab loading and stale-panel hiding. Contacts remains stage7 default/order unchanged. Shell authenticated focus/reconnect/history/explicit refresh coalesces auth checks, respects dirty drafts and keeps server-auth/expiry denial; financial mutations unchanged.

Files: src/server/stash.ts, lib/supabase/server.ts, relevant route pages and ordinary Link imports, month-picker/shell/use-discard-guard, new pending-link/query-form/people-tabs and scoped CSS. HTTP/browser scripts and bounded fixture counters added; fake fixture endpoint is loopback-only, not a public application endpoint. First current-source typecheck passed before final UI edits; full latest lint/types/build/browser/freshness/failure/rapid/theme/financial regressions still pending. Rebuilding isolated preview now; do not start Stage2 until gate/commit.


## Resumed Stage1 verification

Normal approval resumed; old fixture no longer listening, so no unrelated process was stopped. Fresh synthetic preview built.48/48 regression, lint and types PASS before final review-only fixes. Actual reduced read-count regression PASS: Home4(from5), People tabs3(from6), ledger/report4(from7), Insights7(from9), Settings1; request-scoped owner lookup assertion passes. Indicative local HTTP medians after86/40/30/27/44/69/33/25ms respectively: Home not measurably faster, no production SLA claimed.

Independent review caught dirty programmatic navigation bypass,5second dropped freshness requests and stale debounce overriding Apply. Fixed shared confirm guard on GET/month/debounced reads (anchors already capture guarded), removed time throttle in favor of in-flight coalescing, and cancel pending debounce on explicit/new navigation while reading latest form values. Added hidden old detail panels during optimistic tabs and320px long-title header handling. No production/cache/model/schema changes.

Latest rebuilt actual390/1440 slow-navigation proof PASS: click→month pending8.2/9.6ms, tabs4.8/2.7ms; requested month and Contacts selection immediate, old monetary content hidden. Injected900ms observed completion month1542/1076ms, tabs1048/1122ms includes screenshot/test overhead, not physical/hosted latency. Original baseline lacked pending indication. Before/after screenshots retained. Pending dedicated dirty/rapid/debounce/two-return/reconnect/error/auth/320px regressions; initial harness forgot to expand Edit disclosure, corrected (not a financial retry). Temporary selector duplicates during React route transitions are handled by selecting visible main; checkVisibility default ignores CSS visibility, so actual CSS visibility is explicitly checked. No app bug inferred from those harness errors.

RPC fixture medians mostly1.5–5ms; observed indexes cover expense revision dates, owner/date shared entries, obligation owner/person and settlement owner/obligation. These small synthetic timings do not prove real production query/region bottlenecks; no speculative schema/index change. Full current-source final checks/audit and Stage1 commit still pending; do not begin Stage2.


## Stage1 final gate preparation

Expanded14 navigation regressions PASS, including declined dirty header/filter/month navigation, latest Apply cancellation, detail/rapid-tab state, two external writes/returns within5s, reconnect/explicit refresh, original synthetic baseline preservation, failed/auth-denied refresh,320px headers, rapid month deduplication, old-response cancellation and failed-month retry preserving the period. All writes only local canonical synthetic probes, then voided. Three independent app findings closed by source/artifact review; screenshot geometry/pending totals inspected independently. No production/device inference.

Source-side People tab transitions now keep the summary/tab shell mounted, resetting only tab filter inputs; pending old detail/new metadata panels are hidden. Final source rebuild required after this focused refinement. Fixture metrics use bounded monotonic sequence IDs, owner check now requires EXACTLY1 per server request (not vacuous <=1). Preview --skip-build source hash guard rejects changed source: negative check failed at the expected skip-build source verification before serving, correctly. Helper now binds pre-build source hash and refuses a changed post-build hash, per independent review. Final current-source default build/technical smoke + original14 financial workflows + targeted theme/axe and lint/types/audit still pending. Do not start Stage2 until verified Stage1 commit.


Original14 mobile financial workflows PASS on a separate technical fixture/evidence folder (historical Phase2.6 files preserved): review-before-write, confirmed save/Undo/history, duplicate-race explicit acknowledgement, four101-paise methods, partial/full/multi/opposite/net/overpay/zero, stale authoritative per-debt review, recovered pagination, rapid-contact and discard guards. Default production build+technical HTTP smoke PASS with before/after source fingerprint. Final48-route layout run caught transient contrast while a page animation/theme was unsettled; focused early/settled Profile scans0, updated test waits finite animations and asserts actual theme before scanning (no violations waived). Subsequent11 scans passed until the Add route's zero-size parent main caused a selector timeout; actual dialog visible, corrected wait uses dialog for Add.

Coverage completion: remaining read-only Activity/category/global-search forms now use guarded client QueryForm; metadata detail/search keys reset confirmed discarded drafts while normal directory tab summary shell stays mounted. Added accepted-vs-declined month discard check. These last focused changes require fresh build, layout/navigation rechecks; do not mark stage complete yet. No database migration/production/config changes.


Final source build kwbABLIUlMXfPlwdrWq1q / source be858021be1402b9b1593ee7bc7f5e7bd960e2fc0e6d917c42e41f85df61a76b PASS, technical HTTP smoke PASS, final14 financial browser workflows PASS in private/phase261/financial-final (older production evidence untouched), final lint/types PASS.48 actual Light/Dark route-size axe scans/geometry PASS after settled animation checks; the trailing System test had a helper typo context.emulateMedia, corrected to page.emulateMedia and rerunning with build identity binding. This was not an application defect or waived contrast violation. Focused final15 navigation suite now includes accepted-discard reload of authoritative metadata as well as declined preservation. Stage1 gate pending those final helper runs/audit/commit; stages2–7 still not started.


Independent final review identified one accepted-discard edge case: same-month Activity type change did not alter the detail key, retaining an old metadata draft after confirmed discard. Detail-only reset key now covers the complete sorted read query (including type/debt pagination), while normal contact/group directory tabs keep the summary mounted. Added same-range accepted Activity-type regression; final focused rebuild/navigation recheck pending. Prior15nav/14finance/48layout evidence remains scoped to its build, not falsely relabelled.


## Stage1 gate closed

Independent mandatory findings all CLOSED by source/artifact review (not independently executed browser tests). Current source-bound default build thK13B-dYFwbuNS9RsKwa / SHA2569a9313d164258fd1d924027e953d72d1553de598028666e8ea85c6fad059a687; final16 navigation regressions PASS including same-range accepted metadata discard. Earlier unchanged financial14/layout48+System/reduced-motion/keyboard evidence retains its recorded build scope.48 automated regressions, lint, types, default build/technical HTTP smoke passed. Release audit PASS:254 tracked files,635 reachable history blobs/commits,23 actual client bundles; no configured secrets/credential patterns/personal emails found. Heuristic audit is not a guarantee. No schema/dependency/production change. Private hosted timing, region confirmation, real Android and before/after bundle/hydration timings remain unverified limitations, not claimed. Stage2 begins after checkpoint.
