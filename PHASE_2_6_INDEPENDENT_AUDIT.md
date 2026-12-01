# Phase 2.6 independent audit — source and visual review

December 1, 2026 (Asia/Kolkata). Reviewer: independent `phase26_independent_audit` agent.

**Source review closed after remediation, with no unresolved mandatory source findings identified in the reviewed paths. Independent static screenshot review is recorded below, including two material visual findings and their rechecks. This is not final browser acceptance, owner approval, production acceptance or release authorization.**

## Review basis and boundaries

The review covered the complete `PHASE_2_6_IMPLEMENTATION_PLAN.md`, progress and requirements matrix, both supplied mobile/desktop reference boards, actual working-tree changes, and the implementation through local checkpoint `263e15f` plus the subsequently inspected working-tree remediations. In particular, the corrected chart palette CSS was inspected after that checkpoint. Implementation work continued concurrently; this report does not certify later unreviewed changes.

Source coverage included Home, unified history/details, universal Add and replacement reviews, People/Groups and open obligations, Insights/Reports/calendar/charts/filtered CSV, categories/learning/parser changes, settings/quota/privacy/themes, search/help/Telegram/export, and PWA/session/logout/discard handling. Backend review included migrations 014–016, owner authorization and grants, canonical financial posting integration, review guards/locking/idempotency, logical recovery compatibility, filtered financial read semantics and replay preservation.

The reviewer initially worked read-only. The implementation agent made all functional remediations. Only this audit document was written by the reviewer after explicit documentation authorization. The reviewer made no production connections or mutations, applied no production migrations, changed no credentials/webhooks, called no AI provider, made no Git writes, and did not stop, rebuild or financially mutate the shared browser fixture. Test writes were confined to fresh synthetic in-memory PGlite databases.

## Findings and remediation recheck

The following findings were raised independently and their source remediations were rechecked. A source recheck is distinguished from a completed browser regression.

| Finding | Independent evidence and remediation conclusion |
|---|---|
| Split preview and posting used different participant order | An actual synthetic ₹1 Me/A/B split previewed Me34 but posted A34. Ordered hidden participant IDs now match the preview order; parser/allocation assertions pass. |
| Group/original participants outside directory pagination disappeared | Selected members are hydrated independently of the first contact page; unavailable names fail closed. Selected archived participants remain removable. |
| Cancelled requests became usable after logical recovery | Actual isolated export/restore reproduced cancelled → pending → saved. Immediate terminal request tombstones now survive logical restore; recovery replay tests pass. |
| Settlement deep links hid obligations beyond 20 | The authoritative initial debt total is passed separately from the first page. Subsequent debt pages remain explicitly selectable. |
| Obsolete contact/group labels could be reviewed under a fresh guard | Prepare checks the displayed expected identities/membership and returns authoritative dependencies; stale re-review retains updated dependencies. Contact/group locks precede the final guard check. |
| Mixed group/unassigned settlements lost unassigned cash | Original reproduction returned received80 overall, group50 and unassigned0. The corrected independent reproduction returns **80 = 50 + 30**, scopes the displayed allocation to30, and returns zero cash after voiding the payment. |
| A replacement could silently copy an obsolete source note | Original reproduction saved note N1 after the original had changed to N2/version2. Loaded replacement version is now submitted and checked before Prepare. Independent recheck rejects loaded v1 after v2 without inserting a replacement event. Compatibility links route into the versioned review. |
| Calendar navigation and selected ranges disagreed | Calendar navigation now loads an appropriate reporting month while preserving filters. Day/week/custom ranges derive their displayed month from the selected range. Final browser navigation verification remains separate. |
| Annual comparisons crossed leap-year boundaries | Prior yearly periods now begin on January1 of the previous calendar year. Targeted leap/range tests pass. |
| Dense daily charts overflowed; long cumulative charts omitted empty months | Width-aware chart treatment/buckets and safe selected-point handling are present. Long cumulative data fills empty months and carries totals forward; targeted geometry/data tests pass. Later screenshot inspection also caught zero-width daily bars; that separate visual finding and its corrected screenshot recheck are recorded below. |
| Financial edits lost draft input and lacked a before/after review | The personal editor retains recoverable errors, requires an intentional editing reveal, displays before/after values and keeps its loaded source/version fixed. Record-bound editor state is keyed. Shared replacement review includes old/new bill/share values and explicit owner obligations. |
| A lost personal-edit response could not recover its saved result | `phase26_personal_edit` checks the exact prior correction identity/patch before stale-version handling, under the owner lock, and delegates posting to the canonical mutation. Matching replay returns the prior result; a changed patch is rejected. Updated isolated web tests pass. |
| Detail attribution and contact open obligations were incomplete | Current source renders payer/counterparty/group information and a bounded all-date open-obligations list. A shared bill does not display an arbitrary singular counterparty. Historical share snapshots remain available. |
| Filters/drill-downs/pagination lost scope or repeated mutable-offset results | Directory controls support selected-record hydration/search. Drill-downs retain their scope. Transactions and People activity preserve filters and use the canonical ledger tag to restart paging when the result set changes. |
| Recoverable metadata errors discarded form input | Inline retained forms now preserve inputs/errors, show pending feedback, and disable the saved form until an explicit reload. Record-bound People/Composer roots are keyed to prevent another record inheriting prior local form state. |
| Navigation/discard handling assumed only one form and only Back | A shared dirty-form registry and indexed history restoration replace competing per-form listeners. SPA Back/Forward and multiple-draft browser regressions still require the fresh built evidence. |
| Category selection state was only visual | Category bubble buttons expose their pressed state and selected category drill-down text is identifiable. |
| Category colours changed with rank | `categoryChartColor` derives an identity-stable palette and is reused by donut, trends and legends. The six curated names now match the CSS palette order: blue, mint, peach, violet, gold, rose. Rank-reversal and independent helper-to-CSS checks pass. |

