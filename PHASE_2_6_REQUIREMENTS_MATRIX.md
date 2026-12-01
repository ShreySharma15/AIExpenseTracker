# Phase 2.6 traceability matrix

Source: complete `PHASE_2_6_IMPLEMENTATION_PLAN.md` and owner implementation brief. Status is evidence-based: PENDING is not acceptance. Production gates remain pending until separately authorized. Each row includes the detailed requirements in its source section, including states and edge cases.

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
| D06 §3.3 | Deep links/back/filter state, tablet/landscape/320–1440+/zoom/long names | Built browser suite | PARTIAL — see checkpoint evidence |
| D07 §3.4 | Press/hover/focus/tab/nav/dialog/chart/expand/pending/success motion | CSS + browser/reduced-motion evidence | PARTIAL — see checkpoint evidence |
| D08 §3.5 | Loading skeleton/empty/no results/offline/expiry/stale/duplicate/error/retry/partial states | Route/error/form components and browser tests | PARTIAL — see checkpoint evidence |
| H01 §4.1 | Monthly gradient hero, prev/next/direct month/count/comparison/cash | Home canonical report and browser | VERIFIED LOCAL |
| H02 §4.1 | Quick actions/gross owed/owe/net; accurate date-grouped rows/daily Me totals | Home/history/report | VERIFIED LOCAL |
| H03 §4.1 | Desktop bubbles/trend/people/average/largest/count, refresh after Telegram | Home read-only view | VERIFIED LOCAL |
| T01 §4.2 | Unified active history/kind/date/category/person/group/status/note search | Bounded owner RPC/API, pagination/stable order | VERIFIED LOCAL |
| T02 §4.2 | Full transaction detail/category historical label/shares/obligations/source/revisions | Detail panel / native fixtures | VERIFIED LOCAL |
| T03 §4.2 | Personal edits/void; shared replacement/note/reversals/dependencies/archived choice | Canonical actions + before/after/stale tests | PARTIAL — see checkpoint evidence |
| T04 §4.2 | Deterministic debounced parameterized owner search/clear/empty | Server reads + browser | VERIFIED LOCAL |
| A01 §4.3 | Universal five types, bottomsheet/dialog, focus/Escape/discard | Accessible modal workflow | VERIFIED LOCAL |
| A02 §4.3 | Personal large amount/date shortcuts/category suggestion/note/coverage | Existing personal mutation + form validation | VERIFIED LOCAL |
| A03 §4.3 | Save confirmed/pending/error input retention/idempotent retry/duplicate/correction | Form and integration tests | VERIFIED LOCAL |
| A04 §4.4 | Group/individual/one-time, payer/Me/unique, four split methods/fullbill/share/cash/impact | Split UI canonical allocateShares | PARTIAL — see checkpoint evidence |
| A05 §4.4 | Exact rounding/percent/weights, stale group/unknown cancel/archived replacement | DB/browser/native concurrency | PARTIAL — see checkpoint evidence |
| P01 §4.5 | People summary/groups/contacts/activity/search/hide-settled/reveal | People directory/filters | VERIFIED LOCAL |
| P02 §4.5 | Contact detail/history/open obligations/aliases/promote/rename/archive/actions | Existing owner mutations + detail UI | VERIFIED LOCAL |
| P03 §4.6 | Group detail/members/fullbill/Me/outstanding/activity/charts/totals/actions | Reliable group_id; settlement allocations | VERIFIED LOCAL |
| P04 §4.6 | Group create/rename/members/archive/icon/color; no history reattribution | Additive metadata if needed; preservation tests | VERIFIED LOCAL |
| L01 §4.7 | Lend/borrow balances before/after, date/note/direction/review | Canonical loan RPC and forms | VERIFIED LOCAL |
| L02 §4.7 | Receive/repay/net explicit eligible allocations/current+remaining/review | Canonical settlement RPC, no FIFO/netting inference | PARTIAL — see checkpoint evidence |
| L03 §4.7 | Reject overpay/stale/currency/invalid; archive debts; reverse dependents first | Native/integration/security tests | VERIFIED LOCAL |
| I01 §4.8 | Glass bubbles exact area/selection/a11y/zero/single/many/long/small | SVG charts + exact aggregate tests | PARTIAL — see checkpoint evidence |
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
| W01 §4.11 | Manifest/install/update/offline/no cache/no write/logout/standalone | SW/PWA + built browser assertions | PARTIAL — see checkpoint evidence |
| W02 §4.11 | WCAG focus/contrast/labels/keyboard/trap/restore/screen reader/zoom/reduced | Browser/a11y evidence; physical separate | PARTIAL — see checkpoint evidence |
| G01 §5 | ALL existing commands/formats/notes/batches/routing/controls retained | Existing regression suite | VERIFIED LOCAL |
| G02 §5 | Exact active category/alias shorthand beats learning, explicit wins | categories/parser tests Food/Flat/alias/ambiguous/archive | VERIFIED LOCAL |
| G03 §5 | Quoted notes/batches/currency/financial routing/legacy dates unchanged | Expanded parser/routing tests | VERIFIED LOCAL |
| X01 §6 | Reuse canonical RPCs; bounded owner aggregate/history/group reads | New read RPC only where required | VERIFIED LOCAL |
| X02 §6 | Additive security/RLS/grants/auth/search_path/index/backup/export support | Migration native tests, cross-owner/anon | VERIFIED LOCAL |
| X03 §6 | No remote icons/unsafe SVG/HTML/secrets; cache/CSRF/webhook intact | Security audits/built HTTP | PARTIAL — see checkpoint evidence |
| X04 §6 | Lazy charts/no polling/external trackers; measured build/performance | Artifact size and actual measurements | PARTIAL — see checkpoint evidence |
| V01 §7–8 | Existing+targeted full tests/lint/types/default build/dependency audit | Recorded outputs with new totals | PARTIAL — see checkpoint evidence |
| V02 §8 | Native independent transactions, preservation/recovery/schema compatibility | Disposable synthetic PG17 only | VERIFIED LOCAL |
| V03 §8 | Actual built HTTP/browser/screenshots all routes/themes/states/widths | Sanitized local fixture/evidence | PARTIAL — see checkpoint evidence |
| V04 §8 | Nonempty client artifacts + source/history/secret/email audit | scripts/audit-release.mjs | PARTIAL — see checkpoint evidence |
| R01 §7–10 | Continuous progress/matrix/frequent verified commits/docs/commands/rollback | Progress/release/user guide/handoff | PARTIAL — see checkpoint evidence |
| R02 §8–10 | Genuine independent review/remediation exact commit | Audit handoff/reviewer evidence | PARTIAL — see checkpoint evidence |
| R03 §9–10 | Owner preview all primary+secondary/themes/assets approval | Isolated preview only | WAITING OWNER REVIEW |
| R04 §9 | Fresh verified backup/restore/current production state/Free binding/offdevice | Only after separate release authorization | NOT AUTHORIZED |
| R05 §9 | Explicit push/merge/migrate/deploy/synthetic smoke/cleanup preservation | No production actions this phase | NOT AUTHORIZED |
| R06 §9–10 | Hosted acceptance record only when actually occurs; Phase3 unstarted | No acceptance document fabricated | NOT AUTHORIZED |

