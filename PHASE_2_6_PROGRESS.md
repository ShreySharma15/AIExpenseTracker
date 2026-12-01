# Stash - Phase 2.6 progress

Updated December 1, 2026 (Asia/Kolkata). **ACTIVE: owner-requested mobile-first usability refinement. Desktop design accepted; no production release authorized.** Use the matrix for strict requirement status, not old incremental paragraphs below.

## Mobile-first refinement - active work

Owner personally reviewed Stash and approved the desktop direction. New brief66876026 prioritizes mobile layout, bottom sheets, clear settlement validation and Review > Confirm > server-confirmed success for every entry. Preserve desktop identity/backend/financial arithmetic; no production push/deployment/migrations/data/webhook/Gemini changes. Baseline5011f4e, clean working tree. Saved current actual screenshots under private/phase26/mobile-refinement/before for honest before/after comparison.

Completed inspection: Add desktop specificity overrides mobile positioning; settlement allocation requirements are insufficiently explained and contact fetches can race; personal Prepare immediately posts when not duplicate. Plan: scoped mobile sheet/compact settings/layout; consistent guarded review via additive local017; explicit valid/invalid readiness and single-debt/full-payment shortcuts without implicit multi-debt choice/netting; focused retained-input review/success/guarded undo; isolated tests/native/browsers/screens/audit/commits. Physical installed Android behavior requires an available device and remains unverified, never inferred from emulation.

Files about to change: Composer/domain readiness, shared modal viewport behavior, scoped mobile CSS, Settings controls, local017 review function, tests/scripts and docs. No hosted credentials needed. Next: implement guarded personal review and mobile interaction primitives, verify calculation/authorization/no-write-before-confirm tests before browser workflows.

## Previous local checkpoint and safety

- Branch: codex/phase-2-6. Previous owner checkpoint e8c2bda; visual-system checkpoint60438b0; verified source/scripts checkpoint c714c2a. Final documentation checkpoint follows; use git log -3 for exact identities. No push/merge to production main.
- **57/63 groups verified locally (90% rounded), two partial device/assistive-technology groups, four owner/release gates.** Stages0-6 complete locally. Stage7 browser/UI/accessibility complete within tested scope, physical installation/screen-reader checks pending. Stage8 local regression/native/security/independent review complete. Stage9 owner approval and production release pending, not authorized.
- Home, transactions/details/history, universal financial forms, contacts/groups/detail/aliases, exact splits/debts/repayments/explicit netting, Insights/all chart modes/calendar, Reports, catalog/learning, search, Settings/quota/privacy/theme, Export, Help/Telegram guide are implemented.
- Refined layered blue hero with nonoverlapping financial hierarchy; semantic quick actions/category colours, compact date rows, initials/group identity, centred desktop dialogs, sticky mobile actions, category search and optional notes; progressive quota policy; original icons/wordmark/maskable artwork. Organic proportional glass bubbles replace rigid stacks, with tiny-category ranked fallback, accessible selection/drilldown, privacy removal and reduced motion.
- Final defect fixed: error-boundary Try again now performs a fresh document read rather than replaying a failed server payload. Actual fault-cleared retry preserves month query and calendar hash. Normal Home balances stay legible through responsive card/cell stacking; rare long/max/negative Money wraps inside constrained cards; no accounting changes.
- No major feature/page is missing. No bank connection, receipt/voice, notification reading, automated AI reports/reminders or Phase3 added. Concept imagery/fictional balances/photos are not shipped as data. Final visual approval is still the owner's decision.
- Production data/account/Auth/RLS/schema/deployment/webhook/scheduler untouched. Existing real daily usage must be preserved; NEVER repeat historical clean-start reset. Gemini remains explicit-only gemini-3.5-flash-lite, Free-only10/day,15-second spacing and LA reset shown in IST. Preview uses synthetic credentials and AI cap0; no provider calls.

## Verification evidence

