# Expense Tracker — Phase 2.5 Implementation Plan

**Status:** Approved scope for implementation; production deployment requires separate approval.

## 1. Objective and boundaries

Deliver a backend-first usability release for the existing single-user Android/Telegram-first expense tracker. Make everyday entry fast, deterministic and free of AI usage. Preserve existing financial records and Phase 1/2 behavior. Existing stack: grammY Telegram bot, Next.js/TypeScript PWA, Supabase PostgreSQL/Auth, Vercel, GitHub and Gemini Developer API free tier.

Do not redesign the dashboard, add dark mode, change charts/layout/navigation, or start Phase 3. Minimal website compatibility controls for categories, exports and new backend data are permitted only where essential; prefer Telegram controls or authenticated endpoints. Defer a full settings page and unified-history visual interface; implement their backend capabilities now. No receipt OCR, voice, AI reporting, reminders, bank integration, multi-user collaboration, electricity meter tracking or recurring bill automation. Category labels such as Subscriptions do not imply recurring automation.

## 2. Preflight and implementation contract

- Inspect the actual repository, migrations, RPCs, bot handlers, authentication, feature flags, environment template, tests and docs before changing anything. Record current commit and working tree; do not overwrite unrelated changes.
- Confirm actual production schema and deployed version using read-only checks where authorized. Treat previous release reports as context, not proof of current state.
- Identify the current quota implementation, configured Gemini model, and whether a 15-second interval already exists. Keep daily limit exactly 10; retain existing interval if present, otherwise do not introduce one. Do not change model or billing.
- Establish baseline lint, typecheck, tests and build; record failures before implementation.
- Work on a dedicated branch with small reviewable commits. Use isolated test database and synthetic data. Never run destructive tests against production.
- Preserve existing Phase 2 feature flag behavior and backward compatibility. Use additive migrations, versioned interfaces and safe rollout flags where appropriate. Do not assume table names or file paths in this plan exist.
- Before production schema changes, establish and verify the backup/recovery procedure in section 12.

## 3. Financial and security invariants

All amounts are integer paise, parsed from decimal strings without floating-point rounding. Reject zero, negative, malformed, excessive precision and out-of-range amounts unless an existing explicitly supported operation requires otherwise. Use Asia/Kolkata for ledger dates and reporting; use America/Los_Angeles only for AI quota day boundaries. Preserve existing coverage labels without changing accounting meaning.

Personal spending includes personal expenses and the user's own share of shared expenses, not the entire group payment. Cash paid/received, receivables and payables are separate measures. Loans, repayments and netting are not spending. Preserve exact split conservation, deterministic rounding, debt direction, settlement allocation and revision history. No hard deletion of financial records. Reverse dependent settlements before voiding or replacing linked entries as required by existing rules.

Every operation must authenticate the single authorized user on the server; Telegram identity must be checked for messages and callbacks. Preserve RLS, anonymous denial and least privilege. Never trust client-supplied owner IDs, amounts, versions or callback state. Use transactional writes and existing canonical financial RPCs rather than duplicating accounting logic. No service-role keys in client code, logs, exports or repository.

## 4. Deterministic Telegram expense parser

### Supported inputs

| Input | Expected interpretation |
|---|---|
| `150 lunch` | 15000 paise, lunch, Food |
| `150 lunch, food` | Explicit Food category |
| `200 groceries: bread` | Groceries description/category; note bread |
| `200 bread, groceries: bought for home` | Bread description; Groceries category; separate note |
| `200 groceries: bread and milk` | One expense; note bread and milk |
| `80 auto` | Transport |
| `12.50 tea` | 1250 paise, Food |
| `0.05 tea` | 5 paise, Food |
| `₹500 groceries` | Groceries |
| `lunch 150` | Amount-last form when unambiguous |
| `yesterday 200 dinner` | Previous IST calendar date |
| `today 500 groceries` | Current IST date |
| `2026-11-29 150 lunch` | Explicit ISO date |
| `150 lunch; 80 auto` | Two entries |
| `150 lunch and 80 auto` | Two entries when both clauses are complete |
| `1500 rent` | Rent & Housing |
| `300 my share dinner` | Personal-only expense, no debt |
| `/add 150 lunch | Food` | Legacy syntax remains valid |
| `spent 150 on lunch | Food` | Legacy command-free syntax remains valid |