## Owner review checkpoint — December 1, 2026

**42/63 requirement groups fully locally verified (67%); 17 partial groups receive no completion credit; four owner/release groups remain gated.** This conservative binary count measures evidence, not remaining coding time. No major page is missing. Old incremental PENDING text below is superseded by this checkpoint.

- Implementation: all principal Stash routes, original brand/assets, Light/Dark/System/privacy, financial Composer and People/groups, deterministic charts/calendar/reports, catalog/learning, settings/quota/export/help/Telegram guide are present. Native/read/web/parser tests use canonical integer-paise behavior.
- Latest complete automated regression:44/44 PASS. Latest native fresh synthetic PG17:22/22 PASS, private/native-drills/mx49iz6u/evidence.json, including encrypted dump/restore, preservation, quota contention, actual row waits, repayment/cancel/correction replay races. Targeted suites after later changes also passed; full final-source rerun is still pending.
- Built local HTTP PASS; Stage3 and4 browser PASS, including26 contacts/21 obligations/Me34 rounding. Current comprehensive evidence2026-12-01T05:47:50.714Z:72 axe variants zero violations,16 checks, no runtime errors/failure, nine widths320–1920, themes, privacy/calendar/dense bars/offline/logout/expiry. Same-build selector-resume is recorded by scripts; it does not pretend every attempt passed. SPA evidence05:46:20.446Z:8 gates PASS, including multi-form Back/Forward, record switches, duplicate-safe metadata creation and lost-response correction retry.
- Independent source and72-screen visual review completed; demonstrated mandatory findings remediated/rechecked. Its document preserves historical failed locator artifacts; latest runtime evidence has not yet received independent final-commit signoff.
- Partial verification: full new UI split-method/payer/replacement/netting edge-case matrix; long/max-value/zoom/screen-reader and all error/loading/partial states; PWA update/installed standalone/physical device; complete motion choreography; measured mobile performance/artifact budget; final default build/full-suite/lint/types/dependency/source/history/nonempty-client audit at final source; documentation/audit reconciliation. These are pending, not a claim of broken implementation.
- Owner's current instruction pauses major implementation. Safe loopback preview stays running, realistic synthetic review data was added and reconciles; screenshots/gallery under private/phase26/owner-review/. No production data or services changed.
- Owner visual approval then final local checks/audit signoff precede separate fresh production backup/restore/off-device retention and explicit push/migration/deployment/hosted acceptance authorization.014–016 exist locally only. Phase3 unstarted.