The reviewed source continues to use owner-scoped canonical posting, integer paise and explicit settlement allocations. No demonstrated unresolved authorization bypass, financial double-counting defect, or private service-worker caching defect remained from this review. This is a scoped audit conclusion, not a claim that source inspection proves every runtime behavior.

## Tests executed by this reviewer

These are separate executions, not an additive full-suite count:

- The current domain, Insights, read/recovery and web-review targeted command passed **5/5**: `node --conditions=react-server --disable-warning=ExperimentalWarning --experimental-strip-types --test tests/phase26-domain.test.ts tests/phase26-insights.test.ts tests/phase26-reads.test.ts tests/phase26-web.test.ts`.
- After the atomic personal correction RPC was added, the web-review suite was rerun and passed **1/1**, including exact committed-result replay and changed-patch rejection.
- After the stable colour mapping was added, the Insights suite was rerun and passed **1/1**. An independent inline assertion also checked rank reversal and all six curated helper results against their corrected CSS tokens.
- Additional independently constructed isolated database reproductions checked participant paise order, actual cancelled-source logical export/restore replay, renamed dependencies before/after Prepare, archived outstanding visibility, exact partial group repayments, unrelated-loan exclusion, separate gross directions, mixed group/unassigned cash and voiding, and loaded replacement-version rejection. The original failing scenarios were reported before their fixes; their stated passing rechecks occurred after remediation.

The implementation agent reported a full **44/44** regression pass and subsequent build/HTTP/Chromium work. Those full runs were not independently executed by this reviewer and are not relabelled as such here. Functional changes made after a test run require the appropriate fresh checks.

## Native evidence inspected, not independently rerun

The reviewer read `private/native-drills/mx48zsv6/evidence.json` and the later `private/native-drills/mx49iz6u/evidence.json`. The later artifact records **22** synthetic native PostgreSQL17 checks on loopback, including 010–016 upgrade preservation, encrypted archive/restore, quota contention, independent confirmations, cancel-versus-confirm, actual contact/group row waits, competing repayments, concurrent personal corrections/lost-response replay, reused-patch rejection, role denial and reconciliation.

The implementation agent reports that run as **22/22 PASS**. The reviewer inspected the evidence and relevant source but did **not** rerun or directly supervise those native independent sessions. It therefore remains implementation-run native evidence with an independent evidence review, rather than an independently executed native run. No production-native restore or hosted disaster-recovery claim is made.

## Independent static visual review

The reviewer directly opened and inspected the supplied `stash-design-references/mobile-light.png` and `desktop-light.png`, then the actual local synthetic screenshots listed below. This was a visual review of captured output, not a separately executed browser run. Screenshots were being refreshed concurrently, so inspection covers the snapshots actually opened during this review; it does not automatically cover later overwrites under the same filenames.