| Check | Result / evidence |
|---|---|
| Full current regression |45/45 PASS after the functional retry fix; later changes were scoped presentation/tests/docs only; private/phase26/final-current-tests.log. No skips. |
| Lint / typecheck / default build |PASS; default-build-final.log. Default build was completed before restoring isolated synthetic preview. |
| Native PostgreSQL17 |22/22 PASS; private/native-drills/mx4b8cfz/evidence.json. Fresh synthetic DBs, encryption/restore,010-016 preservation, independent transaction/row waits/replay/quota/reconciliation. No restored real DB used for tests. |
| Actual current mobile/desktop Light/Dark |80 route/theme axe scans plus filled amount screenshots; final timestamps/result in refined/evidence.json. Thirteen widths320-1920,200%text/reflow, sticky actions in keyboard-sized viewport, System/OS/reduced motion,44px chart targets/privacy/drilldown. Final refreshed80-variant capture PASS, zero axe violations and no runtime errors. |
| Actual error/read states |3/3 PASS; refined/state-evidence.json. Partial balances unavailable rather than zero; cleared-fault retry keeps month/hash; single and zero-category periods. No financial writes. |
| Financial UI edges |4 scoped checks PASS, financial-edge-browser.json: four101-paise split methods, non-owner payer, separate debts/explicit netting/partial repayment/overpay rejection/max amount/long text. Replacement3/3 PASS: before/after/source void/stale concurrent edit/explicit category choice. Resumed selector cases are recorded, not claimed as uninterrupted runs. |
| Existing broader browser |Comprehensive72axe/16gates; Stage3/4; SPA8 PASS incl lost-response exactly-once correction, record switching, discard/focus, auth/logout/expiry. These scopes are retained; not labelled fresh hosted tests. |
| PWA |4/4 browser checks PASS: real timed route skeleton, manifest/assets, actual waiting-worker activation/reload with source restored, public-only offline cache/no private writes. Physical install/splash pending. |
| Independent review |No unresolved demonstrated mandatory source/material visual findings in inspected scope. Reviewer personally ran targeted/1000 geometry distributions/24 currency reflow plus final182 theme/width/value cases/security audit; other test evidence inspected, not independently rerun. Final read-only retry source recheck passed. |
| Dependency/security |npm audit0; compatible dev cross-spawn7.1.2. Source/history/configured-secret/personal-email/nonempty23-client-bundle audit PASS; Final staged source/history audit PASS:213 tracked files and23 real client bundles, configured-secret/personal-email/ignore checks clean; final documentation receives the same audit before commit. Heuristics do not prove absence of all secrets. |
| Performance |Local390px4xCPU/150ms/1.6Mbps: HomeLCP1460ms,CLS0.00111; Insights1284ms,0. Not Lighthouse or physical phone. |

Earlier locator/hidden Next Activity/native-required validation assumptions, fixture seed mistakes, sandbox EPERM, the retry failure and failed reflow attempts are preserved as history and are not labelled successful runs. No unresolved demonstrated application bug remains after the verified retry fix; owner/device and release gates remain.

## Files, fixtures, migrations and preview

Presentation: src/app/stash-polish.css, components/stash/{charts,avatar,composer,category-icon,preferences}, domain/bubble-layout.ts and existing route compositions. Recovery fix: src/app/error.tsx. Verification: scripts/stash-{polish,pwa-state,financial-edge,replacement,state}-browser.mjs, stash-mobile-measure.mjs, stash-review-gallery.mjs and scripts/local-smoke.mjs. Documentation: plan/progress/matrix/independent audit/release, docs/{SETUP,CHECKLIST,USER_GUIDE}. Review gallery and test data stay private/Git-ignored.

014 (owner reads/appearance/recovery14),015 (private reviews/cancel identities/atomic personal correction),016 (catalog/Other protection) created in prior implementation and verified ONLY locally.001-013 unchanged; no new polish migration. Logical format14 restores13; ephemeral reviews excluded, permanent replay/quota retained. Old binaries accepting13 may need compatible recovery/export code on rollback; see release document.

Open **http://127.0.0.1:3101/session** (then app127.0.0.1:3100). Both loopback only. Current fixture contains ordinary synthetic people/groups/varied-date spending and debts, last completed month2026-11; no technical regression rows. The separate --phase26-fixtures mode is for financial write tests only. Local session lasts24h; restart resets disposable local data.

```powershell
node --disable-warning=ExperimentalWarning --experimental-strip-types scripts/local-smoke.mjs --serve --visual-fixtures
```

Wait for Visual preview ready. New source requires a rebuild; --skip-build only reuses an unchanged marked synthetic build. Never preview with hosted credentials or expose ports. Screenshot gallery: private/phase26/refined/index.html, gallery-manifest.json; actual short recording: recordings/glass-privacy-theme.webm; artwork copied from actual public assets. Main screens have their capture-run timestamp; supplementary PWA/state/performance evidence has separate timestamps. No concept image is presented as implementation.

## Exact next steps and blockers

