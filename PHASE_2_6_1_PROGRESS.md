# Phase 2.6.1 progress



## Current authority / interruption recovery



December3,2026 (Asia/Kolkata). Branch codex/phase-2-6-1 from verified latest main9da198c. No production changes/push/merge/deployment authorized. Real ledger active; never use production for mutation tests. Original requirements retained in PHASE_2_6_1_IMPLEMENTATION_PLAN.md. Approved design unchanged; all new functionality deterministic, no Phase3/notifications/paid services.



## Stage status



| Stage | Status | Checkpoint |

|---|---|---|

|1 Performance | COMPLETE LOCAL; hosted/device timing limitations retained | 6674f80 |

|2 Telegram categories | COMPLETE LOCAL; independent mandatory findings closed | df45f46 |

|3 Shared edit | COMPLETE LOCAL: metadata/history/replacement/recovery and gates passed | 409abda |

|4 Shared visibility | COMPLETE LOCAL: same-ID/filters/status/browser gates passed | 428c614 |

|5 Repayment allocation buttons | COMPLETE LOCAL: explicit allocation, replay/expiry/Unicode/races gates passed | Stage5 checkpoint follows |

|6 Settlement shortcuts | PENDING stage5 gate | pending |

|7 Contacts-first | PENDING stage6 gate | pending |



Completed: read complete authorized brief/current release/acceptance/UX backlog and architecture; clean main equals fetched origin/main9da198c; requested branch created. Previous Phase2.6 manual net/Telegram deferrals remain unpassed, not undone by this phase.



Files created: implementation plan/progress/requirements matrix. Migrations:018 created, applied only to disposable isolated tests; NONE hosted. Commits: baseline9da198c; run git log for subsequent checkpoints. Tests: prior production48/native24/browser14 evidence only; new baseline pending. Known blockers: none; physical Android/private hosted performance access not established, will remain unverified if unavailable.



## Stage1 investigation



Inspecting actual server request graph before selecting changes. Existing stashData invokes5 independent RPCs after getUser; People invokes6 even on directory tabs; Insights adds directory hydration then extra annual/comparison/group requests. These are source observations, not measured causes. MonthPicker uses query Links and native GET month form; no localized pending UI. Financial forms already retain busy/idempotent authoritative confirmations. No architecture rewrite/cache change justified yet.



## Exact next steps

Stages1–4 are verified/checkpointed (6674f80,df45f46,409abda,428c614). Stage5 finaltests57/native29/build/mobile-desktopcompatibility/source reviewpassed; complete finaltypes/helperlint/audit/checkpoint then begin Stage6 relevant-direction/full/custom settlement shortcuts, reusing explicitallocation engine. Stage7 and finalall-stagepreview/release gate remain pending. Migrations018/019 only disposablelocaltests; no hosted/deploy/push authority.

Stages1–3 locally verified and checkpointed (read gitlog for Stage3 hash). Next: Stage4 investigation of compact shared indicators and same-record detail entry points; implement only missing requirements, verify browser/DB/filter consistency, document and checkpoint before Stage5. Migration018 is created and applied ONLY to disposable isolated test databases. No hosted/deploy/push authority. Stages5–7 remain pending; final all-stage preview/release gate not reached.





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





## Stage2 investigation and proposed solution



Stage1 checkpoint6674f80; latest lint rerun passed. Root cause: parseFinancialIntent25 has no category context/field and treats trailing category as participant; shared advance always inferCategory(description). Personal exact-category shorthand already works (retain regression). Add context-aware shared category extraction before grammar parsing, support before-split/trailing/explicit pipe category, preserve notes/legacy/payer/method. Resolve actual active category IDs/names; reject duplicate aliases/archived/typo categories. For a trailing category that is also an exact saved contact/group, ask explicit resubmission using category before split or pipe rather than silently removing participant. Continue existing group/contact explicit choices; never AI or historical rewrite. Tests use actual isolated RPCs and fake Telegram; no migration required.





