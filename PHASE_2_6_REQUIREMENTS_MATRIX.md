# Phase 2.6 traceability matrix

**Historical mobile refinement baseline:** owner accepted Desktop design and requested the dedicated usability pass documented in PHASE_2_6_MOBILE_REFINEMENT.md (M01-M14). Earlier57/63 evidence is a historical baseline, not certification of unfinished new work. Owner approved designs/release; final production evidence/deferrals supersede old statuses.

Source: complete `PHASE_2_6_IMPLEMENTATION_PLAN.md` and owner implementation brief. Status is evidence-based: PENDING is not acceptance. Production release is deployed; manual net/Telegram acceptance explicitly deferred, not passed. Each row includes the detailed requirements in its source section, including states and edge cases.

| ID / plan | Requirement | Implementation / verification target | Status |
|---|---|---|---|
| B01 §1,7 | Actual baseline, branch, dirty work, documents, route/RPC/command/schema/flag inventory | Progress + source inventory, fetched main | VERIFIED LOCAL |
| B02 §2 | Preserve real records, owner, stable IDs/Flat, history, quota/replay/security/scheduler | Additive migration preservation/native tests | VERIFIED LOCAL |
| B03 §2 | Integer paise, exact splits, personal vs cash/gross/net, no FIFO/overpay | Existing canonical RPCs + new regression tests | VERIFIED LOCAL |
| B04 §2 | IST inclusive ranges/Monday weeks/elapsed/full-day averages | Reporting unit/DB tests | VERIFIED LOCAL |
| B05 §2 | Pinned explicit-only Gemini/free/10/15s/LA reset DST, no new AI | Existing quota tests + settings display | VERIFIED LOCAL |
| D01 §3.1 | Semantic accessible light/dark tokens, original typography, spacing/touch/icons | globals.css/components; contrast/width evidence | VERIFIED LOCAL |
| D02 §3.2 | Editable flowing-S logo, wordmark, favicons/apple/192/512/maskable/monochrome | public assets/manifest; visual/dimension inspection | VERIFIED LOCAL |
| D03 §3.2 | Brand metadata/login/loading/offline, preserve install/infrastructure identity | Layout/manifest/SW; artifact tests | VERIFIED LOCAL |
| D04 §3.3 | Mobile floating 5-control nav, central Add, safe-area/keyboard | Shell/browser widths and keyboard | VERIFIED LOCAL |
| D05 §3.3 | Desktop collapsible sidebar, all 10 destinations/search/calendar/Add/profile | Shell/authenticated routes | VERIFIED LOCAL |
| D06 §3.3 | Deep links/back/filter state, tablet/landscape/320–1440+/zoom/long names | Built browser suite | VERIFIED LOCAL - refinement evidence below |
| D07 §3.4 | Press/hover/focus/tab/nav/dialog/chart/expand/pending/success motion | CSS + browser/reduced-motion evidence | VERIFIED LOCAL - refinement evidence below |
| D08 §3.5 | Loading skeleton/empty/no results/offline/expiry/stale/duplicate/error/retry/partial states | Route/error/form components and browser tests | VERIFIED LOCAL - refinement evidence below |
| H01 §4.1 | Monthly gradient hero, prev/next/direct month/count/comparison/cash | Home canonical report and browser | VERIFIED LOCAL |
| H02 §4.1 | Quick actions/gross owed/owe/net; accurate date-grouped rows/daily Me totals | Home/history/report | VERIFIED LOCAL |
| H03 §4.1 | Desktop bubbles/trend/people/average/largest/count, refresh after Telegram | Home read-only view | VERIFIED LOCAL |
| T01 §4.2 | Unified active history/kind/date/category/person/group/status/note search | Bounded owner RPC/API, pagination/stable order | VERIFIED LOCAL |
| T02 §4.2 | Full transaction detail/category historical label/shares/obligations/source/revisions | Detail panel / native fixtures | VERIFIED LOCAL |
| T03 §4.2 | Personal edits/void; shared replacement/note/reversals/dependencies/archived choice | Canonical actions + before/after/stale tests | VERIFIED LOCAL - refinement evidence below |
| T04 §4.2 | Deterministic debounced parameterized owner search/clear/empty | Server reads + browser | VERIFIED LOCAL |
| A01 §4.3 | Universal five types, bottomsheet/dialog, focus/Escape/discard | Accessible modal workflow | VERIFIED LOCAL |
| A02 §4.3 | Personal large amount/date shortcuts/category suggestion/note/coverage | Existing personal mutation + form validation | VERIFIED LOCAL |
| A03 §4.3 | Save confirmed/pending/error input retention/idempotent retry/duplicate/correction | Form and integration tests | VERIFIED LOCAL |
| A04 §4.4 | Group/individual/one-time, payer/Me/unique, four split methods/fullbill/share/cash/impact | Split UI canonical allocateShares | VERIFIED LOCAL - refinement evidence below |
| A05 §4.4 | Exact rounding/percent/weights, stale group/unknown cancel/archived replacement | DB/browser/native concurrency | VERIFIED LOCAL - refinement evidence below |
| P01 §4.5 | People summary/groups/contacts/activity/search/hide-settled/reveal | People directory/filters | VERIFIED LOCAL |
| P02 §4.5 | Contact detail/history/open obligations/aliases/promote/rename/archive/actions | Existing owner mutations + detail UI | VERIFIED LOCAL |
| P03 §4.6 | Group detail/members/fullbill/Me/outstanding/activity/charts/totals/actions | Reliable group_id; settlement allocations | VERIFIED LOCAL |
| P04 §4.6 | Group create/rename/members/archive/icon/color; no history reattribution | Additive metadata if needed; preservation tests | VERIFIED LOCAL |
| L01 §4.7 | Lend/borrow balances before/after, date/note/direction/review | Canonical loan RPC and forms | VERIFIED LOCAL |
| L02 §4.7 | Receive/repay/net explicit eligible allocations/current+remaining/review | Canonical settlement RPC, no FIFO/netting inference | VERIFIED LOCAL - refinement evidence below |
| L03 §4.7 | Reject overpay/stale/currency/invalid; archive debts; reverse dependents first | Native/integration/security tests | VERIFIED LOCAL |
| I01 §4.8 | Glass bubbles exact area/selection/a11y/zero/single/many/long/small | SVG charts + exact aggregate tests | VERIFIED LOCAL - refinement evidence below |
| I02 §4.8 | Donut/ranked/daily/cumulative/month comparison/category trends/annual | Deterministic chart data and browser | VERIFIED LOCAL |
| I03 §4.8 | Monday calendar/heatmap/day detail/legend/no future assumptions | Calendar + date tests | VERIFIED LOCAL |
| I04 §4.8 | Cash paid/received/largest/average/group full+Me analytics | Canonical report/source reconciliation | VERIFIED LOCAL |
| I05 §4.8 | Day/week/month/year/custom ranges/comparisons/zero/drilldown/filter consistency | Read model + table fallback | VERIFIED LOCAL |
| C01 §4.9 | 13 defaults stable/Flat/custom names/icons/colors/aliases/archive/history | Existing category mutations + additive metadata | VERIFIED LOCAL |
| C02 §4.9 | Learning list/correction/forget/no historical recategorization | Owner catalog UI/RPC + tests | VERIFIED LOCAL |
| S01 §4.10 | Private profile/settings/About/version/Telegram/search guide/install/signout | Settings/help/export routes | VERIFIED LOCAL |
| S02 §4.10 | Light/Dark/System persisted before paint/OS changes/no private storage | Theme runtime/browser | VERIFIED LOCAL |
| S03 §4.10 | Global mask cards/lists/chart/tooltips/previews/a11y, intentional edit/export reveal | Shared Money/chart components + browser audit | VERIFIED LOCAL |
| S04 §4.10 | Actual quota used/remaining/cap/spacing/reset IST countdown/free/manual | Existing quota read, no generation | VERIFIED LOCAL |
| S05 §4.10 | Full vs filtered CSV/JSON/recovery/exclusions/private no-store/no reset | Existing export + docs/filter export if supported | VERIFIED LOCAL |
| W01 §4.11 | Manifest/install/update/offline/no cache/no write/logout/standalone | SW/PWA + built browser assertions | PARTIAL - browser checks pass; physical installation/splash pending |
| W02 §4.11 | WCAG focus/contrast/labels/keyboard/trap/restore/screen reader/zoom/reduced | Browser/a11y evidence; physical separate | PARTIAL - axe/keyboard pass; real assistive technology pending |
| G01 §5 | ALL existing commands/formats/notes/batches/routing/controls retained | Existing regression suite | VERIFIED LOCAL |
| G02 §5 | Exact active category/alias shorthand beats learning, explicit wins | categories/parser tests Food/Flat/alias/ambiguous/archive | VERIFIED LOCAL |
| G03 §5 | Quoted notes/batches/currency/financial routing/legacy dates unchanged | Expanded parser/routing tests | VERIFIED LOCAL |
| X01 §6 | Reuse canonical RPCs; bounded owner aggregate/history/group reads | New read RPC only where required | VERIFIED LOCAL |
| X02 §6 | Additive security/RLS/grants/auth/search_path/index/backup/export support | Migration native tests, cross-owner/anon | VERIFIED LOCAL |
| X03 §6 | No remote icons/unsafe SVG/HTML/secrets; cache/CSRF/webhook intact | Security audits/built HTTP | VERIFIED LOCAL - refinement evidence below |
| X04 §6 | Lazy charts/no polling/external trackers; measured build/performance | Artifact size and actual measurements | VERIFIED LOCAL - refinement evidence below |
| V01 §7–8 | Existing+targeted full tests/lint/types/default build/dependency audit | Recorded outputs with new totals | VERIFIED LOCAL - refinement evidence below |
| V02 §8 | Native independent transactions, preservation/recovery/schema compatibility | Disposable synthetic PG17 only | VERIFIED LOCAL |
| V03 §8 | Actual built HTTP/browser/screenshots all routes/themes/states/widths | Sanitized local fixture/evidence | VERIFIED LOCAL - refinement evidence below |
| V04 §8 | Nonempty client artifacts + source/history/secret/email audit | scripts/audit-release.mjs | VERIFIED LOCAL - refinement evidence below |
| R01 §7–10 | Continuous progress/matrix/frequent verified commits/docs/commands/rollback | Progress/release/user guide/handoff | VERIFIED LOCAL - refinement evidence below |
| R02 §8–10 | Genuine independent review/remediation exact commit | Audit handoff/reviewer evidence; source c714c2a | VERIFIED LOCAL - refinement evidence below |
| R03 §9–10 | Owner preview all primary+secondary/themes/assets approval | Owner explicitly approved mobile/desktop and all ten mobile acceptance items | VERIFIED OWNER; optional physical/AT evidence remains separate |
| R04 §9 | Fresh verified backup/restore/current production state/Free binding/offdevice | Fresh175600 archive/restored014–017/exact original rows/catalog/RLS/quota,24 native restored checks, compatible rollback JSON/allCSV/build; owner reconfirmed unbilled binding and new off-device archive/key retention | VERIFIED RELEASE; archive/restore/off-device/compatible rollback passed |
| R05 §9 | Explicit push/merge/migrate/deploy/synthetic smoke/cleanup preservation | Authorized014–017/push/Ready deployment and guarded cleanup/original preservation | VERIFIED RELEASE WITH MANUAL DEFERRALS |
| R06 §9–10 | Hosted acceptance record only when actually occurs; Phase3 unstarted | Actual core hosted flows/cleanup verified; owner explicitly deferred manual net/genuine Telegram tests | CONCLUDED WITH ACCEPTED DEFERRALS |