1. **Owner visual review**: open session and local gallery; review every primary/secondary route in Light/Dark, artwork/bubble layout and actual recording. Collect refinement feedback before major further changes. No engineering decision blocks the local preview.
2. **Manual device/AT checks**: follow release document. Physical Android installation/standalone/splash/rotation/keyboard/back and real Narrator/NVDA/TalkBack operation are unverified; axe/accessibility snapshots are not equivalents. These two strict composite rows remain partial.
3. Scope any later edits, rerun affected tests and obtain independent recheck. Source/screen audit currently has no mandatory unresolved finding. Keep local commits clean; never infer production permission.
4. **Separate release approval required**: current production/main/schema/free-project drift checks; fresh encrypted SSL backup/isolated restore and014-016 upgrade with original fingerprints; secure archive/key separate off-device confirmation; authorized non-forced push/migration/deployment; actual hosted dashboard/Telegram/scheduler/quota/export smoke and safe synthetic cleanup. Preserve real records/quota/replay. No production acceptance document until this occurs.
5. Phase3 remains unstarted.

## Historical checkpoints (superseded by current status above)

### Previous checkpoint record

Updated December 1, 2026 (Asia/Kolkata). **PAUSED AT OWNER REVIEW CHECKPOINT. Local preview remains running. No production release authorized.**

## Visual refinement pass — RESUMED by owner

Owner reviewed screenshots and authorized a dedicated polish pass (attachment1a91a494): organic accurate glass bubbles, richer compact dashboard, semantic colours, People/forms/secondary polish, remaining local verification and realistic visual fixtures separated from technical regressions. No rebuild, production action, Gemini change or Phase3. Baseline clean checkpoint e8c2bda. Current next steps: implement scoped presentation improvements, validate packing geometry and all affected UI, run regression/native/default build/audits, capture every route/theme plus recordings, update matrix and stop at owner visual/independent-audit checkpoint. Record significant steps here continuously.

First refinement checkpoint: new deterministic tangent-packed organic bubble layout with a shared area scale and ranked fallback for tiny categories; targeted geometry PASS1/1 (nonoverlap/bounds/ratios). Original financial arithmetic unchanged. Added scoped stash-polish.css, layered blue hero, semantic quick/category colours, initials, compact lists, centred desktop dialogs/sticky action areas, category search and progressive optional notes/quota disclosure. Lint/types PASS before final fixture start. New --visual-fixtures mode seeds only ordinary synthetic names/descriptions/varied dates/groups/debts and fake4/10 usage; no regression rows or smoke writes in visual mode. Initial seed validation found missing alias ID and unsupported group icon; corrected locally, no production impact. Current built visual preview44306 starting; actual screenshot review pending. Full/native verification running. Independent reviewer re-engaged for this pass.

Refinement verification: full current regression45/45 PASS without sandbox file-read interference (earlier run had EPERM reading unchanged zod locale; affected Telegram2/2 separately passed). Native22/22 PASS, fresh synthetic evidence mx4b8cfz. Independent2/2 targeted +1000 deterministic geometry distributions PASS and visual fixture reconciliation. Actual first screenshots inspected; remediated pale amount entry, end-date label collision, medium bubble contrast and sub44px targets (decorative proportional circles plus44px ranked drilldowns). Post-fix screenshots refreshed under private/phase26/polish. Expanded80-variant axe run initially found one avatar4.48:1 contrast; corrected to semantic text token. Form navigation test needed deliberate beforeunload acceptance after typing; script fixed. No production action/provider call. Need fresh current build/complete scans, financial edge/PWA/default artifact gates and final independent capture recheck before checkpoint.

Second visual checkpoint:80 current route/theme axe variants PASS (zero violations), but full responsive gate found320px People tab min-content width and independent visual review found desktop hero cash overlap. Both corrected; a fresh build is running. Actual short chart/privacy/theme WebM saved. Critical dev cross-spawn advisory GHSA-ghv9-86vm-4v8m verified against maintainer/GitHub advisory; compatible npm audit fix --ignore-scripts updated7.0.6→7.1.2, zero vulnerabilities afterward. No force/major upgrade. New test scripts cover real visual80/zoom/recordings, financial four-method/netting/overpay UI, and authenticated fixture latency/PWA real update. Final-source/browser/asset audit still pending; no release-ready claim yet.

