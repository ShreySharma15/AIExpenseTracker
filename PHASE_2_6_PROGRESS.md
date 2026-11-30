# Stash — Phase 2.6 implementation progress

Updated December 1, 2026 (Asia/Kolkata). **LOCAL IMPLEMENTATION IN PROGRESS. Production release NOT authorized.**

## Safety and resume contract

- Branch: `codex/phase-2-6`, based on `1d8a51b` (completed clean-start documentation); fetched production main remains `cd84ac9`.
- Production has resumed real usage. Never repeat the clean-start reset, clear quota, restore over production, or use real data in screenshots/fixtures.
- No push/merge, production migration, environment/webhook change, deployment or hosted financial test is authorized. Stage 9 requires separate approval, new backup/restore and independent/owner review.
- Gemini unchanged: explicit `/ai`, `gemini-3.5-flash-lite`, Free tier only, 10 accepted requests/day, minimum 15 seconds. No provider calls needed for UI development.
- Local preview must override ALL hosted credentials; use only disposable synthetic databases. Existing restored production databases in `private/` are NOT preview fixtures.

## Current state

Stage 0 baseline established; Stage 1 foundation implemented and visually inspected. Full master plan and both visual references inspected. Remote fetched without writes. One TLS-verified read-only production metadata transaction confirmed Phase 2.5 schema, real usage and Flat; private counts remain in `private/phase26/baseline-metadata.json`. Public unauthenticated dashboard redirects to login. No production mutations/provider calls. New shell, theme/privacy primitives, login, skeleton, semantic blue tokens, original SVG/PNG artwork and protected route matchers added. Financial pages still use existing UI until Stage 2 onward; no claim of complete redesign.

## Stages

| Stage | Status | Evidence / next gate |
|---|---|---|
| 0 baseline/inventory | VERIFIED baseline | 37 tests; baseline lint/types/build; fetched main; read-only source metadata |
| 1 design/assets/shell/themes | FOUNDATION VERIFIED | Actual synthetic Chromium screenshots compared with references; final secondary screens/PWA polish pending |
| 2 home/history/details/privacy | CORE IMPLEMENTED / VERIFIED | Built HTTP + actual Chromium privacy/search/detail; full secondary/state polish remains |
| 3 universal entry/reviews | CORE VERIFIED / EDGE TESTS PENDING | Actual synthetic personal/duplicate/cancel/shared/lend/explicit repayment UI passed; larger pagination/rounding/native gates pending |
| 4 people/groups | CORE IMPLEMENTED / VERIFICATION PENDING | Bounded contacts/groups, detail, balances, membership, aliases, metadata and legacy replacement compatibility |
| 5 insights/reports/calendar | PENDING | Every chart, exact totals, dates, accessible alternatives |
| 6 settings/catalog/parser/docs | PENDING | Stable IDs, aliases/learning, exact-category shorthand |
| 7 PWA/motion/responsive/accessibility | PENDING | All states/themes/widths; physical device separate |
| 8 regression/security/recovery/review | PENDING | Native synthetic DB, HTTP/browser, audits, independent review |
| 9 owner preview / production | APPROVAL CHECKPOINT | No production actions authorized |

## Files and commits

- User inputs: `PHASE_2_6_IMPLEMENTATION_PLAN.md`, `stash-design-references/mobile-light.png`, `stash-design-references/desktop-light.png`.
- Tracking: this document and `PHASE_2_6_REQUIREMENTS_MATRIX.md` created before feature implementation.
- Phase 2.6 checkpoint: `3e15276` foundations/source audit/visual fixture (LOCAL ONLY, not pushed).
- Verified backend checkpoint: `73cd590` owner-scoped reads/metadata/recovery compatibility (LOCAL ONLY).
- Migration created: `202611300014_stash_reads_metadata.sql`, LOCAL disposable PGlite only. Adds bounded canonical history/report/detail/group reads plus nullable curated icon/color columns and audited idempotent metadata updates; no financial/quota/replay rewriting. Logical export schema14 accepts/restores schema13. Existing 001–013 unchanged; no production migration applied.
- Migration015 created locally: owner-only ephemeral web reviews, authoritative stale guard, five-minute recent duplicate warning, permanent cancel/save replay safety, atomic one-time contact creation and service-only cleanup. All financial posting still calls existing canonical RPCs. NO production application.
- Modified foundation files: package/lock, gitignore, globals/layout/login/loading/manifest/proxy/button; new `src/components/stash/{shell,preferences}.tsx`; original `public/stash-*`; `scripts/{stash-assets,stash-browser,phase26-readonly-preflight}.mjs`.
- Reference PNGs are intentionally Git-ignored: supplied concepts include personal imagery/IDs. Local reference files are preserved and remain available for comparison; none goes in public bundles.

## Tests