All **72 core route/Add variants** were opened individually, rather than inferred from an image count:

- `private/phase26/screenshots/final-{route}-{width}-{theme}.png`, where route is **home, transactions, people, insights, reports, settings, categories, export, help, telegram, search**; width is **390 or 1440**; theme is **light or dark**: 44 files.
- `private/phase26/screenshots/final-add-{kind}-{width}-{theme}.png`, where kind is **personal_add, shared, lend, borrow, receive, repay, net**; width is **390 or 1440**; theme is **light or dark**: 28 files. These captures show the initial visible region of the internally scrolling composer. They do not document every below-fold allocation field, review, validation or success state.
- Additional current annual chart capture: `private/phase26/screenshots/final-year-dense-mobile.png`. It was inspected before and after remediation, including a close crop of the originally blank daily chart. The corrected capture was last written December1 at **11:16:19 Asia/Kolkata** and shows the nonzero daily bar.
- Historical supplements inspected for secondary states: `stage4-group-mobile-light.png`, `stage4-group-desktop-light.png`, `stage4-contacts-mobile-dark.png`, `stage3-shared-review-mobile-light.png`, `stage1-login-light.png`, `stage1-login-dark.png`, `stage2-transaction-detail-mobile-light.png` and `stage2-transaction-detail-mobile-dark.png`, all under `private/phase26/screenshots/`. These are explicitly older captures, not final-state evidence for every theme/width of those secondary states.

Artwork inspection included the actual `public/stash-icon-512.png`, `public/stash-maskable-512.png` and `public/stash-apple-180.png` images, plus source inspection of `public/stash-icon.svg`, `public/stash-monochrome.svg` and `public/stash-wordmark.svg`. The original flowing S artwork is legible in the inspected raster variants, the maskable version provides an inset mark on a full background, and no supplied personal profile image or reference identity was found baked into those assets. This does not constitute an installed Android launcher/crop test or owner artwork approval.

The captured app follows the supplied visual direction materially: blue gradient spending emphasis, pearl surfaces in Light, navy surfaces in Dark, category bubbles, compact transaction rows, desktop sidebar and a floating mobile navigation bar. No further material clipping or illegible primary content was identified in the inspected snapshots. A fixed mobile navigation bar appearing halfway down a tall full-page screenshot, and a sticky sidebar captured at the current scroll position, were treated as capture behavior rather than manufactured defects.

Two material defects were independently reported during this review:

| Finding | Evidence, source location and recheck |
|---|---|
| History filters stretched ordinary controls and displaced mobile history | The original four Transactions captures showed Category/Status/Search controls stretched by the directory-search row, and the always-open mobile filter panel consumed roughly1270px before the ledger. The implementation now uses a collapsed disclosure in `src/app/transactions/page.tsx:104` and start-aligned labels/46px controls in `src/app/stash-insights.css:52`. Fresh Transactions screenshots in all four variants were reopened; history is immediately reachable beneath the summary. The expanded disclosure was not separately recaptured after the fix, so its corrected heights were checked in source rather than falsely claimed as a visual recheck. No unresolved source defect remains from this finding. |
| The annual Daily spending panel was blank despite positive spending | `final-year-dense-mobile.png` showed positive personal/cumulative spending with no visible daily bar. `flex-basis:0` applied to the inner span collapsed its width. The corrected `src/app/stash-insights.css:402` keeps zero basis on the outer column and gives its inner span auto basis/growth. The refreshed11:16:19 capture visibly renders the daily bar; the browser script also now asserts a nonzero bar width and height, beyond checking overflow. This visual finding is closed for that inspected capture. |

The independent static review therefore found no remaining demonstrated mandatory visual defect after these rechecks, within the captured scope and limits above. It does not substitute for interactive keyboard/focus, browser-state, physical-device or owner aesthetic review.

## Browser evidence status at visual-review handoff

The reviewer inspected `private/phase26/comprehensive-browser.json` but did not execute its script. An earlier artifact at **2026-12-01T05:43:04.536Z** recorded75 screenshots,72 axe variants with zero violations,16 checks and no errors/failure. That artifact predates the two final visual fixes and must not certify the later built state.