Runtime checkpoint: refined evidence06:44:19 PASS80axe/nine widths/200%text/keyboard viewport/organic chart privacy, no runtime errors. Actual PWA4/4 gates PASS including real route skeleton and confirmed waiting-worker activation, source restored. Actual technical UI four split methods/101paise/non-owner payer, both loan directions, explicit netting, partial repayment/overpay rejection and max9999999999.99/long description500-note PASS. Shared replacement3/3 PASS: before-after/void lineage, concurrent note stale/no write, archived category native-required choice. Stage3/4 and SPA8 regressions PASS after refinement. A medium12/13-character money reflow gap was independently found; all money now wraps within constrained cards; independent isolated24 value/viewport cases PASS. This is presentation only. Default build and23-bundle audit PASS before that final CSS fix; rerunning default/current artifact gate next, then restore clean visual fixture/screenshots. Technical/visual fixtures remained separate. Final full45/45 regression, native22/22, zero dependency audit retained; last lint/types checks passed (test-only unused variable removed). No production actions.

## Current state and safety

All major Stash screens and core workflows are implemented locally. The owner returned and requested a pause before further major implementation, visual review and a concise status. Do not resume major work until the owner has reviewed this checkpoint. No production push/merge/migration/deployment/data/webhook/environment changes, provider requests, billing or Phase3 work occurred.

Branch `codex/phase-2-6`; implementation checkpoint `263e15f`, preceded by `1328799`, `73cd590`, `3e15276`. Additional reviewed fixes, scripts, audit/release/user documentation are being saved in the owner-review checkpoint commit. Use `git log -1` for its final identity; no push is authorized.

Gemini production policy unchanged: explicit `/ai`, gemini-3.5-flash-lite, Free only, exactly10/day and minimum15seconds, Los Angeles reset shown in IST. Isolated preview deliberately has AI paused (cap0), fake owner/credentials and loopback-only services. Production has real usage; never repeat the historical clean-start reset or use restored real databases for preview tests.

## Requirement-based progress

**42/63 groups fully locally verified =67%**,17 partial groups counted zero, four owner/release gates waiting or unauthorized. This measures strict acceptance evidence, not coding hours; all principal pages exist. See the reconciled requirements matrix for exact IDs. Partial composite requirements remain partial when only some of their cases have evidence.

| Stage | Status at pause |
|---|---|
| 0 baseline | Complete locally: specification/references/source/Git inventory, original37-test baseline and read-only production metadata |
| 1 foundations | Implemented/verified locally: original artwork, tokens, shell, themes, core responsive layout; owner visual approval pending |
| 2 Home/history | Implemented/verified core: totals/filter/detail/search/privacy; complete edge/state matrix still partial |
| 3 entry/review | Implemented; actual personal/shared/lend/receive/cancel/duplicate/rounding/replay verified; expanded new-UI four-method/payer/replacement/net browser cases pending |
| 4 People/groups | Implemented and core verified: directory/pagination/detail/open debts/aliases/group membership and metadata, safe creations and record switches |
| 5 Insights | Implemented/core verified: glass bubbles/donut/ranks/daily/cumulative/calendar/year/trends/cash/group/filtered CSV; long/zero/single/many-category/zoom matrix and mobile performance remain partial |
| 6 Settings/catalog/docs | Implemented/core verified: privacy/theme/quota/export/category/learning/help/searchable Telegram guide/parser shorthand; final documentation reconciliation/signoff pending |
| 7 PWA/accessibility/motion | Implemented and extensively checked; update activation, installed/physical-device experience, full motion/zoom/screen-reader review pending |
| 8 final regression/audit | Source+visual independent review completed, mandatory findings fixed; final-source full regression/default build/nonempty-bundle audit and final independent runtime signoff pending |
| 9 owner/production | Owner review now; release prohibited until separately authorized, fresh backup/restore/off-device retention and hosted acceptance |

## Verified evidence