## Stage2 implementation and gate evidence



Implemented optional explicit category ID/name in shared intents, dynamic active saved-category context, comma category before/after split and unambiguous pipe delimiter. Exact explicit beats inference/learning; notes, legacy equal/payer/all four methods preserved. Trailing exact contact/group/category collisions ask explicit correction before any write. Independent review found fuzzy-name compatibility regression (Rene vs rent); fixed by preserving suspicious tail and checking actual saved directory first, tested Rene/Foods and unknown foood clarification. Pipe/before-split category leaves the full remaining participant list intact. Category rename/archive after review refuses Save without write; replay Save saves once. No AI calls/history rewrite/migrations.



Tests:50/50 full regressions passed before last focused candidate fix; final4 focused parser/legacy/actual Telegram tests, then final2 expanded tests (including stale category/rename/archive) PASS, types PASS. Current default isolated production build and technical HTTP smoke PASS. Actual fresh Chromium390/1440 shared detail, category/group/gross/personal amounts, geometry and axe scans0 violations PASS; evidence private/phase261/category-browser.json with build identity and screenshots stage2-category-detail-*.png. This is dashboard browser + separately mocked Telegram transport, not live Telegram UI. Lint final pending. Harness fixes: obligation column is paise (not amount_paise); explicit pipe keeps category-named participant; isolated fixture people IDs require explicit UUID; new26th fixture row correctly paginated old tea off Home, so dashboard smoke checks new row while note-search still checks tea. No defects or retries against production. Pending Stage2 final independent closure/audit/checkpoint; then Stage3 metadata edit investigation.





Stage2 final review also caught allocation-role ambiguity: a category named Food1 could consume the complete final Food1 allocation in exact/weights grammar. Complete syntactic allocations now take priority before category lookup; actual saved Food+custom Food1 exact/weights/percent and three-way weight regressions PASS. Current rebuilt technical HTTP smoke and390/1440 detail/axe0 rechecks PASS. Final lint PASS; source build includes typecheck. Earlier50 full suite plus latest expanded2 focused tests passed in their recorded scopes. Source/history/client audit passed before final method classification refinement; final staged audit/checkpoint follows. No production changes.





Stage2 final staged audit PASS258files/656reachable history blobs/commits/23clientbundles; final lint PASS. Final source build zFPt6hXCQt2MEKV8RMUJv/SHA256417e4455ba87f56f41f3fb5bb9f2c2cacaa8f4bf8774b6b2f3ba0051429a749e; browser evidence source-bound. Independent final recheck hit service usage limit; no credits purchased, reattempted after user resumed. Findings fixed and actual routing regressions pass; final reviewer closure still pending until received. No Stage2 migration.





## Stage3 investigation / proposed solution



Stage2 checkpointdf45f46. Independent final source/pure-parser probes CLOSED allocation/category finding; no remaining mandatory Stage2 finding (no independent DB/browser execution claimed). Stage3 root cause: shared transaction detail exposes only note editor; existing canonical financial replacement already preserves source/void/link and blocks active settlement dependencies. Add safe description/category/date/note/coverage metadata form, same owner/phase25+phase2 locks/version/idempotency as existing notes; extend existing revision inventory with nullable metadata snapshots, retain existing note history. Additive migration018 only, no hosted application. Keep gross/personal/cash/obligations/shares/settlements byte-identical on metadata updates; date intentionally changes the reporting period. Safe financial correction remains explicit replacement with original/proposed impacts; linked repayments must be reversed first. Recovery version15 must accept old13/14 nullable additions, CSV history must not overwrite historical dates. New migration needs independent review plus isolated restore/native race tests before Stage3 checkpoint. Remaining4–7 pending.





## Stage3 current implementation (December3; not yet gate-passed)