Preserve legacy newline batches, coverage field and existing maximum of 12 entries per batch. Accept case-insensitive category names and normalize whitespace. Support valid Indian/Western thousands grouping only if unambiguous; distinguish numeric commas from category commas. Reject malformed grouping and dates rather than guessing. A trailing comma is a category separator only when the suffix resolves to an active category or supported alias. Preserve other commas in descriptions; clarify apparent misspelled category overrides when ambiguous. Never split a description such as `bread and butter` unless the following clause is independently a valid expense. Reject ambiguous multiple amounts, missing descriptions, unsupported currencies and conflicting dates. Preserve existing date validation rules.

### Optional transaction notes

Support the canonical personal-entry syntax `amount description, category: note`, with both category and note optional. Preserve all existing formats, including `/add` and pipe-separated category/coverage fields. Examples: `200 groceries`, `200 groceries: bread`, `200 bread, groceries`, `200 bread, groceries: bought for home`, `yesterday 150 lunch: office canteen`. Add bread to the Groceries keyword dictionary. Notes are separate nullable text fields, not descriptions or coverage labels, and never influence amount, date, category learning, split participants or debt routing. All deterministic notes handling consumes zero Gemini requests.

Extract the optional note before interpreting the financial clause, while preserving explicit command routing and existing syntax. Treat the first unquoted colon in a supported financial clause as the note delimiter; retain subsequent colons, commas, amounts and words such as `and`, `split` or `borrowed` as literal note text. Preserve legacy inputs that contain colons where necessary; ask for clarification rather than silently changing an ambiguous interpretation. For batches, semicolons/newlines remain entry separators outside quoted notes; allow quoted notes with escaped quotes/backslashes for literal separators. Once a note begins, do not use `and` to split that entry; use semicolon/newline for subsequent entries. Example: `200 groceries: bread and milk; 80 auto: office` produces two entries. Reject malformed quoting and ambiguous batches without writes. Trim outer whitespace, normalize empty notes to null, and preserve internal text and case. Proposed maximum: 500 Unicode characters per note, validated consistently on server and clients; reject rather than truncate. Escape notes in Telegram/HTML and CSV exports; never execute note content.

Support optional notes on personal expenses, shared expenses, loans, repayments and settlements, including netting where applicable. Examples: `900 dinner split Rahul, Karan: birthday`, `lent Rahul 500: travel advance`, `Rahul returned 200: cash`. For guided settlement flows, offer an optional note before confirmation. Notes must appear in review previews and saved confirmations when present. Explicit `/ai` may carry a note, but preserve an explicitly delimited note locally rather than sending it to Gemini unnecessarily; validate any AI-extracted note before review. Do not introduce automatic AI usage.

### Routing precedence

1. Authenticate and deduplicate Telegram update delivery.
2. Handle callbacks and explicit commands, including /ai and /add, with their existing semantics.
3. Handle active edit/contact/settlement interaction state; allow cancellation and avoid treating unrelated messages as field values.
4. Recognize group, loan, repayment, settlement and balance intents before ordinary expenses. If a financial intent is ambiguous, ask a targeted question; never fall through to personal spending.
5. Parse deterministic personal entries and batches.
6. If unsupported, show a short example or suggest explicit /ai. Never automatically invoke Gemini.

Return typed parse results (valid, ambiguous, invalid, unsupported), separating parsing from persistence. Validate the entire batch before saving; use an atomic batch write or explicitly documented existing equivalent with no silent partial success. Simple unambiguous personal expenses save immediately; duplicate warnings, AI, splits and debt operations require confirmation. Maintain old command syntax and existing review flows.

## 5. Categories and local learning

Retain the existing seven categories and add Rent & Housing, Entertainment, Subscriptions, Education, Personal Care and Travel. Default category examples:

| Category | Keywords/examples |
|---|---|
| Food | lunch, dinner, breakfast, tea, coffee, biryani, snacks, Swiggy, Zomato |
| Transport | auto, bus, petrol, diesel, Uber, Ola, metro, train |
| Groceries | milk, vegetables, fruits, rice, eggs, bread |
| Utilities | electricity bill, WiFi, internet, recharge, water bill |
| Shopping | shirt, shoes, clothes, accessories |
| Health | medicine, doctor, hospital, pharmacy |
| Rent & Housing | rent, house maintenance |
| Entertainment | cinema, movie, games |
| Subscriptions | Netflix, Spotify |
| Education | course, tuition, school fees |
| Personal Care | haircut, salon |
| Travel | hotel, flight, trip |
| Other | unmatched or uncertain |