## Refined local review checkpoint - December 1, 2026

**57/63 requirement groups locally verified (90%, rounded); two partial groups receive no completion credit; four owner/release gates remain open.** This binary count reflects evidence, not estimated coding time or production acceptance. Earlier incremental checkpoints below are historical and superseded where this section gives newer results.

| Newly closed local groups | Evidence and scope |
|---|---|
| D06/D07 | Actual thirteen widths320-1920, tablet/landscape-sized viewports,200%text/reflow, desktop dialog centering, sticky primary actions in keyboard-sized viewport; OS theme/reduced-motion, press/focus/selection/expand states. Physical phone is separate. |
| D08 | Real timed route skeleton, public offline shell, zero/single categories, no-results screens; actual partial balance failure stays unavailable rather than fake zero; actual server-error Try again recovers and preserves month/hash. Existing expiry/stale/duplicate/cancel/pending/error retention tests retained. |
| T03/A04/A05/L02 | Actual technical-fixture UI: four101-paise splits51/50,25/76,25/76,34/67; non-owner payer; separate lend/borrow, explicit netting, partial repayment/overpay rejection; shared replacement before/after with source void, concurrent-source rejection, required active category after archive. No production writes. |
| I01 | Proportional deterministic organic circle packing, independent1000 distributions plus targeted geometry;44px interactive circles, tiny circles decorative with ranked44px drilldowns, selected tooltip and accessible snapshot, privacy removes financial circle/title DOM. Actual zero/single/many states. |
| X03/X04/V04 | Source/history/configured-secret/personal-email and real23-client-bundle audit PASS; ignored paths checked. Lazy charts/no new tracker/polling. Local390px4xCPU/150ms/1.6Mbps: Home LCP1460ms/CLS0.00111; Insights1284ms/0. Measurements are Chromium emulation, not Lighthouse/physical certification. |
| V01/V03/V02 | Current full45/45; lint/types/default build PASS. Independent final182 theme/width/value layouts preserve exact text, ordinary one-line balances and large-value reflow. Native22/22 fresh synthetic PostgreSQL17 including encrypted restore and preservation. Actual route/theme capture timestamps live in private/phase26/refined/evidence.json; final refreshed80-scan run PASS with zero violations and no runtime errors. Earlier comprehensive72axe/16gates and SPA8, PWA4, financial-edge4 and replacement3 remain scoped evidence. Dependency audit0. |
| R01/R02 | Updated release/setup/checklist/user/progress/matrix, reproducible test scripts, sanitized gallery/short actual recording and logical local commits. Genuine independent review/remediation closed for inspected source/screens; reviewer distinguishes own executions from inspected evidence. Later changes require scoped recheck; owner acceptance remains open. |

