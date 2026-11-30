# Phase 2.6 traceability matrix

Source: complete `PHASE_2_6_IMPLEMENTATION_PLAN.md` and owner implementation brief. Status is evidence-based: PENDING is not acceptance. Production gates remain pending until separately authorized. Each row includes the detailed requirements in its source section, including states and edge cases.

| ID / plan | Requirement | Implementation / verification target | Status |
|---|---|---|---|
| B01 §1,7 | Actual baseline, branch, dirty work, documents, route/RPC/command/schema/flag inventory | Progress + source inventory, fetched main | IN PROGRESS |
| B02 §2 | Preserve real records, owner, stable IDs/Flat, history, quota/replay/security/scheduler | Additive migration preservation/native tests | PENDING |
| B03 §2 | Integer paise, exact splits, personal vs cash/gross/net, no FIFO/overpay | Existing canonical RPCs + new regression tests | PENDING |
| B04 §2 | IST inclusive ranges/Monday weeks/elapsed/full-day averages | Reporting unit/DB tests | PENDING |
| B05 §2 | Pinned explicit-only Gemini/free/10/15s/LA reset DST, no new AI | Existing quota tests + settings display | PENDING |
| D01 §3.1 | Semantic accessible light/dark tokens, original typography, spacing/touch/icons | globals.css/components; contrast/width evidence | PENDING |
| D02 §3.2 | Editable flowing-S logo, wordmark, favicons/apple/192/512/maskable/monochrome | public assets/manifest; visual/dimension inspection | PENDING |
| D03 §3.2 | Brand metadata/login/loading/offline, preserve install/infrastructure identity | Layout/manifest/SW; artifact tests | PENDING |
| D04 §3.3 | Mobile floating 5-control nav, central Add, safe-area/keyboard | Shell/browser widths and keyboard | PENDING |
| D05 §3.3 | Desktop collapsible sidebar, all 10 destinations/search/calendar/Add/profile | Shell/authenticated routes | PENDING |
| D06 §3.3 | Deep links/back/filter state, tablet/landscape/320–1440+/zoom/long names | Built browser suite | PENDING |
| D07 §3.4 | Press/hover/focus/tab/nav/dialog/chart/expand/pending/success motion | CSS + browser/reduced-motion evidence | PENDING |
| D08 §3.5 | Loading skeleton/empty/no results/offline/expiry/stale/duplicate/error/retry/partial states | Route/error/form components and browser tests | PENDING |
| H01 §4.1 | Monthly gradient hero, prev/next/direct month/count/comparison/cash | Home canonical report and browser | PENDING |
| H02 §4.1 | Quick actions/gross owed/owe/net; accurate date-grouped rows/daily Me totals | Home/history/report | PENDING |
| H03 §4.1 | Desktop bubbles/trend/people/average/largest/count, refresh after Telegram | Home read-only view | PENDING |
| T01 §4.2 | Unified active history/kind/date/category/person/group/status/note search | Bounded owner RPC/API, pagination/stable order | PENDING |
| T02 §4.2 | Full transaction detail/category historical label/shares/obligations/source/revisions | Detail panel / native fixtures | PENDING |
| T03 §4.2 | Personal edits/void; shared replacement/note/reversals/dependencies/archived choice | Canonical actions + before/after/stale tests | PENDING |
| T04 §4.2 | Deterministic debounced parameterized owner search/clear/empty | Server reads + browser | PENDING |
| A01 §4.3 | Universal five types, bottomsheet/dialog, focus/Escape/discard | Accessible modal workflow | PENDING |
| A02 §4.3 | Personal large amount/date shortcuts/category suggestion/note/coverage | Existing personal mutation + form validation | PENDING |
| A03 §4.3 | Save confirmed/pending/error input retention/idempotent retry/duplicate/correction | Form and integration tests | PENDING |
| A04 §4.4 | Group/individual/one-time, payer/Me/unique, four split methods/fullbill/share/cash/impact | Split UI canonical allocateShares | PENDING |
| A05 §4.4 | Exact rounding/percent/weights, stale group/unknown cancel/archived replacement | DB/browser/native concurrency | PENDING |
| P01 §4.5 | People summary/groups/contacts/activity/search/hide-settled/reveal | People directory/filters | PENDING |
| P02 §4.5 | Contact detail/history/open obligations/aliases/promote/rename/archive/actions | Existing owner mutations + detail UI | PENDING |
| P03 §4.6 | Group detail/members/fullbill/Me/outstanding/activity/charts/totals/actions | Reliable group_id; settlement allocations | PENDING |
| P04 §4.6 | Group create/rename/members/archive/icon/color; no history reattribution | Additive metadata if needed; preservation tests | PENDING |
| L01 §4.7 | Lend/borrow balances before/after, date/note/direction/review | Canonical loan RPC and forms | PENDING |
| L02 §4.7 | Receive/repay/net explicit eligible allocations/current+remaining/review | Canonical settlement RPC, no FIFO/netting inference | PENDING |
| L03 §4.7 | Reject overpay/stale/currency/invalid; archive debts; reverse dependents first | Native/integration/security tests | PENDING |
| I01 §4.8 | Glass bubbles exact area/selection/a11y/zero/single/many/long/small | SVG charts + exact aggregate tests | PENDING |
| I02 §4.8 | Donut/ranked/daily/cumulative/month comparison/category trends/annual | Deterministic chart data and browser | PENDING |
| I03 §4.8 | Monday calendar/heatmap/day detail/legend/no future assumptions | Calendar + date tests | PENDING |
| I04 §4.8 | Cash paid/received/largest/average/group full+Me analytics | Canonical report/source reconciliation | PENDING |
| I05 §4.8 | Day/week/month/year/custom ranges/comparisons/zero/drilldown/filter consistency | Read model + table fallback | PENDING |
| C01 §4.9 | 13 defaults stable/Flat/custom names/icons/colors/aliases/archive/history | Existing category mutations + additive metadata | PENDING |
| C02 §4.9 | Learning list/correction/forget/no historical recategorization | Owner catalog UI/RPC + tests | PENDING |
| S01 §4.10 | Private profile/settings/About/version/Telegram/search guide/install/signout | Settings/help/export routes | PENDING |
| S02 §4.10 | Light/Dark/System persisted before paint/OS changes/no private storage | Theme runtime/browser | PENDING |
| S03 §4.10 | Global mask cards/lists/chart/tooltips/previews/a11y, intentional edit/export reveal | Shared Money/chart components + browser audit | PENDING |
| S04 §4.10 | Actual quota used/remaining/cap/spacing/reset IST countdown/free/manual | Existing quota read, no generation | PENDING |
| S05 §4.10 | Full vs filtered CSV/JSON/recovery/exclusions/private no-store/no reset | Existing export + docs/filter export if supported | PENDING |
| W01 §4.11 | Manifest/install/update/offline/no cache/no write/logout/standalone | SW/PWA + built browser assertions | PENDING |
| W02 §4.11 | WCAG focus/contrast/labels/keyboard/trap/restore/screen reader/zoom/reduced | Browser/a11y evidence; physical separate | PENDING |
| G01 §5 | ALL existing commands/formats/notes/batches/routing/controls retained | Existing regression suite | PENDING |
| G02 §5 | Exact active category/alias shorthand beats learning, explicit wins | categories/parser tests Food/Flat/alias/ambiguous/archive | PENDING |
| G03 §5 | Quoted notes/batches/currency/financial routing/legacy dates unchanged | Expanded parser/routing tests | PENDING |
| X01 §6 | Reuse canonical RPCs; bounded owner aggregate/history/group reads | New read RPC only where required | PENDING |
| X02 §6 | Additive security/RLS/grants/auth/search_path/index/backup/export support | Migration native tests, cross-owner/anon | PENDING |
| X03 §6 | No remote icons/unsafe SVG/HTML/secrets; cache/CSRF/webhook intact | Security audits/built HTTP | PENDING |
| X04 §6 | Lazy charts/no polling/external trackers; measured build/performance | Artifact size and actual measurements | PENDING |
| V01 §7–8 | Existing+targeted full tests/lint/types/default build/dependency audit | Recorded outputs with new totals | PENDING |
| V02 §8 | Native independent transactions, preservation/recovery/schema compatibility | Disposable synthetic PG17 only | PENDING |
| V03 §8 | Actual built HTTP/browser/screenshots all routes/themes/states/widths | Sanitized local fixture/evidence | PENDING |
| V04 §8 | Nonempty client artifacts + source/history/secret/email audit | scripts/audit-release.mjs | PENDING |
| R01 §7–10 | Continuous progress/matrix/frequent verified commits/docs/commands/rollback | Progress/release/user guide/handoff | IN PROGRESS |
| R02 §8–10 | Genuine independent review/remediation exact commit | Audit handoff/reviewer evidence | PENDING |
| R03 §9–10 | Owner preview all primary+secondary/themes/assets approval | Isolated preview only | PENDING OWNER REVIEW |
| R04 §9 | Fresh verified backup/restore/current production state/Free binding/offdevice | Only after separate release authorization | NOT AUTHORIZED |
| R05 §9 | Explicit push/merge/migrate/deploy/synthetic smoke/cleanup preservation | No production actions this phase | NOT AUTHORIZED |
| R06 §9–10 | Hosted acceptance record only when actually occurs; Phase3 unstarted | No acceptance document fabricated | NOT AUTHORIZED |