- Full automated suite44/44 PASS at last full run; later targeted domain/read/web/Insights suites also passed. New personal correction RPC exact replay/changed-patch regressions passed. Full final-source rerun remains pending, not assumed.
- Latest native22/22 PASS: `private/native-drills/mx49iz6u/evidence.json`. Fresh synthetic PG17 databases only. Encrypted public dump/decrypt/restore, original fingerprints/quota preservation through010–016, independent quota/duplicate/repayment/cancel/correction races and real contact/group row waits, role denials and reconciliation.
- Built synthetic Next production build + HTTP PASS; actual Stage3/4 Chromium PASS (26contacts,21debts, group member26, exact saved Me34/33/33, cancel no orphan, alias save/search).
- Current comprehensive browser `private/phase26/comprehensive-browser.json`,2026-12-01T05:47:50.714Z:72 mobile/desktop Light/Dark axe variants, zero violations;16 functional gates; nine widths320–1920; System/OS/reload/reduced motion, filters, real previous-month calendar fetch, positive dense bars, correction review, privacy, PWA public cache/offline, logout/Back and expiry. No runtime errors or remaining failure key. Selector-resume continued the same unchanged build after hidden Next Activity ambiguity; earlier attempts are not called passing runs.
- SPA `private/phase26/spa-browser.json`,05:46:20.446Z:8 gates PASS including metadata error retention, multi-form Back/Forward single prompt, A→B contact/group state reset, disabled saved creations, committed-but-lost personal correction retry (one revision), month synchronization and modal focus/Escape.
- Lint/types and synthetic builds passed before latest minor visual/test changes; final-source gate pending. Last dependency audit reported0 across all dependencies. Source/history audit before263e15f passed198 tracked files/416 reachable objects; final working-source and nonempty client artifact gate pending.
- Independent reviewer personally ran targeted5/5, later web1/1 and Insights1/1, reproduced mixed80=group50+unassigned30, cancellation recovery and stale replacement fixes, inspected native22 evidence (did not rerun native), all72 route/Add screenshots plus state supplements/artwork/reference boards. No unresolved demonstrated mandatory source/visual finding. Final runtime/commit signoff remains separate.

## Fixes since the previous implementation checkpoint

Correct participant order/hydration and archived selection, permanent cancellation/expiry replay tombstones, authoritative label/group/balance and loaded replacement-version guards, group/unassigned allocation cash, leap-year comparisons, zero-month cumulative carry, selected-range calendar fetch, dense-year geometry, stable ID-based/curated chart colours, searchable/hydrated history filters, context-preserving detail links and ledger-change page reset, payer/contact/group details and all-time open debts, explicit owner obligations in split review, retained correction/metadata drafts and safe lost-response replay, record-keyed forms and shared multi-form Back/Forward guard. Visual audit fixed tall/stretched history filters and zero-width dense bars. Local fixture adapter corrected UUID-array encoding; this was not a production bug.

## Migrations and recovery

Created014 Stash reads/appearance/recovery14,015 private web reviews/cancel tombstones/atomic personal edit/cleanup,016 owner catalog/Other protection. All local only;001–013 unchanged. Schema14 reads schema13 logical backups; native recovery/drills passed. Ephemeral reviews excluded from logical exports; permanent closed identities and quota retained. Old application binaries accepting only schema13 may need the compatible recovery/export code on rollback; see release document. No production backup/restore or migration is authorized at this checkpoint.

## Preview and files

Reuse running fixture session36792, app127.0.0.1:3100 and synthetic auth127.0.0.1:3101. Open `http://127.0.0.1:3101/session`, then November2026 Home for richer sample charts. Synthetic session expires24hours after startup; restarts recreate disposable data. Owner review data (Alex/Sam/Riya, Flatmates, purchases/loan/borrow/partial repayment) was seeded only through loopback canonical RPCs and reconciled. No production records copied. Existing low-value edge fixtures remain identifiable.

- Historical gallery/screenshots: `private/phase26/owner-review/index.html` and manifest; all actual built screens. Loading examples explicitly render the actual Loading source in isolation, not a proven timed route transition. Other screenshots are actual live preview routes.
- Existing full matrix/screens: `private/phase26/screenshots/final-*`.
- Source: `src/app`, `src/components/stash`, `src/domain/{stash,insights,web-entry,command-guide}.ts`, `src/server/stash*`,public Stash artwork/SW, new migrations and tests.
- Docs: requirements matrix, independent/interim audits, `PHASE_2_6_RELEASE.md`, `docs/USER_GUIDE.md` local section16. Reference boards and all private evidence remain ignored.

## Exact resume steps — only after owner review

1. Collect owner visual feedback on desktop/mobile/themes, artwork and all secondary/financial/state screens. Do not redesign or deploy before feedback.
2. Finish pending local evidence: all four split methods/payer/replacement/net UI edge cases, long/max values/zoom/basic screen reader/all loading/error/partial states, PWA update/install/standalone; refine mandatory motion details if review requires them. Physical Android is separate from headless Chromium.
3. Run final current-source full tests, lint, types, default production build, dependency audit and staged source/history/nonempty public client artifact audit. Default build requires stopping preview; restore the synthetic preview afterward. No test may connect to production or call Gemini.
4. Reconcile final matrix/docs and request independent final-commit/runtime-evidence recheck. Commit reviewed local checkpoints, clean tree; no push.
5. After separate release approval only: current-production read-only drift/free binding check; fresh encrypted backup and isolated restored-copy upgrade/preservation; owner separate off-device archive/key confirmation; explicit non-forced push/014–016/deploy/hosted-smoke/cleanup authorization. Never restore over production or reset real ledger/quota. Do not create production acceptance until actually tested.