Evidence: private/phase26/{final-current-tests.log,default-build-final.log,financial-edge-browser.json,replacement-browser.json,spa-browser.json}; private/phase26/refined/{evidence.json,state-evidence.json,pwa-state-evidence.json,mobile-performance.json,index.html}; private/native-drills/mx4b8cfz/evidence.json. These private files are deliberately ignored, never public commits. Failed earlier harness/locator/permission attempts are not called passing runs; resumed technical cases are recorded by their scripts.

**Still partial:** W01 physical installation/standalone/OS splash and actual phone rotation/keyboard; W02 actual Windows Narrator/NVDA/TalkBack use. Browser accessibility snapshots and axe are not screen-reader operation. See release document for exact safe manual steps. R03 owner visual acceptance, R04 fresh production backup/recovery/free binding/off-device retention, R05 explicit push/migration/deployment, R06 hosted acceptance remain open. No Phase2.6 production acceptance document is fabricated;014-016 local only; Phase3 unstarted.

## Historical incremental evidence (superseded where noted)


- B01/D01–D08: foundation checkpoint `3e15276`; full plan/reference inspection, read-only production metadata, original rendered/inspected artwork, semantic themes/shell/login/loading. Actual isolated Chromium at eight widths, modal/Escape and dark persistence passed. Secondary screens, physical Android and complete states remain pending.
- B03/B04/H01–H03/T01–T04/X01: additive014 and `src/domain/stash.ts`, `src/server/stash.ts` implement canonical bounded unified reads, filtered whole-period category/daily/month totals, details and reliable group debts. Unit/database tests pass pagination-total reconciliation, 101-paise shares, unassigned personal debt exclusion and owner denial. Home/history UI is implemented locally with built HTTP/browser privacy/search/details evidence; final responsive/secondary/a11y polish remains pending.
- S03: `Money` masks DOM and accessible labels, persists reload; actual browser passed Home/detail checks. Old People/forms and all future chart/preview surfaces still need privacy migration and comprehensive tests, so global requirement remains pending.
- X02/V02: recovery format14 plus actual schema13 export restore into isolated current schema passed. Only absent nullable icon/color columns may differ; no financial/history difference permitted. New native metadata concurrency/preservation remains pending.
- A03/A05/L03: local015 web-review tests pass idempotent Save/Cancel, duplicate warning/Save anyway, expiry/stale owner denial, no contacts on cancellation and reconciliation. Composer wiring and actual browser/native races remain pending.
- V01: 37 baseline tests passed. New targeted read/recovery3, then read/domain2 and web1 passed; these are execution counts, not additive full-suite totals. Production dependency audit0; seven moderate transitive development advisories remain to investigate. No release artifact/full security gate claimed.
- A01–A05/L01–L03: actual built synthetic Composer browser passed personal immediate save, duplicate Cancel, shared review/confirm, lend and explicit repayment, and cancelled one-time split. Four current targeted tests passed including cancellation replay across logical restore. Interim independent audit findings are tracked separately; extended pagination/rounding/native checks remain pending.
- P01–P04: People/Groups/Activity directories/details/metadata implemented locally with existing canonical actions. Built HTTP owner/notes/reconciliation and legacy renamed/archived replacement checks passed; complete new visual/control/large-directory acceptance remains pending.