## Incremental evidence (December 1, 2026)

- B01/D01–D08: foundation checkpoint `3e15276`; full plan/reference inspection, read-only production metadata, original rendered/inspected artwork, semantic themes/shell/login/loading. Actual isolated Chromium at eight widths, modal/Escape and dark persistence passed. Secondary screens, physical Android and complete states remain pending.
- B03/B04/H01–H03/T01–T04/X01: additive014 and `src/domain/stash.ts`, `src/server/stash.ts` implement canonical bounded unified reads, filtered whole-period category/daily/month totals, details and reliable group debts. Unit/database tests pass pagination-total reconciliation, 101-paise shares, unassigned personal debt exclusion and owner denial. Home/history UI is implemented locally with built HTTP/browser privacy/search/details evidence; final responsive/secondary/a11y polish remains pending.
- S03: `Money` masks DOM and accessible labels, persists reload; actual browser passed Home/detail checks. Old People/forms and all future chart/preview surfaces still need privacy migration and comprehensive tests, so global requirement remains pending.
- X02/V02: recovery format14 plus actual schema13 export restore into isolated current schema passed. Only absent nullable icon/color columns may differ; no financial/history difference permitted. New native metadata concurrency/preservation remains pending.
- A03/A05/L03: local015 web-review tests pass idempotent Save/Cancel, duplicate warning/Save anyway, expiry/stale owner denial, no contacts on cancellation and reconciliation. Composer wiring and actual browser/native races remain pending.
- V01: 37 baseline tests passed. New targeted read/recovery3, then read/domain2 and web1 passed; these are execution counts, not additive full-suite totals. Production dependency audit0; seven moderate transitive development advisories remain to investigate. No release artifact/full security gate claimed.
- A01–A05/L01–L03: actual built synthetic Composer browser passed personal immediate save, duplicate Cancel, shared review/confirm, lend and explicit repayment, and cancelled one-time split. Four current targeted tests passed including cancellation replay across logical restore. Interim independent audit findings are tracked separately; extended pagination/rounding/native checks remain pending.
- P01–P04: People/Groups/Activity directories/details/metadata implemented locally with existing canonical actions. Built HTTP owner/notes/reconciliation and legacy renamed/archived replacement checks passed; complete new visual/control/large-directory acceptance remains pending.
