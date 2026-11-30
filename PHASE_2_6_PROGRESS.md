# Stash — Phase 2.6 implementation progress

Updated November 30, 2026 (Asia/Kolkata). **LOCAL IMPLEMENTATION IN PROGRESS. Production release NOT authorized.**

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
| 2 home/history/details/privacy | PENDING | Exact canonical totals, bounded authenticated reads |
| 3 universal entry/reviews | PENDING | All methods, allocations, stale/idempotency/error behavior |
| 4 people/groups | PENDING | Reliable existing group links, no historical inference |
| 5 insights/reports/calendar | PENDING | Every chart, exact totals, dates, accessible alternatives |
| 6 settings/catalog/parser/docs | PENDING | Stable IDs, aliases/learning, exact-category shorthand |
| 7 PWA/motion/responsive/accessibility | PENDING | All states/themes/widths; physical device separate |
| 8 regression/security/recovery/review | PENDING | Native synthetic DB, HTTP/browser, audits, independent review |
| 9 owner preview / production | APPROVAL CHECKPOINT | No production actions authorized |

## Files and commits

- User inputs: `PHASE_2_6_IMPLEMENTATION_PLAN.md`, `stash-design-references/mobile-light.png`, `stash-design-references/desktop-light.png`.
- Tracking: this document and `PHASE_2_6_REQUIREMENTS_MATRIX.md` created before feature implementation.
- Phase 2.6 commits: none yet. Add verified logical checkpoints here.
- Migrations created/applied: none yet. Existing 001–013 must not be reapplied to production.
- Modified foundation files: package/lock, gitignore, globals/layout/login/loading/manifest/proxy/button; new `src/components/stash/{shell,preferences}.tsx`; original `public/stash-*`; `scripts/{stash-assets,stash-browser,phase26-readonly-preflight}.mjs`.
- Reference PNGs are intentionally Git-ignored: supplied concepts include personal imagery/IDs. Local reference files are preserved and remain available for comparison; none goes in public bundles.

## Tests

- `npm test`: PASS 37/37 baseline, no failures/skips.
- Baseline lint/typecheck/default production build: PASS. New code was also included in the isolated fixture production build; later changes require fresh checks.
- Existing isolated HTTP fixture: PASS (auth denial, owner notes/search/export, actual personal save, category rename/archive replacement and exact shares).
- Stage 1 Chromium: PASS eight widths 320/360/390/412/768/1024/1280/1440, no overflow/JS errors, light login, sidebar/mobile nav, modal/Escape, dark persistence. Evidence/screenshots under ignored `private/phase26/`; inspected light login/mobile Add and generated icon/maskable artwork.
- Targeted foundation lint: no errors, two image warnings subsequently fixed using unoptimized local Next Image. Fresh current lint/types pending.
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

1. Finish current foundation lint/types/source audit and commit verified Stage 0/1 checkpoint.
2. Stop/rebuild the isolated fixture when source changes; it currently serves Stage 1 on loopback3100/3101 (Ctrl+C session).
3. Stage 2: additive bounded unified read/analytics RPCs, Home/history/details/privacy using canonical financial values. No writes to production.
4. Continue stages 3–8 in order, recording targeted tests and frequent verified commits.
5. Stop only at independent-review/owner-preview/production approval checkpoint; do not deploy.