Created additive018_shared_metadata migration:nullable coverage, complete metadata snapshots on existing note revision inventory, restricted helper grants and idempotent/versioned canonical wrapper preserving financial columns, source locks and old writers. Same-record metadata editor includes description/category/date/note/coverage; financial replacement blocks active linked payments and displays old/new cash/share/affected-contact balances. Replacement guard now includes removed original participants. Recovery15 accepts13/14 with only missing-null-column compatibility; CSV note exports preserve historical date instead of replacing it with current event date. Coverage retained on shared creation/replacement. No migration applied to hosted DB.



New2 isolated database tests PASS:metadata financially byte-identical after repayment, replay/stale/invalid/owner/helper denial, full revision/CSV/recovery; fourfinancialreplacementmethods conserved shares, originalvoidlinkedhistory, removedparticipantguard, linkedpaymentrollback and postsettlementmetadata. Types PASS. First interim50-suite run47pass/3fail due new nullable coverage in baseline comparison and expected recovery14 rather than15; updated version/assertion compatibility, full rerun pending. Native PostgreSQL stopped; starting only existing loopback isolated cluster before synthetic archive/restore/concurrency checks. Independent migration/security/source review requested; browser/current build/native/recoverycompatibility/fullfinal audit/checkpoint pending. Stages4–7 not begun.





Stage3 gate update:52/52 full automated tests PASS after compatibility expectations corrected; all27 native PostgreSQL checks PASS (private/native-drills/mx6h047c/evidence.json): encrypted synthetic baseline dump/restore, original financial/quota fingerprints,001–018 native migration, real separate-connection same-identity metadata replay, stale competing metadata, metadata-versus-repayment and replacement-versus-metadata wait. The older native evidence label says010–017 but new018 functions/races actually ran; source label corrected for future runs, old evidence not overwritten. Existing stopped isolated secure-data cluster started on127.0.0.1:55432 and completed its own crash recovery; no hosted target used. Independent mandatory group/method review gap fixed: current and proposed group(Unassigned), method(legacy missing honestly labeled), payer/cash/personal/participantbalances now shown. Public mutator OID retained through CREATEORREPLACE; helpercopy revoked. Independent source/recovery probes CLOSED findings; no independent native/browser execution claimed. Current source build/lint still running; browser/old14 actual restore verification/finalaudit/checkpoint pending. No Stage4 implementation yet.





Stage3 additional verification: actual pre018 migration001–017 snapshotv14 restored into current empty isolatedDB, null-only additions and unexpected-nonnull refusal PASS; publicmutation OID unchanged on018upgrade. All3 final shared-edit tests PASS.52fullsuite PASS (before addition of the new third test), lint PASS, current default isolated build and technicalHTTPsmoke PASS. First browser harness run matched a retained hidden React route and stopped before Save; corrected to visiblemain (same established harness pattern), rerunpending. Final types running. Final source-independent audit closed group/method/payer comparison and OID/grant/lock/recovery findings. No hosted migrations, config, quota or financial changes.





Stage3 actual UI gate PASS:390Light/1440Dark metadata server action/history/coverage; financial fingerprint unchanged after each metadata save; replacement original/proposed group/method/payer/cash/participants review and cancel; no overflow/axe violations; Home/group/contact freshness; linked repayment prevents financial editor and explains correction. Evidence private/phase261/shared-edit-browser.json on build2nqketavWCtxdNx-XeG2D/source5b93d8a3ab3be3db17fef9818e54b71679317a2ee285e3bbfc32c692976d558f and screenshots stage3-{metadata-form,metadata-history,financial-review}-{390,1440}.png. Review screenshot was scrolled to actual comparisons. Native category-select exact text harness timeout corrected to named select; no app error inferred. Expanded3 DB tests and finaltypes PASS; full52 earlier PASS. Existing14financial browser regressions running on same build; final lint of new test helpers/audit/checkpoint follow.