## Owner mobile-first usability addendum - December 1, 2026

The original57/63 checkpoint is historical evidence, not production completion. Owner accepted the Desktop design and authorized the dedicated mobile usability pass (brief66876026). See PHASE_2_6_MOBILE_REFINEMENT.md for M01-M14, exact files/test artifacts and current status. New local source includes migration017, explicit Review > Confirm for every financial entry, current duplicate acknowledgement, clearer settlement readiness/full/partial/net allocation, authoritative per-debt review, retry recovery, mobile viewport/scroll/focus safety, compact grouped Profile and progressive charts/optional details. Existing financial algorithms and Desktop page compositions are retained.

Local gates: full48/48; native23/23; workflow14; Stage3 six; financial4; SPA8; replacement3; state3; PWA4;96 unique route/theme axe variants with8 and6 scoped affected rechecks (not a fabricated uninterrupted run),15-width geometry plus all23 routes at320/360/375/390/412/430 and coarse-pointer landscape; current build/types/lint/dependency/security audit. Individual artifact timestamps/scope are authoritative. Source changes after an earlier gate get focused current-build rechecks; no physical-device claim is inferred.

W01/W02 remain partial for actual installation/standalone/OS splash/real IME/rotation/Back and actual assistive technology. M02/M10 have browser verification with the same device gap; M14/R03 owner mobile acceptance is pending. R04-R06 production backup/release/hosted acceptance remain unauthorized. Local017 is not applied to production; there is no Phase2.6 production acceptance or Phase3 implementation. No remaining demonstrated mandatory source/visual finding may be marked closed until its current recheck evidence and independent conclusion are recorded.


## Final release disposition — December 2, 2026

Supersedes earlier local-only/unapplied/unauthorized/pending-owner text. R03 owner approval received; R04 backup/restore/current-state/Free-binding/off-device verified; R05 production014–017/Ready deployment/hosted core flows/guarded cleanup verified. Every original/quota/replay row preserved; zero active synthetic finances/balances. Hosted acceptance **CONCLUDED WITH OWNER-ACCEPTED DEFERRALS**, not every interaction passed. Logout/Back/private denial passed; natural hosted expiry unmeasured. Manual net/genuine Telegram/AI taps deferred. W01/W02 physical/actual AT remain unverified optional. Final48tests/lint/types PASS; unchanged app build/native/browser evidence retained. See PHASE_2_6_PRODUCTION_ACCEPTANCE.md. UX001–004 pending; Phase3 unstarted.
