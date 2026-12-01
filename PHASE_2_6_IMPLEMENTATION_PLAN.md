# Stash — Phase 2.6 implementation plan

**Status:** Owner-approved specification; local implementation and refinement completed to review checkpoint. Owner/device and production gates remain open; see the requirements matrix and progress document.
**Baseline:** Live Phase 2.5, including subsequent clean-start and real usage.  
**Purpose:** Master implementation and acceptance specification for Codex. This document does not authorize production changes.

## 1. Objective and authority

Rebrand ExpenseTracker as **Stash**, a premium, mobile-first personal expense tracker with a purpose-built desktop experience. Use the approved blue finance reference for appearance, Money Tracker for compact expense workflows, and Splitwise for contact/group workflows. Do not clone their branding or introduce banking, advertising or premium membership features. Preserve the existing single-owner ledger and Telegram-first workflow.

Approved decisions: light mode by default; optional Dark and System modes; floating mobile navigation; balanced home layout; glass bubbles as primary analytics; polished motion; all features in this plan. The existing backend boundaries remain binding. Numeric design tokens, breakpoints and implementation details below are proposed engineering defaults, not separately owner-approved pixel measurements. Refine them against the approved references without changing the visual direction.

### Reference assets

- `stash-design-references/mobile-light.png` — approved mobile visual direction (ten-screen board).
- `stash-design-references/desktop-light.png` — approved desktop dashboard direction.
- Existing repository: `docs/USER_GUIDE.md`, `PHASE_2_5_PRODUCTION_ACCEPTANCE.md`, Phase 2.5 plan, progress, release, audit/remediation/final audit, and `docs/CLEAN_START_COMPLETED.md` if present.
- Reference images are concepts, not authoritative data or exact production assets. Remove personal names, photos, IDs, fictional balances, unsupported notification controls and inaccurate sample chart values. Create original Stash artwork. Secondary screens not individually approved must follow this system and be reviewed in preview.
- The live app remains at `https://expensetracker-psi-bay.vercel.app/`; existing bot `@AIExpenseTeackerBot` remains unchanged. Repository `ShreySharma15/AIExpenseTracker`. Do not rename infrastructure, URLs or bot identity merely to rebrand.

## 2. Non-negotiable financial and operational rules

- INR only; integer paise for all monetary storage, arithmetic, splits and reconciliation. Format using Indian grouping and two decimal places where needed. No floating-point financial arithmetic.
- Ledger dates and report boundaries use Asia/Kolkata; Monday–Sunday weeks. Current-period average uses elapsed calendar days; completed periods use all days. Define custom ranges inclusively and test boundaries. No misleading bank balance or income label: cash received is not income; borrowing, lending, repayments and netting are not spending.
- Personal spending = personal expenses plus owner's share of active shared expenses, not full bills. Cash paid/received are separate measures using existing accounting definitions. Gross receivables/payables remain separate; net position is display only. No automatic netting, FIFO, overpayment, hidden credits or transfers.
- Preserve all real records, stable IDs, renamed Flat category, custom categories, notes, learned rules, contact aliases, groups, history, quota, replay tombstones and current owner UUID. Never reset production again. Archive is not deletion or forgiveness. Void settlements before linked sources; preserve revisions and shared replacement lineage.
- Keep existing Next.js/React/TypeScript, Tailwind/shadcn, Supabase/Postgres/Auth, Vercel, grammY and GitHub. Prefer existing packages; Lucide icons, Recharts or lightweight SVG/CSS, CSS motion or a small free compatible library only if justified. No paid services, billing, subscriptions or paid fallback.
- Gemini remains explicit `/ai` only, pinned `gemini-3.5-flash-lite`, `AI_FREE_TIER_ONLY=true`, exactly 10 accepted requests/day, existing minimum 15-second interval; Los Angeles midnight reset displayed in IST with DST handling. Accepted failures/cancellations count; no automatic AI, quota resets, extra calls for charts, learning or search. If actual free-project binding cannot be verified, keep AI safely paused with explicit owner agreement rather than silently change policy.
- Preserve existing Auth/RLS/grants, private no-store exports, server-only secrets, callback authorization, idempotency, stale-version checks, transactional writes, scheduler and recovery. No multi-user collaboration, public signup, bank integration, native notification reading, electricity meter/tariff module, recurring bills, multi-currency, receipts, voice, AI reports, automated reminders or advanced AI reconciliation. Phase 3 remains unstarted.

