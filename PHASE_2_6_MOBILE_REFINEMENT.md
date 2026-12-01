# Stash Phase 2.6 - mobile usability refinement

December 1, 2026. Owner brief66876026 follows personal review: desktop design accepted; installed Android PWA and Telegram are primary. Preserve desktop/backend/accounting. No production changes or Phase3. Earlier visual polish evidence remains historical; this document tracks the new pass separately.

## Requirements and current evidence

| ID | Owner requirement | Current state |
|---|---|---|
| M01 | Individually audit every mobile screen; compact readable layout/progressive disclosure | VERIFIED LOCAL - all23 major mobile routes inspected/captured;96 unique theme/size axe variants; final targeted visual rechecks recorded separately |
| M02 | Bottom-anchored safe-area sheets, internal scroll, keyboard/lock/focus | BROWSER VERIFIED - bottom/dynamic viewport/internal scroll/lock/focus; physical installed Android/IME remains PENDING |
| M03 | Compact five-action one-handed Add menu | VERIFIED LOCAL - compact five-action menu, viewport bottom edge, underlying navigation hidden/inert |
| M04 | Amount/required inputs/default dates/optional disclosure/retained editing | VERIFIED LOCAL - required inputs/default dates/optional disclosure; actual retained Review/Edit values and decimal keyboard hints |
| M05 | Clear disabled/enabled review, touched inline errors, allocation/amount limits | VERIFIED LOCAL - readiness/inline/limits tests; failed pagination recovery and valid Review enablement reproduced and fixed |
| M06 | Enter > Review > Confirm; no early posts; authoritative recheck/idempotency | VERIFIED LOCAL - no early financial posts for all types, authoritative recheck, duplicate acknowledgement/lost-response/idempotency tests |
| M07 | Server-confirmed summary/Done/View/Undo with existing safeguards | VERIFIED LOCAL - server-confirmed summary/Done/View, Undo through existing version/dependency-protected reversal and retained history |
| M08 | Direction/full/partial/multiple/opposite/overpay/zero/stale/net settlement | VERIFIED LOCAL - full/partial/single/multiple/opposite/overpay/zero/stale/net; no silent multi-debt choice/FIFO/netting |
| M09 | Compact Profile sections/privacy switch/quota disclosure/security details | VERIFIED LOCAL - compact grouped Profile, stable-name privacy switch, quota disclosure and retained security/recovery guidance |
| M10 | Navigation/safe area/back/keyboard/portrait/landscape/zoom/offline | BROWSER VERIFIED - six requested phone widths, landscape/coarse pointer, zoom/keyboard-sized viewport and safe offline/update; physical mode pending |
| M11 | Existing blue identity/readable typography/44px targets/no extra motion | VERIFIED LOCAL - blue identity, readable text and44px controls retained, no extra motion or Desktop page redesign |
| M12 | Desktop/backend/paise/Telegram/security/recovery/Gemini preservation | VERIFIED LOCAL -48 regressions/native23/financial4/SPA8/replacement3, Desktop captures inspected; unchanged pinned Gemini/security/recovery/Telegram |
| M13 | Workflow/financial/native/browser/screens/before-after/progress/commits | VERIFIED LOCAL - reproducible scoped tests, actual before/after gallery/progress/matrix/audit/local commits; evidence private/Git-ignored |
| M14 | Stop for owner approval; actual installed Android evidence distinguished | PENDING OWNER/DEVICE - local code complete; actual installed Android/IME/OS splash/TalkBack and owner mobile approval unavailable; no production authorization |

## Screen audit inventory

Home; Transactions; transaction details/corrections; Insights; People groups/contacts/activity; contact detail; group detail; universal Add; personal expense; shared expense; lending; borrowing; receive repayment; pay repayment; explicit netting; Profile/Settings; Categories/learning; Reports; Telegram help; general Help; Export/recovery. All must be captured from the actual built synthetic app. Review/success/error/empty/keyboard states are supplements, not mockups.

Source changes reduce repeated large cards/gaps on mobile, hide global directory chrome while viewing a contact/group, focus transaction details on their own screen while retaining filters for Close, disclose secondary charts and optional form metadata, and reorganize only the mobile Settings composition. Desktop page compositions are retained; common financial confirmation behavior deliberately changes on both sizes.

## Accounting and release dependencies

Additive LOCAL migration017 removes personal Prepare auto-post. Canonical mutation remains in guarded confirmation. The new confirm RPC rechecks recent duplicates under canonical owner locks and requires IDs explicitly displayed in the warning; persisting a warning or retrying after a lost response is not consent. New clients fail closed before personal Prepare when policy2 is unavailable. Legacy three-argument finish can still cancel/replay/save nonduplicates, but duplicate acknowledgement requires reloading the current application. No tables or financial rows deleted, no export format change, no quota change.

Future authorized release requires014 >015 >016 >017 in order after a fresh approved backup/restore/preservation gate. Nothing is applied to production by this pass. Existing original/replay/quota/Telegram/security state must be preserved. There is no new reset endpoint.