Precedence: explicit valid category > user-learned exact normalized description mapping > deterministic keyword rules > Other. Use token/phrase boundaries, deterministic conflict resolution and conservative matching (e.g. milk tea vs milk). Do not call Gemini. Do not silently recategorize historical entries. Learn from deliberate category corrections, not incidental model guesses; allow listing/removing learned rules. Support user-defined categories through authenticated backend and simple Telegram management (e.g. /categories with add/rename/archive actions). Stable category identifiers, uniqueness after normalization, validation and historical labels must survive renaming/archiving. Do not delete referenced categories. Inspect current enum/check constraints and migrate safely; update every writer, report and AI validation schema to accept supported categories without breaking legacy rows. If a custom category conflicts with an alias, require explicit resolution.

## 6. Telegram confirmations, edit and undo

Example after saving:

```text
Expense saved ✓
₹150.00 — Lunch
Food · 29 Nov 2026
Today: ₹430.00 | This month: ₹8,450.00
[Edit] [Undo]
```

Totals represent personal spending, not cash paid. Use IST dates and Indian currency formatting. For batches show itemized entries, total and per-entry correction options; no misleading single-item undo. Keep IDs and versions internally, not in ordinary replies. Preserve legacy /edit and /undo commands.

Edit opens field selection (amount, description, category, date, note), validates input and previews changes before commit. Undo asks for confirmation and voids through the canonical audited operation. /last lists recent transactions with bounded pagination and relevant actions. Use opaque short callback tokens compatible with Telegram's callback size limit, server-side ownership, expiry, entity ID and expected version. Reject stale, unauthorized, replayed or expired actions; provide a way to refresh. Persist interaction state across serverless invocations; no reliance on in-memory sessions. Cancel safely without writes. If a write succeeds but Telegram reply fails, retry must not duplicate the write. Escape user text in Telegram formatting.

Notes can be added, changed or cleared through Telegram edit actions. For shared expenses, loans, repayments and settlements, expose a note-only audited edit action using existing authorization and version checks; do not alter allocations, balances or linked settlement relationships merely to edit metadata. Preserve old and new notes in revision history and reject stale edits. Show notes in /last and relevant transaction details. Add authenticated backend search over notes alongside descriptions, with bounded pagination; minimal existing website compatibility only, no redesign.

## 7. Shared expenses and groups

Support deterministic shortcuts while preserving existing long-form syntax:

- `900 dinner split Rahul, Karan`: payer Me, participants Me/Rahul/Karan.
- `900 dinner split 3 with Rahul, Karan`: verify count equals resolved participants.
- `Rahul paid 900 dinner split me, Rahul, Karan`: named payer.
- `900 dinner, me 300, Rahul 400, Karan 200`: exact shares; only route when a complete explicit allocation is recognized.
- `1200 dinner split Roommates`: expand active saved group, show members and payer in preview.
- `300 my share dinner`: personal-only, no group obligations.

Support equal, exact, percentage and weight splits through Telegram. Proposed explicit grammars: `900 dinner split exact me 300, Rahul 400, Karan 200`; `1000 dinner split percent me 50%, Rahul 30%, Karan 20%`; `600 dinner split weights me 1, Rahul 2`. Offer guided buttons when free text is incomplete. Validate exact shares sum to total, percentages sum to 100 using exact decimal arithmetic, weights are positive, participants unique and payer resolved. Preserve current single-payer and Me-included rules; clarify unsupported cases. Use existing split algorithm and rounding policy; ₹1 split among Me/A/B must remain 34/33/33 paise. Show payer, participants, personal share, cash paid and resulting obligations before confirmation. Revalidate group membership, contacts and financial state at save; stale previews must be refreshed. Group names and contact aliases must not resolve silently when ambiguous. /groups lists saved groups; provide simple Telegram create/edit/archive flows if needed to manage reusable groups without website redesign.

## 8. Contacts, loans and settlements