Final state verification found a genuine recovery defect: error-boundary reset reused a failed server payload after the isolated read fault cleared. Changed Try again to reload the current read-only URL, preserving filters and requesting a fresh server response. Final default build, lint/types/full suite and actual state/screenshot reruns are in progress; this fix is not yet called verified. No production action.

Final retry fix VERIFIED on rebuilt synthetic preview: cleared fault + Try again reload passes while preserving explicit month query and calendar hash; actual partial fetch, single-category and zero-spending states PASS3/3. Final default build PASS; lint/type/full suite PASS45/45. Final80 route/theme screenshots/axe refresh is running. Independent retry source review found no mandatory issue.

Final visual recheck caught normal Home balance decimals wrapping after broad rare-value reflow. Scoped container-relative sizing now targets only Home balance summaries while keeping maximum-value wrapping. Added actual normal-value one-line browser assertions; independent reviewer identified the same issue. Rebuilt screenshots and currency recheck pending; do not close this finding yet.

Intermediate-width follow-up reproduced the old two-card side grid squeezing People at1024-1250 and a font-floor issue at1280. Scoped side grid now uses one card per row, balance cells auto-stack when narrow while retaining16px minimum financial text. Candidate styles passed12 actual-page width checks before rebuild; this injected-style result is not called built evidence. Added permanent intermediate-width/ordinary-decimal assertions. Final build/captures pending again.

Final rebuilt checkpoint:80 route/theme axe scans PASS with zero violations/no runtime errors; all13 widths including1024/1100/1200/1250/1280/1366 pass ordinary one-line balance assertions, additional intermediate desktop captures saved. Final actual state3/3 and default build PASS. Independent source/isolated layouts PASS182; final built visual evidence sent for independent closure. Gallery regenerated from actual final captures; no further app source changes planned. Final staged audit already passed213files/23client bundles and will rerun after documentation reconciliation.

Final main capture timestamp (UTC): 2026-12-01T11:37:01.555Z. Actual main capture contains91 images (80 route/theme variants, four filled amounts and seven interaction/intermediate states); combined gallery98 actual screenshots plus8 shipped artwork assets and one named short interaction recording. Final lint PASS. Running preview remains loopback-only on3100/3101.

Independent final closure received: reviewer directly reopened final Home1024/1280/1366Dark and1440Light/Dark, confirmed readable complete balances and read the final13-width/80axe/state3 artifacts. No unresolved demonstrated mandatory source/material visual finding remains in the reviewed source snapshot, now saved as c714c2a. Own182 isolated renders and inspected implementation runs are distinguished in audit. Only owner/device/AT/production gates remain. This completed local checkpoint contains no further application edits.

Mobile implementation checkpoint: additive local017 now prepares every personal expense without posting, with finish-time duplicate recheck under canonical locks and explicit duplicate-ID acknowledgement (lost warning retry is not consent). New readiness/domain and DB confirmation tests PASS4/4. Independent review caught and informed this race fix. Composer now has clear readiness reasons/touched errors, retained focused review, success summary/Undo link into existing guarded reversal, single-debt payment/full-outstanding shortcuts, explicit multi-debt/net allocations, request-generation contact guards and refreshed stale balances. Optional category/participant/note/coverage details collapse on mobile; Desktop compositions retained. Shared viewport/body locking and mobile-specific CSS/Profile/Insights disclosure implemented; actual built browser/native/desktop regression still pending. No production changes; no physical adb/device access found.

Mobile verification: full48/48 PASS, types/default build/lint PASS at first mobile snapshot; native23/23 PASS fresh synthetic PG17 mx4oxp82 including migration017 and independent concurrent personal confirmations. Initial native attempt lacked initialized category fixture (harness issue), corrected; local secure PG startup required normal crash recovery before ready. Browser Add anchoring/lock and personal review/edit/no-write/confirmed save pass; Undo assertion needed awaiting real redirect and checking revision action rather than export array order. End-to-end remaining stages still pending. Legacy Home ?add=personal now redirects to guarded Composer; HTTP smoke uses guarded RPC plus browser proof for actual server actions, no alternate immediate-save UI. Source changed after initial build; fresh technical rebuild follows.