## 3. Design system

### 3.1 Brand and tokens

| Token | Light default | Dark alternative |
|---|---|---|
| Brand midnight | #041333 | #041333 |
| Royal blue | #08336F | #08336F |
| Ocean blue | #2187C9 | #2187C9 |
| Sky accent | #85BCEB | #85BCEB |
| Canvas | #F5F7FB | #06132B |
| Surface | #FFFFFF | #102340 |
| Main text | #10294D | #FFFFFF |
| Muted text | #536B8A | #A6B8D1 |
| Divider | #E8EDF4 | #284365 |
| Receivable accent | #36C9A0 | #72E1BF |
| Payable accent | #F29B79 | #FFB18F |

Use darker accessible semantic text on light surfaces (e.g. #16876A or darker for receivables, #A34D29 for payables; verify contrast). Gradients midnight → royal → ocean, selectively on hero cards, selected controls and glass bubbles. White/pearl surfaces dominate light mode. Soft shadows, subtle borders, restrained highlights; no excessive neon, glow, heavy blur or gradient on every row. Dark mode is midnight navy, not flat black. Use semantic CSS variables for surfaces, text, states, charts, focus and elevation. Avoid hardcoded theme-specific values in individual components.

Geist preferred, Inter/system fallback; self-host or existing local font support, no new external tracking requests. Use tabular numerals, clear hierarchy, 14–16px body, 12–14px secondary labels, 20–28px section/page titles, 32–48px hero amounts (responsive). Use 4/8px spacing scale, 16–24px cards, 12–16px controls, pill navigation, 44px minimum touch targets (48px preferred). Compact lists with dividers rather than one oversized card per transaction. Icons thin-line Lucide, consistent stroke and size; category icons on soft circular backgrounds. Provide accessible names for icon-only controls.

### 3.2 Branding and install assets

Create original Stash wordmark and blue rounded-square app icon inspired by the approved flowing S mark; no copied banking logo. Provide editable SVG source, favicon SVG/ICO or PNG, 192 and 512 PNG, maskable 192/512 with safe zone, Apple touch icon 180, manifest icons and appropriate monochrome fallback if supported. Verify Android launcher crop, browser tab, installed PWA, login, sidebar, loading and offline screens. Update manifest name/short_name, metadata/title, theme/background colors, accessible brand labels and documentation. Preserve manifest identity/start URL/scope and existing install compatibility; avoid creating duplicate installed apps. Do not claim native APK or custom OS splash control: browser-generated splash uses manifest assets; implement a short in-app branded loading state only when needed. No personal photo/ID baked into assets or public bundles.

### 3.3 Responsive shell

Mobile: floating rounded frosted-white bar with Home, Insights, central navy +, People, Profile. Respect safe-area insets and Android keyboard; reserve bottom content space; active state visible with label and icon; hide/reposition appropriately in focused forms. Desktop: collapsible sidebar with Home, Transactions, Insights, People, Categories, Reports, Settings, Telegram, Export, Help; persistent Add transaction action; search and calendar in header. Profile/account controls at bottom. No fake notifications. Tablet adapts to compact sidebar or mobile bar. Proposed breakpoints 640/768/1024/1280px; validate 320, 360, 390, 412, 768, 1024, 1280, 1440 and wide desktop. Use fluid grids, no horizontal page scroll, no clipped currency or long names. Desktop uses multi-column dashboard and split-pane details, not stretched mobile cards. Keep existing URLs/links working via compatible routes/redirects; back navigation, refresh, deep links and filter state behave predictably.

### 3.4 Motion, micro-interactions and feedback

| Interaction | Default motion/behavior |
|---|---|
| Button press | 80–120ms subtle scale/opacity; no layout shift |
| Hover/focus | 120–180ms color/elevation; visible keyboard ring |
| Tab/segmented switch | 160–220ms indicator slide/fade |
| Navigation/page | 180–250ms restrained fade/translate |
| Dialog/bottom sheet/drawer | 200–300ms slide/fade; backdrop, focus trap, Escape/back |
| Bubble/chart selection | 180–300ms highlight/size transition, no misleading values |
| Amount updates | Optional brief interpolation for display only; final exact value, no animation on privacy reveal if unsafe |
| Save/confirm | Pending state, disabled duplicate submission, success check/toast after server confirms |
| Errors | Inline field errors, accessible announcement, retry where safe; no aggressive shaking |
| Expand/collapse | 160–220ms, preserve scroll/focus |
| Loading | Layout-matched skeletons, subtle shimmer, no artificial delay |

Use transform/opacity where practical; avoid expensive continuous animations, parallax, autoplay and excessive blur. Respect `prefers-reduced-motion`: remove nonessential transitions, shimmer and animated counts, keep immediate state feedback. Optional native haptic feedback only if supported and nonintrusive; no dependency on vibration. No animation should trigger writes or delay essential input. Keep chart selection keyboard/touch accessible.

### 3.5 All UI states

Implement initial auth/loading, route skeletons, chart/list/form loading, empty ledger, no results, no categories in range, no groups/contacts, settled balances, archived/voided records, offline, expired session, stale review, duplicate warning, validation, server error, timeout, retry, partial fetch and success states. Skeletons match final geometry and never show fake amounts. Zero is distinct from unavailable. Preserve form input on recoverable errors; never retry financial writes with a new idempotency key automatically. Confirm discard of unsaved changes. Toasts must not be sole feedback; use live regions and inline messages. No private financial details in public error logs or cached shells.

## 4. Screen and interaction specification

### 4.1 Home

Premium blue hero with month picker (previous/next/direct month), personal spending, cash paid/received, transaction count and accurate period comparison when meaningful. No invented bank balance. Quick actions Expense, Split, Lend, Borrow; Settle via universal Add and desktop quick actions. Gross owed/owe summary and optional net position link to People. Compact recent transactions grouped by date (Today/Yesterday when applicable), daily personal-spending subtotal, category icon, description, note preview, amount and type/share indicator. Search, filters, calendar, view all. Mobile prioritizes summary and list; desktop adds category bubbles, daily trend, People & Groups and quick insights (average, largest, count). Keep summary/filter periods explicit. Pull-to-refresh where supported without conflicting with scrolling; normal refresh remains available. Refresh after Telegram writes; avoid stale cached financial values.

### 4.2 Transactions and details

Dedicated unified activity/history with All, Expenses, Splits, Loans, Settlements filters; date/range, category, contact, group, status, search description/notes and relevant people. Stable pagination/order, no duplicates on refresh; clear filters and empty state. Active by default, opt-in voided/history. Daily subtotals reflect personal spending only; distinguish full bill, owner share and cash movement. Details show amount, date, category/current and historical label where relevant, description, optional note, coverage, payer, participants, allocations, related obligations, source/status and revision history. Edit personal fields; shared/debt note edits and financial replacement/reversal follow existing rules. Confirm void with impact and dependencies; do not delete history. Archived category replacement requires explicit active choice. Show before/after and stale conflict recovery. Search is owner-only, deterministic, debounced, paginated and parameterized.

### 4.3 Universal Add and personal expense

Central + opens mobile bottom sheet or desktop dialog/drawer with Personal expense, Shared expense, Lend money, Borrow money, Settle up. Each has icon and plain-language explanation. Personal form: large rupee amount, decimal numeric keyboard, description, visual searchable active category picker, Today/Yesterday/custom date, optional note (500 Unicode characters), optional coverage (label only), clear Save. Local category suggestion with explicit override; no AI. Simple valid personal entry saves immediately using existing duplicate/idempotency protections; show review only when required. Provide correction/undo through existing versioned flows. Retain input on errors. Never use sample data as actual default amount.

### 4.4 Shared expense

Select group or individual participants (saved or one-time), payer default Me, include Me and payer, unique participants, one payer only. Amount, description, category, date, note, coverage where supported. Equal/exact/percentage/weighted methods; show per-person exact paise shares, sum validation, owner's share, cash paid and who owes whom. Exact sums equal bill; percentages total 100; weights positive integers; existing largest-remainder order tie-break (₹1 Me/A/B → ₹0.34/₹0.33/₹0.33). Unknown/ambiguous contacts or group names require explicit selection; no orphan creation on cancel. Review and confirm, stale group/contact/debt checks, no silent changes. Group selection prepopulates membership but historical participant snapshots stay intact. Replacement preserves stable category ID, note and shares, requires explicit archived-category resolution and linked settlement handling.

### 4.5 People overview and contacts

Blue summary with gross receivables, gross payables and net display; Groups/Contacts/Activity tabs. Search, add contact/group, initials or original icon avatars, saved/one-time distinction, aliases, rename, promote one-time to saved, archive. No sign-in/invitations/contact messaging. Contact detail: balances by direction, open obligations, shared expenses, loans, repayments, netting, notes and activity; filter by type/date; actions lend/borrow/settle, edit metadata. Archived debts remain visible and actionable through supported website flow. Hide settled contacts/groups where appropriate with explicit reveal; never hide outstanding balances. No unarchive promise unless existing backend supports it.

### 4.6 Groups

Group cover/icon/color, name, members including Me, group spending, owner's share, group-specific outstanding balances, member breakdown, activity timeline, totals and charts. Add group expense, Settle up, Balances, Charts, Totals; group management rename/membership/archive. Derive group-specific obligations from linked records and settlement allocations, never assign unrelated personal debts to a group. If existing records lack reliable group association, show non-group/unassigned and explain; do not infer or backfill from matching names. Group membership changes do not rewrite history. Desktop split-pane directory/detail; mobile dedicated detail. Group icon/color metadata optional, additive, stable IDs.

### 4.7 Loans and settlements

Lend/borrow form: person, amount, date, description, optional note, direction, current and expected balance. Settle: Receive repayment, Pay repayment, explicit netting; choose eligible obligations, exact allocations and remaining balances; multiple debts require explicit allocation, no automatic FIFO. Netting same person/opposite directions/equal totals, no cash movement. Reject overpayment, stale allocation, unsupported currency and invalid amounts. Review before Save; show clear impact on balances/cash/spending. Reverse linked settlements first; preserve audit. No actual payment initiation.

### 4.8 Insights, reports and calendar

Primary glass bubble chart with area proportional to category spending, accessible labels, percentage and amount, selection/drill-down to matching transactions. Handle one category, many categories (aggregate small categories visually with expandable list), zero totals, long names and small screens; no decorative bubbles mistaken for data. Use deterministic category totals and stable colors. Alternate donut and ranked horizontal bars; daily bar chart, cumulative spending line, monthly comparison, category trends, annual month overview, calendar heatmap, cash paid vs received, largest expenses, daily average, group spending/owner share. Daily/weekly/monthly/yearly/custom ranges; current vs previous comparable periods clearly labeled, avoid division by zero and false percent change. All charts share correct filters and exact source totals; accessible table/list fallback, keyboard and touch tooltips, legends, selected states. Calendar Monday-first, month navigation, selected day subtotal and transactions, intensity legend, no future-day spending assumptions. Reports use database/local deterministic calculations, zero Gemini calls. Export matching report range if supported; distinguish filtered report from full recovery export.

### 4.9 Categories and learning

Visual grid/list with all 13 defaults (Food, Transport, Groceries, Utilities, Shopping, Health, Other, Rent & Housing currently renamed Flat, Entertainment, Subscriptions, Education, Personal Care, Travel) plus custom categories. Do not recreate Rent & Housing or overwrite Flat. Stable category IDs, editable name/icon/color, aliases, archive, category history and spending drill-down. Use curated accessible icon/color picker, fallback icon for unknown/custom categories. Example icons: utensils, car, shopping-basket, zap, shopping-bag, heart-pulse, house, clapperboard, repeat, graduation-cap, sparkles, plane, ellipsis. Maintain uniqueness after normalization, keep Other available, no deletion of referenced categories. Learning manager lists exact-description mappings, deliberate correction teaches only matching description; forget rule, no historical recategorization. Explicit category > learned > keywords > Other. Metadata changes must not change financial amounts or historic recorded labels.

### 4.10 Profile/settings, privacy and help

Private workspace profile (no imported personal ID/photo), appearance Light/Dark/System persisted across sessions, global amount privacy toggle, categories/learning, data export, backup/recovery guidance, Telegram link, searchable command guide, install app, About/version and sign out. AI quota actual used/remaining, cap10, 15-second spacing, reset time/countdown IST, free-only status and manual alternatives. No fake quota or billing controls. Privacy mode masks financial amounts throughout cards, lists, charts, tooltips, balances, previews and accessible labels; intentional reveal for editing/export with clear explanation. It is display privacy, not encryption; no claim to hide Telegram or downloaded files. Persist preference locally or via minimal owner-only settings; no private data in local storage. Theme applies before first paint to avoid flash; System follows OS changes. Exports retain private authenticated CSV/JSON and notes/revisions; explicit full vs filtered scope; recovery guidance explains exclusions and secure storage. No destructive reset button. Logout clears private client state and service worker must not serve authenticated content after logout.

### 4.11 PWA and accessibility

Preserve installability, service-worker update handling and existing offline shell; offline indicator, retry and clear no-offline-writes message. Do not cache private pages/API/exports or queue financial writes offline. Provide Android install instructions when browser prompt unavailable, hide redundant install action when installed. Test standalone safe areas, rotation, keyboard, back, reload, theme and update. Login uses same Auth and polished Stash branding; no public signup. WCAG 2.2 AA target: contrast, focus, semantic headings, labels, screen-reader announcements, keyboard traversal, dialog focus restoration, no color-only status, zoom/reflow, reduced motion, accessible chart alternatives. Test physical Android if owner available; distinguish emulator/browser from actual phone evidence.

## 5. Telegram compatibility and parser correction

Retain all current commands and deterministic formats documented in Phase 2.5 guide: `/start`, `/help`, `/add`, `/edit`, `/undo`, `/last` (search/page), `/value`, `/clear`, `/cancel`, `/today`, `/yesterday`, `/week`, `/month`, `/balance`, `/people`, `/groups`, `/categories`, `/quota`, `/ai`. Preserve management subcommands, aliases, saved/one-time contact selection, all four split methods, repayment allocation, explicit netting, date prefixes, amount-first/description-first, legacy pipes/coverage, notes, quoted separators and batches (max12, 1000 characters/message). Preserve 30-minute controls, duplicate warning five minutes, original/incoming notes, idempotent replay, stale checks, review/cancel and feature pause behavior. No new mandatory syntax or bot rename. Update bot help branding only where safe.

Known correction: `10 food: biscuit` currently stores description `food`, note `biscuit`, category Other. For an unambiguous exact active category name in the description position, recognize that category deterministically while preserving description and separate note. Do not silently move note into description; preferred explicit item syntax `10 biscuit, Food`. Support normalized case and renamed/custom active categories where unambiguous; explicit category wins, do not override debt/split routing, quoted notes or legacy syntax. Decide exact-name precedence consistently with existing learned rules and document it; recommended treat exact category match as explicit category shorthand. Test Food, Flat, aliases, archived names, ambiguity, unknown descriptions, note literals, batches, currency rejection and existing parser regressions. No automatic correction of historical records; owner may edit existing entry explicitly.

## 6. Architecture and data compatibility

Inspect actual repo/schema before choosing implementation. Reuse server-side financial functions and RPCs, not duplicate business logic in React. Add read-only owner-scoped report/history/group queries only where existing APIs insufficient. Prefer bounded pagination, aggregate queries and indexes justified by query plans. UI-only preferences may be local; persistent category/group icon/color or owner preferences may require additive migrations. Use stable IDs and safe defaults; no destructive schema changes, mass recategorization, changes to ledger dates, quota or ownership. Any new tables/functions require RLS, grants, owner authorization, service-role separation, input validation and native PostgreSQL tests. Update backup/export inventory for new persistent metadata; distinguish ephemeral state. No arbitrary remote icon URLs, untrusted HTML, unsafe SVG uploads or secrets in client bundles. Validate route caching, no-store, CSRF/session boundaries, cross-owner denial and signed Telegram webhook. Keep feature flags and old clients compatible during rollout; propose a Phase 2.6 flag only if useful and test rollback compatibility. No automatic production migration on build.

Performance: reuse components, lazy-load heavy charts, avoid unnecessary polling and dependencies, use stable keys and memoization where justified, no large image backgrounds or external font/CDN dependency. Measure production build and mobile performance; target responsive interactions and no avoidable layout shift, document measured results rather than claiming untested scores. Preserve accessibility and correctness over animation.

## 7. Implementation stages and deliverables

| Stage | Deliverable and gate |
|---|---|
| 0 | Read repository, current guide, acceptance and recovery docs; verify baseline, branch and dirty files; inventory routes, commands, schema, tests, flags and existing live data read-only. |
| 1 | Design tokens, original icon assets, component inventory, responsive shell, light/dark/system, login, loading and motion primitives; preview against references. |
| 2 | Home, transactions, details, search/filter/calendar and privacy; reconcile totals with existing backend. |
| 3 | Universal Add, personal/split/loan/settlement forms; preserve review, allocations, idempotency and stale behavior. |
| 4 | People, contacts, groups, group details/activity/analytics and management. |
| 5 | Insights, reports, all charts and drill-downs; exact totals and date boundaries. |
| 6 | Profile, category metadata/learning, quota, exports, recovery/help, Telegram parser correction and guide. |
| 7 | PWA icon/manifest/offline, micro-animation, accessibility, mobile/tablet/desktop polish, all states. |
| 8 | Additive backend/security/recovery verification, regression suite, local browser and native database checks, independent audit and remediation. |
| 9 | Owner preview approval, fresh backup/restore, explicit production authorization, controlled deployment and hosted acceptance/cleanup. |

Use `codex/phase-2-6` branch; do not overwrite unrelated user work. Maintain `PHASE_2_6_PROGRESS.md` continuously with completed tasks, decisions, commits, tests, blockers and next action; checkpoint commits for usage-limit recovery. Update `docs/USER_GUIDE.md`, setup, command reference, release/rollback and recovery docs; produce `PHASE_2_6_RELEASE.md` and `PHASE_2_6_PRODUCTION_ACCEPTANCE.md`. Keep screenshots/evidence synthetic and sanitized. No secret or real financial record in Git. Do not mark incomplete secondary screens or placeholders as complete.

## 8. Acceptance matrix

| Area | Required evidence |
|---|---|
| Visual | Side-by-side mobile/desktop screenshots vs approved references; original logo, light default, consistent blue gradient, floating nav, sidebar, compact rows, all secondary screens; owner preview review. |
| Themes/motion | Light/Dark/System persistence, no flash, reduced motion, hover/press/focus, sheet transitions, chart selection, skeletons, pending/error/success states. |
| Responsive | 320–1440+ widths, tablet, landscape, keyboard, long labels, safe areas, zoom, no clipped content or overlap. |
| PWA | Valid manifest/icon sizes/maskable crop, install/update, offline shell, no private caching/writes, logout, browser and optional physical Android evidence. |
| Personal | Add/edit/void/date/note/coverage, category correction, duplicate/cancel/stale/replay, history/search/filter and exact totals. |
| Splits | Equal/exact/percent/weights, payer not Me, group/individual, rounding, unknown contact cancel, archived category, replacement and linked settlement constraints. |
| Debts | Both directions, partial/full repayments, multiple allocations, netting, overpay/stale rejection, archived debts, reversal order. |
| Reports | All chart types, range boundaries IST/Monday, averages, comparisons, zero/single/many categories, group attribution, no double counting, drill-down matches totals. |
| Categories | 13 defaults and Flat preserved, custom metadata, aliases, learning/forget, archive, historical label, exact-name parser regression. |
| Privacy/accessibility | Mask amounts including chart/tooltips/a11y labels, no sensitive cache/log, keyboard/screen reader/focus/contrast/reduced motion. |
| Telegram | Existing commands, notes/quoted batches, buttons, stale/duplicate/edit/undo/cancel, reports and management; real hosted taps separately identified from signed webhook tests. |
| AI | Free-only project binding, pinned model, 10/day, 15s, IST reset/DST, explicit-only, no chart calls; avoid live requests unless necessary and authorized. |
| Security | Anonymous/cross-owner denial, RLS/grants/RPC auth, private exports, secret/email and nonempty built bundle audit, dependency audit. |
| Recovery | Fresh encrypted native backup, isolated restore and migration, inventory including new metadata, native concurrency for changed write paths, scheduler and rollback verification. |

Run existing regression tests (Phase 2.5 baseline 37 tests and 16 native checks; do not assume unchanged evidence covers new code), add targeted unit/integration/browser tests, lint, typecheck, default production build, dependency audit, secret scan and actual built-bundle scan. Test actual built HTTP and browser interactions with isolated fixtures. Native PostgreSQL concurrency for changed transactional paths, not just serialized PGlite promises. Independent review before release; resolve critical/high and any mandatory medium issues. Report failures, limitations and skipped checks explicitly.

## 9. Production safety and release gates

1. Development and preview only until explicit owner approval. Use isolated local PostgreSQL/fixtures or separately authorized free test infrastructure. Never connect preview writes to production or change production Telegram webhook. Existing app remains available. Browser tabs/CLI access must be verified; do not assume credentials or expose secrets.
2. Before release, verify actual current main/deployment/schema/flags, owner UUID, webhook, scheduler, quota and free-project binding. Current production may have changed since Phase 2.5; do not assume old counts or hashes. Fresh read-only consistent native public-schema backup with SSL verification, encrypted archive and separate key; verify isolated restore, row fingerprints, views, functions, grants/RLS and reconciliation. Apply proposed migrations to restored copy and verify preservation. Owner retains archive/key separately off-device and accepts exclusions (managed Auth credentials/sessions, Vault, Storage, Cron/platform settings/secrets; same UUID needed). No full hosted disaster recovery claim. No password reset or paid IPv4 add-on without separate authorization; no secrets in chat/logs/args.
3. Obtain explicit approval for push/merge, production migrations if any, deployment and controlled synthetic tests. If no migrations, state so. Keep Phase2 and Phase2.5 enabled; if Phase2.6 flag used, keep disabled during additive migration, apply each once in order, verify original rows/financial totals/security and schema cache reload before enabling. Do not reapply 010–013. Use non-forced push and verified Vercel deployment. Preserve URLs, webhook, owner, scheduler, AI config and existing data.
4. Verify hosted Auth/login/logout, mobile/desktop, forms, charts, private exports, actual Telegram interactions, scheduler/recovery, security and quota. Use uniquely marked synthetic `Phase26Test` records only if approved; minimize AI requests, no quota reset. Compare original rows against consistent baseline while accounting for legitimate concurrent owner activity; coordinate a short write window if necessary, never silently discard new real writes.
5. Cleanup synthetic settlements before source obligations, void synthetic expenses, archive zero-balance test contacts/groups/categories, forget synthetic learned rules. Preserve audit/replay history. Verify zero active test balances, original real records unchanged, reconciliation and quota preserved except explicitly accepted requests. No reset, hard deletion or restore over live data.
6. On unexpected financial/security behavior, stop rollout, pause new feature or redeploy known-good compatible app; retain additive schema and new records. Do not drop columns/tables or roll back by destroying data. If old UI cannot safely edit new metadata, restrict affected writes and document recovery. Verify normal service and report exact rollback state.
7. Final report: commit/deployment identity, migrations, tests, screenshots, backup scope/hash and restore evidence (no secrets), hosted acceptance, cleanup, preservation, remaining optional checks and limitations. Mark complete only after mandatory gates pass. Phase 3 remains unstarted.

## 10. Definition of done and decisions requiring review

All approved screens and workflows implemented, responsive and accessible; original Stash icon and install assets; default light mode plus dark/system; polished but reduced-motion-aware animations; complete loading/empty/error/offline states; deterministic reports and parser fix; existing financial behavior and data preserved; independent review and owner-approved preview; production release only after separate authorization. No nonfunctional placeholder buttons.

Engineering defaults to validate in preview: exact typography sizes, breakpoints, spacing, logo artwork, icon/color picker palette, chart layout and motion timing. Secondary screen compositions must be reviewed because only the mobile board and desktop dashboard direction were explicitly approved. Group attribution depends on actual schema; if reliable links are missing, disclose and design additive support without inventing historical associations. Actual repository and production state were not inspected when authoring this plan; Stage 0 is mandatory. Do not silently omit an approved feature due to implementation difficulty; document blocker and obtain decision. No implementation or deployment is authorized by this document alone.

## Owner priority update - December 1 mobile usability pass

The owner's personal review accepts the Desktop design and makes the installed Android PWA/Telegram primary. Preserve the approved Desktop composition and identity. This pass prioritizes compact mobile layout, anchored keyboard-safe sheets, clear readiness/allocations, universal pre-save review and authoritative confirmation, success/reversal UX, compact grouped Settings and all mobile workflows over further animation. Requirements/evidence are tracked in PHASE_2_6_MOBILE_REFINEMENT.md and the main matrix. Physical-device/AT/owner acceptance remain distinct; no production or Phase3 authorization is added.