Unknown names trigger explicit choice: saved contact, one-time contact or cancel. Show matching aliases and similar names, never auto-merge. Preserve existing archive semantics and outstanding debts; do not invent unarchive behavior without checking schema. Provide /people with search, aliases and bounded pagination. Prefer staging new contacts until financial confirmation, or clearly disclose if contact creation is a separate confirmed operation. Avoid orphan contacts on cancellation where feasible.

| Input | Meaning |
|---|---|
| `lent Rahul 500` | Rahul owes Me |
| `Rahul borrowed 500` | Rahul owes Me |
| `borrowed 500 from Rahul` | Me owes Rahul |
| `Rahul returned 200` | Reduce receivable |
| `repaid Rahul 200` | Reduce payable |
| `Rahul paid me 300` | Repayment only when eligible debt is unambiguous |
| `settle Rahul` | Show eligible settlement/netting choices |
| `balance Rahul` | Read-only individual balance |

Preserve existing long forms. All debt mutations require review and confirmation. If multiple eligible debts exist, show outstanding amount, date, direction and reference; allow selecting one or explicitly allocating across multiple debts. Never silently choose FIFO or net opposite debts. Validate allocations against current outstanding balances; reject overpayments or ask for explicit supported treatment, never create hidden credit. Netting is explicit and limited to opposite balances for the same person under existing rules. Preview before/after balances, validate versions and commit atomically. Maintain linked reversal ordering and audit history. No repayment counted as expense.

## 9. Deterministic reports and commands

| Command | Behavior |
|---|---|
| /start | Concise main menu |
| /help | Updated examples and supported syntax |
| /today, /yesterday | Personal spending and entries for IST day |
| /week | Current Monday–Sunday IST week (proposed default) |
| /month | Current IST calendar month, category breakdown |
| /last | Recent transactions and correction actions |
| /balance | Gross receivables and payables, per-contact breakdown |
| /people, /groups, /categories | Management menus |
| /quota | Used, remaining, reset in IST |
| /ai | Explicit Gemini interpretation |

All reports use authenticated database queries, not Gemini. Separate personal spending, cash paid, cash received and debts. Exclude voided entries from active totals. Add reusable backend date-range filters, pagination, daily averages, previous-period comparison, category totals and unified financial-history query with typed transaction kinds. Define daily-average denominator explicitly (elapsed calendar days for current period, full days for completed period). Ensure unified history does not double-count shared expenses or repayments. Preserve current dashboard APIs and UI; no new visual charts, dashboard redesign, dark mode or settings page. Test query results against canonical ledger calculations.

## 10. Gemini quota and failure handling — fixed requirements

- Daily application limit remains exactly **10 accepted new AI requests**. Do not increase to 15 or 20. A configurable setting is acceptable only if its deployed/default value stays 10; avoid unnecessary configuration changes.
- Inspect whether the 15-second minimum interval already exists. Preserve it if implemented; if absent, do not add it. Report findings and enforcement location.
- Preserve atomic server-side quota enforcement across concurrent requests and serverless instances. Existing accepted requests consume a slot even on failure or cancellation; do not charge deterministic actions or draft confirmations. Do not reset existing counters during rollout.
- Keep America/Los_Angeles day boundary; calculate next reset with timezone-aware logic and display in IST (typically 12:30 PM during US daylight time and 1:30 PM during standard time). Never hardcode a single reset hour.
- /quota and AI replies show remaining requests. Quota exhaustion explains reset and suggests a deterministic equivalent where safely derivable; otherwise show generic manual examples.
- Explicit /ai only. No automatic AI fallback, no billing activation, no paid model/fallback, no automatic retry loop that bypasses quotas. Preserve configured model unless user separately approves change. Verify provider free-tier availability and document any mismatch; if unavailable, fail closed and retain manual entry.
- Minimize data sent to Gemini; no full ledger, credentials or unnecessary contact details. Validate structured AI output before preview and never allow model output to directly write financial records. Handle timeouts, malformed responses, provider 429 and clarification without creating entries.

## 11. Potential duplicate warnings and reliability