- `npm test`: PASS 37/37 baseline, no failures/skips.
- Baseline lint/typecheck/default production build: PASS. New code was also included in the isolated fixture production build; later changes require fresh checks.
- Existing isolated HTTP fixture: PASS (auth denial, owner notes/search/export, actual personal save, category rename/archive replacement and exact shares).
- Stage 1 Chromium: PASS eight widths 320/360/390/412/768/1024/1280/1440, no overflow/JS errors, light login, sidebar/mobile nav, modal/Escape, dark persistence. Evidence/screenshots under ignored `private/phase26/`; inspected light login/mobile Add and generated icon/maskable artwork.
- Current foundation lint/types: PASS after local Next Image fix. Stage2 typecheck PASS before the latest page additions; fresh checks pending.
- Stage2 database/recovery targeted run: PASS 3/3 (canonical all-row totals despite pagination, 101-paise split, group excludes unrelated debt, metadata replay/conflict/invalid icon, anonymous/cross-owner denial and recovery v13/v14).
- Stage2 HTTP fixture initially failed because the old Home assertion expected an always-visible expense form. Updated fixture follows the actual Add entry and dedicated history; actual server-action write and archived replacement assertions retained. Rebuild/retest RUNNING.
- Stage2 rebuilt HTTP: PASS after selector correction. Actual Chromium: PASS eight Home widths, amount privacy removes DOM/a11y values and persists reload, deterministic debounced note search, details, Light/Dark; screenshots inspected. Visual fixes then made for three-column desktop, compact mobile, all-calendar-day bars and complete filtered daily subtotals (fresh screenshots pending).
- Recovery compatibility: PASS actual isolated restore of a v13 export without new metadata columns into current schema. Strict comparison permits only the new default-null icon/color fields; amounts/history remain exact. New v14 export/restore passes existing recovery tests.
- Reporting boundary unit + expanded read/recovery tests: PASS 2/2 latest targeted run; scoped lint and TypeScript PASS.
- Web review database tests: PASS 1/1 cancellation/replay, distinct duplicate warning, Save anyway once, no orphan one-time contact, stale rename, owner/anonymous denial, expiry and reconciliation. Native independent-session verification of these NEW paths is still PENDING.
- Independent Stage3 interim review was explicitly authorized and performed by a fresh subagent. Five concrete findings/remediations are recorded in `PHASE_2_6_INTERIM_AUDIT.md`; source/domain fixes independently rechecked for participant order/hydration. Final all-screen review is NOT complete.
- Browser Stage3 first attempts failed due to hidden Next Activity DOM and note accessible-name selector; fixed selectors/label and modal cleanup. NO Stage3 browser success claimed yet. Rebuild after financial-order/dependency fixes is required.
- Current uncommitted implementation: Home/history/detail/components and Stage3 Composer/Add actions/directory API/migration015/tests; metadata read014 expanded with bounded group/contact directories. Source014 is still unapplied in production and can be refined safely in local disposable fixtures.
- Latest targeted suite PASS 4/4: reporting boundaries, all split methods/submission order, bounded read/recovery and web cancellation/stale/auth protection. Actual schema13/v14 restore and terminal replay tests passed. TypeScript/scoped lint PASS.
- Actual Stage3 synthetic browser PASS: immediate personal save, distinct duplicate warning→Cancel creates no second entry, shared review/confirm, loan review/confirm, explicit repayment, cancelled one-time contact leaves no contact/event. New extended pagination/Me34 rounding fixture is prepared but NOT yet run.
- Current isolated fixture serves the built Stage3/People core on loopback3100/3101. It needs a fresh rebuild with `--phase26-fixtures` to verify the expanded edge cases and current presentation changes.
- New People implementation: Groups/Contacts/Activity, gross/net display, bounded search/settled/archive directories, per-contact aliases/promote/archive/settle, reliable group debts/totals/charts/membership/appearance and version-preserving compatibility replacement. Full visual/browser acceptance remains pending.
- Production dependency audit: PASS zero advisories. Full npm install reported seven moderate development advisories; full audit investigation pending (no automatic audit fix).
- Previous Phase 2.5 evidence is historical; it does not certify new code.

## Decisions / risks / blockers

- Original editable SVG artwork will be produced locally; no image generation or external tracking/fonts needed.
- Preserve manifest start URL/scope/identity and infrastructure/bot identity.
- Add owner-protected routes to middleware AND validate owner server-side.
- Exact active category/alias match will act as explicit shorthand before learned rules; ambiguous matches will require selection. Existing explicit category and debt/split routing win.
- Global privacy must remove amounts from visible and accessible chart/list labels, not merely blur text.
- `update_running_summary` tool is unavailable; durable repository progress is maintained here.

## Exact next steps

1. Record current verified UI/review/People-core checkpoint after source audit (local commit only).
2. Rebuild fixture using `scripts/local-smoke.mjs --serve --phase26-fixtures`; run `stash-stage3-browser.mjs` for 21+ debt / out-of-page group / Me34 rounding assertions, then People browser review.
3. Finish Stage4 group activity/settlement detail and filters, then full Stage5 Insights, Stage6 settings/catalog/parser, Stage7 PWA/motion/a11y. Many nav destinations are intentionally still PENDING; do not claim complete.
4. Fix seven moderate transitive development advisories with compatible lockfile updates; production audit remains0.
5. Run full/native/browser/security audits and final independent review, prepare owner preview and STOP before production authorization checkpoint.