## Evidence and honest limitations

- Targeted readiness/confirmation4/4; full48/48; initial mobile types/lint/default build passed.
- Native23/23 at private/native-drills/mx4oxp82/evidence.json, fresh synthetic PostgreSQL17 only, with encrypted restore/preservation through017 and concurrent personal confirm/duplicate/lost-warning coverage. First new native attempt lacked category initialization; corrected fixture before accepted run. Existing secure local cluster required normal startup recovery; production untouched.
- First browser iteration proved actual Add anchor/background lock and personal Review/edit/no-early-write/server success. Failed geometry sampled an active animation; test now waits for stable geometry. Hidden Next Activity nodes require visible-dialog selectors. Undo assertion must await the real redirect and inspect action/version rather than export row order. These failed attempts are not passing final runs.
- Before screenshots: private/phase26/mobile-refinement/before/ copied from actual5011f4e source capture. After screenshots/comparison index and current workflow/axe evidence pending.
- Physical Android installation/standalone/OS splash/real IME/TalkBack cannot be certified by Chromium viewports. Follow the USB-loopback instructions in PHASE_2_6_RELEASE.md when a device is available. Owner approval remains open. No billing, provider calls, production migration/deployment, webhook change or Phase3.

## Final verification scope and findings

Actual workflow14 passed: first Review does not change financial tables; personal details/review/edit/confirmation/Undo; duplicate arriving between prepared drafts requires fresh acknowledgement; all4 split methods; partial/full and opposite directions; explicit netting; zero/overpay restrictions; stale confirmation and retained correction; authoritative80-to70 review after a concurrent20 payment before Prepare; failed503 debt-page read followed by successful retry restores valid Review; delayed previous-contact response ignored; allocation-only dirty-net close declined without losing data; keyboard-sized scrolling. Source scripts preserve earlier failed animation/selector/export-order attempts as harness history, not passing runs.

Independent review found and closed the deferred-confirm duplicate race, stale per-debt review display and sticky pagination error. The expanded320px browser sweep identified activity month-picker overflow; static48-image review then identified Report currency decimal wrapping and stale website Help wording; these are remediated and covered by focused current-build geometry/table/guidance rechecks. No new accounting algorithm was introduced. Existing unchanged96-path baseline is reused intentionally:8 Settings/contact/group rechecks after the semantic/header fixes and6 final Reports/Help rechecks are explicit in after/evidence.json. Broad screenshot count is not mislabelled as a single uninterrupted run or as physical-device testing.

Evidence: private/phase26/mobile-{full-tests,default-build,typecheck,lint,native,workflows,stage3,financial-edge,spa,replacement,state,pwa,screens-final,final-rechecks}.log; native mx4oxp82/evidence.json; private/phase26/mobile-refinement/{workflow-evidence.json,after/evidence.json,after/final-rechecks.json,index.html,gallery-manifest.json}. Before captures are actual5011f4e main screens. After captures use ordinary realistic visual fixtures; workflow supplements use a separate technical fixture. Both are fully synthetic. Final visual preview has no technical regression rows or provider access.

## Exact next steps

1. Open http://127.0.0.1:3101/session (automatic synthetic owner, no password). Review private/phase26/mobile-refinement/index.html and the live Add > Review > Confirm, Settle up and Profile flows. Desktop design remains accepted; owner mobile visual/functional approval is still open.
2. Physical device/assistive-technology gate: use the safe USB-loopback steps in PHASE_2_6_RELEASE.md when an authorized Android device/platform-tools connection is available. Verify installed icon/standalone/splash, rotation, actual IME and Back/discard, safe areas, pinch/font scaling and TalkBack. Browser viewport/touch emulation and axe are not these checks. Actual Narrator/TalkBack operation also remains unverified.
3. Later changes require scoped tests and independent recheck. Keep source checkpoints local and working tree clean. No production/main push or deployment follows automatically.
4. Only after separate explicit production approval: fresh current-state/free binding/drift checks, encrypted backup/isolated restore and original-row preservation through014-017, separate secure off-device archive/key retention, authorized push/migrate/deploy and hosted acceptance/cleanup. Never reset real records, quota or replay state. Phase3 unstarted.

Final source checkpoint b11768c (foundation b2808c1). Final full48/48, native23, workflow14, Stage3 six, financial4, SPA8, replacement3, state3, PWA4, lint/types/default build and dependency0 PASS. Security audit226files/23actualclientbundles passed before source commit; final history/doc audit follows. Final visual96 unique variants have explicit8+6 focused rechecks; original November12000.00/33885.50 cases stay on one line at allsix widths. Independent source/static48-image review closed all mandatory findings. Screenshot-height comparisons (same390px visual fixture) show Profile2331→1308px and Insights5635→2694px; content remains available through disclosure. Physical/AT/owner/production gates above remain open.