Keep hard idempotency for identical Telegram updates, callback replays and draft confirmations. Separately warn for distinct messages that resemble recent personal entries. Proposed default: same normalized description, amount, date and category within a 5-minute creation window; inspect existing behavior before choosing final threshold. Warn rather than block; Save anyway requires a one-time confirmation and Cancel writes nothing. Notes are metadata: show differing notes in duplicate warnings and allow legitimate repeats; retain the existing proposed financial-field matching rule. Consider duplicates within batches and show affected items. Use server-side checks to avoid race conditions; do not confuse legitimate repeated purchases with transport retries. No automatic deletion or merging. Preserve existing draft expiry (reported as 30 minutes; verify actual implementation). Add structured redacted operational errors and safe retry guidance.

## 12. Export, encrypted backup and recovery

Implement authenticated CSV exports for personal expenses, shared expenses and allocations, loans, repayments, settlements, contacts and groups. Include stable IDs, dates, currency, integer paise and readable rupee values, status, optional notes and relevant relationships. Include notes and their revision history in JSON recovery exports and restore verification. Escape CSV formula injection and quote fields correctly. Export a versioned structured JSON bundle with all application-owned ledger data, categories, mappings, revisions, contacts, groups, obligations, allocations and metadata needed for logical recovery; include manifest, counts, schema version and checksum. Exclude credentials, API keys, session tokens and unnecessary ephemeral secrets. Use consistent snapshot semantics or document limitations. Restrict export endpoints to owner, no public URLs or persistent public storage, no sensitive logging. Prefer authenticated downloads rather than sending full financial backups through Telegram.

Distinguish logical export from full database backup. Document a no-paid-service encrypted backup workflow using supported PostgreSQL/Supabase tooling and an appropriate direct or session connection where available. Capture schema, data, migrations, functions, policies, grants and application dependencies; explicitly inventory managed auth/storage/platform configuration and any objects that cannot be exported with current privileges. Do not claim full hosted recovery if coverage is incomplete. Document secure secret/config recovery separately; never commit secrets or plaintext backups. Encrypt locally with a user-controlled key, verify checksum, restrict access, and recommend separate secure storage. No unattended destructive restore.

Perform a restore drill into an isolated disposable database or local Supabase environment. Validate schema, row counts, checksums where applicable, referential integrity, RLS, authorization, ledger totals, debt balances, revision history and application smoke tests. Document exact commands adapted to actual environment, prerequisites, exclusions, backup age and recovery steps. If free-tier access or credentials prevent full backup/restore, report the blocker and do not approve production migration until an adequate recovery path is agreed. Preserve the existing pre-Phase-2 backup.

## 13. Data/API architecture and migration design

Add nullable note fields (or an equivalent existing metadata mechanism) to all supported transaction kinds through additive migrations; preserve existing rows with null notes. Update canonical write/read RPCs, draft payloads, validation, revision snapshots, search and export contracts. Ensure note-only changes are audited and cannot affect financial totals. Inspect existing schema first; the following are conceptual capabilities, not mandated table names: category catalog and aliases, learned description mappings, durable interaction/callback state, idempotency records, duplicate-review drafts, quota read endpoint, export service and unified reporting query. Reuse existing tables/RPCs where possible. Add owner-scoped indexes and uniqueness constraints; use RLS on every new exposed table, restricted function grants and safe search_path for privileged functions. Avoid broad service-role access. Use transactional RPCs for financial mutations and compare expected versions. Ensure draft state transitions are atomic (pending → saved/cancelled/expired) and terminal states cannot be replayed. Add cleanup for expired ephemeral state without deleting audit history; no paid scheduler dependency. Keep API contracts typed and validate all inputs. Maintain compatibility with existing rows, old Telegram commands and existing dashboard reads/writes. Backfill categories deterministically without changing historical totals. Verify migrations on fresh and upgraded databases, and document rollback/forward-fix strategy; never drop ledger data as rollback.

## 14. Implementation order and gates

1. Inventory repository, baseline tests, schema and quota behavior; document assumptions and blockers.
2. Establish backup/export inventory and recovery drill before production changes.
3. Add additive category and note schema and deterministic parser; test legacy compatibility and ambiguity handling.
4. Implement confirmation messages, durable edit/undo, idempotency and duplicate review.
5. Implement contact/group management, split methods and debt allocation flows using canonical accounting operations.
6. Implement read-only commands, unified backend history and quota display; retain 10/day.
7. Finish export, recovery documentation and essential compatibility wiring only.
8. Run full regression, security, migration and restore tests; update documentation and prepare release report.
9. Stop and request explicit production approval. Do not deploy automatically or start Phase 3.