Stage3 financial browser14/14 PASS witherrors[] (private/phase261/financial-stage3-final/workflow-evidence.json). Earlier attempt passed8 then unscoped second-page label matched a retained hidden dialog; corrected to single visible dialog with an explicit one-dialog assertion and fresh in-memory fixtures, not a financial retry. Original Phase26 proof unchanged. New and old financial workflows now pass on same current app build; latest types/lint/helperlint PASS. Native final27 rerun strengthens original personalcoverage fingerprint (new coverage excluded only for pre018 shared row comparisons); pending finalresult then staged audit/checkpoint.





Stage3 final27 native rerun PASS private/native-drills/mx6hg36k/evidence.json; stronger personalcoverage preservation included. Final staged source/history/client audit result recorded with checkpoint. No known mandatory source/financial/security finding remains in Stage3 scope. Recovery schema15 limitation/compatible rollback guidance in PHASE_2_6_1_SHARED_EDIT.md. All hosted/device verification remains pending separate approval.





## Stage4 investigation / proposed solution



Stage3 checkpoint409abda; staged audit262files/655reachablehistory/24clientbundles PASS. Existing Home/activity rows already show personal share and category/group and route canonical ID; global search and contact all-date obligations already open actual record outside Home range. Missing:compact explicit Shared indicator, named obligation/settlement summary in detail, source link from group all-date outstanding row, and category report drill-through. Add only those presentation/navigation gaps; no new financial records/queries/migration. Retain all type/search/status filters and canonical ID. Verify actual mobile/desktop paths(Home/group/contact/search/report), all-date access and status/reconciliation with isolated fixture, then checkpoint before Stage5.





Stage4 implemented only identified gaps:compactShared icon/text in existing rows (personal share remains primary), same sourceID from group all-date outstanding rows and filtered categoryreports, explicit sharedstatus plus named source obligations. Existingcontact/globalSearch/rowdetail already canonical and preserved. No newqueries/migration/financialwrites. Added pureBigInt status regression (independent directions/partial/settled/zero/invalid/max amounts) PASS; types PASS before latest browserhelper changes (no furtherapplicationchanges). Added optionalolderother-payer shared fixture and fresh-profile390/1440 Light/Dark path/report/no-duplicate/status/reconciliation suite; rebuild+lint running before browser execution. Independent source review requested; stage4gate pending.





Stage4 gate:statusunit1/1 PASS independently too; types/lint/defaultisolatedproductionbuild/technicalHTTPsmoke PASS. Actual390Light/1440Dark browser PASS:singlecurrentShared row with16personal, full80onlydetail; group/contactall-dateolderbill accessible outsideHome; globalSearchandfilteredcategoryReport open exactsameID; no duplicatedrows/axe/overflow. Existingcanonicalstatus partial/settled verified with2isolated repayments thenreversed; originalsourcecount1/personalcashunchanged. Evidence private/phase261/visibility-browser.json and stage4-shared-detail-*.png boundtobuild. Initialharness comparedURLbeforeLinkcommit, fixed awaitURL; it stopped before financialprobes, noappdefectinferred. Independent source review no mandatory finding. Final stagedaudit/checkpointfollows; thenStage5.





Stage4 finalaudit PASS265files/677reachablehistory/24clientbundles. Screenshot capture now waits finite entry animations; rerunofsameisolatedworkflow PASS without UI/sourcechanges. No mandatoryindependentfinding, no hostedchange or migration. Save Stage4checkpoint before Stage5 investigation.





## Stage5 investigation / proposed solution



Stage4 checkpoint428c614. Existing debt flow prints truncatedinternalrefs and only accepts /value index=rupees; final review lacks descriptive source labels/explicitzero-spending impact. Reuse existing durableopaque flow choice/input/completion/terminalreplay RPCs; add paginated5-obligation buttons, explicitfull/remaining/partial/remove/edit/cancel, selected/remaining totals and final allocationreview. Exactmatch is a suggestion only. Preserve numbered/valuefallback; no FIFO/netting/provider. Editing finalallocations permanentlycloses oldreview before opening a newnonfinancialflow; if Savewinsrace returnactualSaved rather than opening edit. Newreadonly019 enrichment needed for sourcekind/description/groupname/metadataversion plus optionalgroup-name eventguard; preserve current RPC signatures/OIDs/grants/recoveryinventory. Add actual fakeTelegram+isolatedRPC expiry/replay/concurrent/stale/auth/partial/multiple/zero-write tests and syntheticmobile/desktop dashboard smoke; independentlyreview migration and nativefixture. No hostedwork.