## Historical incremental evidence (superseded where noted)


- B01/D01–D08: foundation checkpoint `3e15276`; full plan/reference inspection, read-only production metadata, original rendered/inspected artwork, semantic themes/shell/login/loading. Actual isolated Chromium at eight widths, modal/Escape and dark persistence passed. Secondary screens, physical Android and complete states remain pending.
- B03/B04/H01–H03/T01–T04/X01: additive014 and `src/domain/stash.ts`, `src/server/stash.ts` implement canonical bounded unified reads, filtered whole-period category/daily/month totals, details and reliable group debts. Unit/database tests pass pagination-total reconciliation, 101-paise shares, unassigned personal debt exclusion and owner denial. Home/history UI is implemented locally with built HTTP/browser privacy/search/details evidence; final responsive/secondary/a11y polish remains pending.
- S03: `Money` masks DOM and accessible labels, persists reload; actual browser passed Home/detail checks. Old People/forms and all future chart/preview surfaces still need privacy migration and comprehensive tests, so global requirement remains pending.
- X02/V02: recovery format14 plus actual schema13 export restore into isolated current schema passed. Only absent nullable icon/color columns may differ; no financial/history difference permitted. New native metadata concurrency/preservation remains pending.
- A03/A05/L03: local015 web-review tests pass idempotent Save/Cancel, duplicate warning/Save anyway, expiry/stale owner denial, no contacts on cancellation and reconciliation. Composer wiring and actual browser/native races remain pending.
- V01: 37 baseline tests passed. New targeted read/recovery3, then read/domain2 and web1 passed; these are execution counts, not additive full-suite totals. Production dependency audit0; seven moderate transitive development advisories remain to investigate. No release artifact/full security gate claimed.
- A01–A05/L01–L03: actual built synthetic Composer browser passed personal immediate save, duplicate Cancel, shared review/confirm, lend and explicit repayment, and cancelled one-time split. Four current targeted tests passed including cancellation replay across logical restore. Interim independent audit findings are tracked separately; extended pagination/rounding/native checks remain pending.
- P01–P04: People/Groups/Activity directories/details/metadata implemented locally with existing canonical actions. Built HTTP owner/notes/reconciliation and legacy renamed/archived replacement checks passed; complete new visual/control/large-directory acceptance remains pending.