## 15. Acceptance test matrix

| Area | Required evidence |
|---|---|
| Parser | Every example in section 4; decimals 12.50 and 0.05; invalid dates, zero, negatives, excessive precision, numeric commas, descriptions containing and/comma, batch limit and atomic failure |
| Notes | Optional/empty/cleared notes; explicit and inferred categories; commas, colons, amounts and financial keywords inside notes; quoted separators; batch atomicity; legacy syntax; length validation; all transaction kinds; note-only edits, stale versions, audit history, search, export/restore, no balance changes or Gemini calls for deterministic input |
| Categories | Explicit override, learned mapping, unknown Other, ambiguous keywords, custom category lifecycle, historical labels, legacy pipe and coverage |
| Routing | Loan/split text cannot become personal expense; unsupported input makes no writes and no AI call |
| Edit/undo | Each field, stale version, cancel, repeated callback, expired state, linked-entry restrictions, audit trail |
| Splits | Equal 1 rupee → 34/33/33 paise; exact/percent/weight conservation; named payer; group expansion; invalid sums and duplicate participants |
| Contacts | Unknown name choices, cancellation, alias collisions, archived contact behavior, no silent merges |
| Debts | Lend 5, return 2 → receivable 3; borrow 4, repay 1 → payable 3; multi-debt allocation, overpayment rejection, explicit netting, reversal ordering |
| Reports | IST midnight, week/month boundaries, previous period, void exclusion, personal share vs cash flow, no debt counted as spending |
| AI | 10 accepted requests, 11th blocked before provider call, concurrent last-slot race, reset across LA DST, existing interval preserved only if present, no automatic fallback, manual unaffected, cancel/failure consumes accepted slot |
| Duplicates | Same update/callback saves once; distinct identical message warns; Save anyway once; Cancel none; legitimate repeat allowed |
| Security | Anonymous and unauthorized Telegram access denied; cross-owner/tampered tokens rejected; RLS and RPC grants; no secrets in logs or client |
| Export/restore | CSV escaping, JSON manifest, encrypted backup, isolated restore, counts and balances match, documented exclusions |
| Compatibility | Existing dashboard loads and writes; legacy commands and Phase 2 flags work; no UI redesign |

Run unit, integration and database tests, lint, typecheck, production build and dependency audit. Add concurrency tests for quotas, callbacks, financial allocations and duplicate delivery. Use synthetic fixtures and mocked Gemini for quota tests to avoid wasting real quota. Perform real Telegram button and mobile browser smoke tests where access allows; distinguish automated evidence from manual evidence. Do not claim a test passed if it was not run. Production smoke tests, if later authorized, use minimal synthetic amounts and clean up by voiding settlements first, then loans/shared/personal entries, archiving only zero-balance test contacts. Preserve audit history and original data.

## 16. Documentation and delivery

Update USER_GUIDE.md, SETUP.md, environment template and a new Phase 2.5 release/backup runbook. Document supported syntax, optional note syntax and editing/search/export behavior, category rules, confirmation flows, quota behavior, export and recovery, known limitations and feature flags. Provide concise user-facing Telegram help. Report exact changed files, migration numbers, commits, tests and results, actual quota enforcement location, interval finding, provider free-tier constraints, backup/restore evidence, manual tests still needed, and any deviations from scope. List required Vercel/Supabase configuration changes without exposing secret values. Include deployment sequence, compatibility/rollback plan and explicit production approval checkpoint.

## 17. Final decisions and assumptions

User explicitly approved keeping 10 AI requests/day, retaining the 15-second interval only if already present, and postponing dashboard UI improvements until backend completion. All other previously proposed V2.5 capabilities are included. User additionally approved separate optional transaction notes using colon syntax, editable, searchable, exported and audited across personal/shared expenses and debt operations. The 500-character limit and quoted-note escaping rules are proposed implementation defaults. Defaults inferred from the earlier recommended choices: instant unambiguous personal entries, confirmation for AI/splits/debts, explicit /ai only, Monday-start week, conservative category learning and a proposed five-minute duplicate window. Exact implementation identifiers, current schema and deployed behavior must be verified in repository; this plan does not assert they were inspected. Minimal compatibility controls are not permission for a redesign. Escalate material ambiguity or scope changes before implementation. No production deployment or Phase 3 work without separate approval.