The latest artifact actually read at handoff, **2026-12-01T05:46:19.373Z**, records73 screenshots,72 axe variants with zero violations, five completed checks and no console errors, but **contains a failure**: `#calendar` resolved to two elements during the leap-day assertion. The script stopped there. This is an automated locator/evidence failure, not by itself proof of a calendar implementation defect. Its passed checks include the corrected positive-width daily bar assertion. A fresh complete run for the final source remains required; no final comprehensive-browser success is claimed here.

## Acceptance still outstanding

- Fresh complete comprehensive built-browser evidence for the final source, including SPA record switches, lost responses, multi-form Back/Forward, all themes/widths/states, chart drill-downs, privacy, keyboard/focus, axe findings and PWA/offline/update/session/logout. Static sanitized screenshot comparison was completed to the scope above; final runtime verification was still in progress. This reviewer has not issued final built-browser success.
- Final regression/type/lint/build/security/artifact checks tied to the final reviewed source, and reconciled progress/matrix/release documentation. Historical screenshots and previously successful runs do not certify later changes.
- Owner review of the original artwork and all primary/secondary screens. Physical Android evidence remains distinct from Chromium/emulation.
- Separate production authorization, fresh production-state/backup/recovery/free-project checks and any explicitly authorized deployment/hosted smoke/cleanup. No production action is authorized by this report. Phase3 remains unstarted.

**Independent conclusion:** the reported mandatory source findings have been remediated and rechecked to the extent stated above. Source review may close for this inspected state. Final UI/runtime acceptance, owner approval and hosted acceptance remain separate, unfinished gates.

## Owner-authorized visual refinement recheck

The owner subsequently resumed a dedicated presentation refinement pass (attachment1a91a494). This addendum covers the new `src/domain/bubble-layout.ts`, affected `charts.tsx`, `stash-polish.css`, presentation changes to Home/People/settings/Composer/transaction rows, and the separate visual-fixture path. It supersedes the earlier source checkpoint only for these inspected changes. The reviewer did not build, run or mutate the shared preview, or access production.

Independently executed checks: the bubble and Insights suites passed **2/2**. A separate deterministic run of **1,000** generated category distributions checked represented-category count, finite geometry, exact relative circle areas within1e-12, canvas bounds and approximately7-unit separation; all passed. A fresh in-memory PGlite execution of `seedVisualFixture` independently succeeded with four synthetic people, the intended previous completed month and `phase2_reconcile() = true`. This did not affect the running fixture.

The shared area scale preserves represented financial proportions without inflating small visible circles. Category sorting occurs before layout; tiny/omitted categories retain exact ranked drill-downs. The final inspected source measures the rendered scene with ResizeObserver, keeps undersized circles decorative and uses44px ranked links; circles become buttons only when their actual rendered diameter reaches44px. Privacy removes the whole bubble scene, including numeric titles and selection tooltip. No new demonstrated financial or authorization defect was found in these presentation paths.

The visual seed is selected by `--visual-fixtures` in a mutually exclusive branch from technical regression seeding, uses a fresh in-memory database, and does not import hosted credentials. The server remains loopback-only with explicitly synthetic child settings and AI cap0. The visual mode skips smoke-test financial writes and identifies its output as disposable. Its four synthetic usage records are presentation data, not a claim of actual owner quota.

The reviewer opened `private/phase26/polish/home-desktop.png`, `insights-mobile.png` and `add-desktop.png`, captured at11:53:32–11:53:34 Asia/Kolkata. The clustered bubble geometry and richer hero follow the approved reference direction. This initial capture review found an almost invisible white amount placeholder on the new pale amount field, overlapping November29/30 axis labels, and insufficiently assured small white bubble-label contrast. The separate geometry review demonstrated37px/33px bubble buttons at narrow widths, below the specified44px target. The implementation subsequently corrected amount text/placeholder colours, endpoint ticks, the label-region gradient and the small-circle interaction rule. All four remediations were rechecked in source. **Fresh post-fix rendered captures were still pending at this addendum checkpoint; source recheck is not recorded as a completed visual or contrast test.**

New evidence inspected, but not independently executed: the earlier `comprehensive-browser.json` at2026-12-01T05:47:50.714Z records75 screenshots,72 axe variants with zero violations,16 completed checks and no failure; `spa-browser.json` at05:46:20.446Z records eight checks with no errors. These supersede the earlier locator failure for that prior built state. `full-test-polish-final.log` records45/45 passing tests. Their scope/timestamps remain binding; they do not certify later changes or replace the final refinement browser/visual run, physical Android evidence, owner approval or hosted release gates.
