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
| 5 insights/reports/calendar | IMPLEMENTED / BROWSER PENDING | Deterministic charts/reports/calendar/filter CSV; targeted dates/geometry/read tests pass |
| 6 settings/catalog/parser/docs | IMPLEMENTED / VERIFICATION PENDING | Settings/catalog/help/export/parser implemented; final guides still pending |
| 7 PWA/motion/responsive/accessibility | IN PROGRESS | New offline/update/install/session/logout protections; axe/browser/polish gates pending |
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

### Latest working checkpoint (supersedes older next-step text below)

Independent final source pass: all demonstrated financial/security issues remediated; independent5/5 targeted suites and direct mixed80=group50+unassigned30 / stale replacement reproductions passed. Last source requirement (stable category chart colours) fixed using category IDs/curated metadata, with a rank-reversal unit regression. Owner visual approval and hosted release remain unverified/unapproved. Current-source follow-up verification and logical checkpoint commit are underway; final SPA guard/record-switch/metadata/lost-response browser tests must pass before local verification is marked complete.

Current continuation evidence: native PG17 PASS20/20 (fresh synthetic databases; `private/native-drills/mx48zsv6/evidence.json`), full44/44 tests and lint/types PASS before the latest retained-form refinements. Built synthetic HTTP and Stage3+Stage4 browsers PASS including group member26, debt pagination and Me34/33/33. Comprehensive browser captured44 route/theme variants and passed nine widths, OS System theme, reduced motion, history search context, yearly density and past leap-day calendar. Two axe findings (calendar link contrast and report-table keyboard scroll) fixed; fresh scan pending. More audit fixes: shared navigation guard handles multiple dirty forms and forward/back direction; version-bound personal edit RPC now recovers committed lost responses before stale checks (targeted web suite PASS1/1); metadata failures retain input inline and saved forms require explicit reload before a new action; record-keyed detail/composer controls prevent SPA state reuse across records. New personal RPC native regression added; final native22 run pending. Existing preview94308 is stale vs these last refinements. No production action, paid service or provider call.

December 1 continuation: all current work remains LOCAL ONLY. Independent comprehensive source/requirements review completed and reported concrete mandatory gaps; final acceptance awaits fresh evidence/recheck. Fixed mixed group/unassigned settlement allocation, leap-year prior periods, zero-month cumulative carry, selected day/custom calendar month, dense chart geometry/bucketing, detail payer/contact/group names, full searchable history filters, context-preserving detail links, version-bound replacement Prepare, retained/reviewed personal corrections and explicit shared-obligation review. Added focused read/web/date/geometry regressions (latest targeted3/3 PASS); original44-test final rerun pending. Legacy shared edit link now redirects to the guarded Composer, and its unsafe direct replacement action is refused. Added ledger-change fingerprint/reset for stable history pagination; native independent-session and browser gates pending. New generic discard guards cover client links/back and metadata drafts; browser regression pending. Current fixture session78236 is STALE and must be stopped/rebuilt. New native tests will reuse ONLY fresh synthetic databases, never restored production data. Agent remains available for final recheck without paid credits.

- Last local commit `1328799`; later stages are uncommitted. No push/deploy/production writes.
- Core Home/Transactions/People and universal Composer are implemented. Extended actual browser passed with26 contacts/21 extra debts and exact persisted Me34/33/33. Independent interim auditor rechecked owner/group/cancel recovery/stale fixes; final comprehensive review is still pending.
- Stage4 browser reached large-group management/privacy. Alias saving exposed an incomplete local fixture: PostgREST metadata writes were missing. Fixture now implements only real-RLS contact/alias POST/PATCH/DELETE; fresh rebuild/retest required.
- Stage5 implemented: category bubbles/donut/ranks, daily/cumulative/annual/category trends, calendar/comparisons/cash/largest/average/group analytics, Reports and private filtered CSV. Group filtering now accounts only for linked settlement allocations and excludes voided cash. New filtered group report RPC prevents unrelated filters being ignored. Browser/axe verification pending.
- Stage6 implemented: profile/theme/privacy/real quota/reset countdown, categories/stable Flat/curated metadata/learning, export/recovery/help/searchable Telegram guide, global search. Parser Food/Flat/alias shorthand tests plus old parser/routing regressions PASS9/9.
- New migration016 protects Other against future archive and adds owner catalog read. Existing records are not rewritten. New migrations014–016 remain LOCAL ONLY. Logical recovery schema14 still uses the original19-table inventory; ephemeral web reviews excluded but terminal request identities are retained immediately.
- Stage7 in progress: PWA original assets, public branded offline shell, install/update controls, session-expiry check, logout cookie clearing/hard navigation and bfcache conceal/reload implemented. Need comprehensive current-source browser/a11y/native/security checks.
- Compatible npm audit fix (no force) and local axe/formatter tooling installed; npm reports0 vulnerabilities across all dependencies.
- Latest tests: isolated read/financial/date/geometry2 PASS; parser/routing9 PASS; earlier read/web/restore4 PASS. Current full-source lint/types had one native-download-anchor lint error; fixed via explicit download attributes. Fresh full checks pending.

1. Finish current source type/lint errors and deterministic report drill-down/filter/empty-state details. Format new source for review.
2. Stop running isolated fixture (last successful session35263, loopback3100/3101), rebuild `scripts/local-smoke.mjs --serve --phase26-fixtures`; it blanks all real environment keys. Run Stage2/3/4 browser scripts against a FRESH fixture (fixed synthetic names are not repeatable without rebuilding DB).
3. Add full all-route Light/Dark/System, responsive, axe, PWA/offline/session/logout, financial edge/browser tests; inspect sanitized screenshots against both local references.
4. Run wholly synthetic native PG17 recovery/concurrency tests for changed paths; never use existing restored real databases.
5. Run full regression/lint/types/default build, dependency + source/history/nonempty bundle audits; fix and rerun affected checks.
6. Update matrix, USER_GUIDE, SETUP, PHASE_2_6_RELEASE, audit handoff and evidence. Request final fresh comprehensive audit from available `phase26_independent_audit` subagent; resolve mandatory findings.
7. Commit logical verified checkpoints, leave clean working tree and working synthetic preview for owner. STOP before production approval; Phase3 remains unstarted.

1. Record current verified UI/review/People-core checkpoint after source audit (local commit only).
2. Rebuild fixture using `scripts/local-smoke.mjs --serve --phase26-fixtures`; run `stash-stage3-browser.mjs` for 21+ debt / out-of-page group / Me34 rounding assertions, then People browser review.
3. Finish Stage4 group activity/settlement detail and filters, then full Stage5 Insights, Stage6 settings/catalog/parser, Stage7 PWA/motion/a11y. Many nav destinations are intentionally still PENDING; do not claim complete.
4. Fix seven moderate transitive development advisories with compatible lockfile updates; production audit remains0.
5. Run full/native/browser/security audits and final independent review, prepare owner preview and STOP before production authorization checkpoint.