Stage5 implementation:durable5-obligationpages, full/remaining/partial/remove/edit-beforeSave/cancel, globalnumberedfallback, exactmatchsuggestion, explicitremaining and finalcash/personal/beforeafterbalances, opaqueIDs. Initialtwo actualRPC tests PASS (3debts/editoldSaveclosed/concurrentSaveone/Undo; forgedsender/paused/expiry/group/source/balancechanged guards). Max20long-source test exposed existing16KiB input-state bound; fixing by storing only durable actionpointer in ephemeralinput and hydrating canonical payload/guard through bot-onlyget, preserving16/64KiB bounds and oldreturnedstate shape. Note requests usepointer too; regenerate repaymentreview onnoteedit rather than append duplicate500char notes. No finance/schema-table changes, migration019 now includes these compatible function replacements and group-label lock guard. Full focused rerun/typecheck pending; independent re-review/native/build/browser/audit/checkpoint remain.



Stage5 six focusedactualRPC/legacyflow/Telegramtests+types PASS; finalUnicode20largeexactsource/group/500char note/replacement tests3/3PASS, responses<=4000UTF16units anddurableDBinputstate<512bytes; existing16/64KiB boundsunchanged. Independentpointerauth/expiry/parent/replay/compatibilitysource review CLOSED. Nativehelper edit hit Windowscp1252 encodingerror, restoredHEADcopy/reappliedUTF8, syntaxcheckPASS; noDBoperationranfromfailedscript. Native run stoppedERR_ASSERTION in newlargeUnicodecase after earlierfinancialchecks; checking helperclientencoding/streamdecoder, not claimingnative29PASS. Normalize mixedWindowsMarkdownencoding toUTF8; content preserved. Native/fullsuite/lint/build/browser/audit/checkpointstillpending.


Stage5 full57/57 automatedtests PASS andlint PASS. Native29/29 PASS private/native-drills/mx6ioqm2/evidence.json after explicitlysettingPGCLIENTENCODING=UTF8 andstdoutUTF8decoder (priornewUnicodeassertionwashelperencoding, notSQLfinancialfailure). Includesencryptedbaseline/restore001–019preservation, realconcurrentflowchoice/transition,24KiBcanonicalpayloadhydrationwith<512bytepointer, and realgroup-rowwaitrejectingstaleTelegramreview. Independentpointer/sourcecheckno mandatoryfinding. Currentisolatedsourcebuild+HTTPsmoke and390/1440dashboardcompatibility checks pending; no realTelegramUI/hostedacceptanceclaimed. Required018/019 remainunappliedhosted.


Stage5 currentdefaultisolatedbuild/technicalHTTPsmoke PASS; fresh390/1440dashboardcompatibility/axe0/geometry PASS, separateprivate/phase261/stage5-compat-browser.json and screenshots (Stage2 evidence preserved). Full57regressions/native29/lint/source reviewalreadyPASS; finaltypes/helperlint/audit/checkpointfollow. Localtransportcontract andRPCtests do not certify realTelegramUI/device/hostedbehavior. No newUIplaceholder; all interactivebuttons actualMessage25 outputs consumed by realisolatedstate machine.


Stage5 finaltypes/helperlint/stagedaudit PASS267files/692reachablehistory/24clientbundles; buildpoD-AvZdwPK95EJ8PEnIy/sourcef2fd749c03a10e3e8b65d87ec946de7f5629dcd90aadd3066272f844e9a666e0. SaveStage5checkpoint; nextStage6direction/full/custom shortcuts onlyaftercommit. No production, push or providerchange.
