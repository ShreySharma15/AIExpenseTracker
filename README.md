![Stash — exact finance and clear settlement paths](docs/assets/banner.svg)

<p align="center"><img src="public/stash-wordmark.svg" alt="Stash" width="220"></p>

# Stash

**Spend smarter. Settle easier. Stay in control.**

A privacy-focused personal finance PWA with conversational Telegram entry, exact shared expenses and a responsive financial dashboard. Built for one owner, with clear balances and an audit trail.

![Next.js](docs/assets/badges/nextjs.svg) ![TypeScript](docs/assets/badges/typescript.svg) ![PostgreSQL](docs/assets/badges/postgresql.svg) ![Supabase](docs/assets/badges/supabase.svg)

## What Stash does

- Record personal expenses through Telegram or the dashboard, including dates, categories and optional notes.
- Split shared bills equally, by exact amounts, percentages or weights, with every paise allocated.
- Manage contacts, aliases and reusable groups; track lending and borrowing separately from spending.
- Record partial/full repayments and explicit netting through reviewed obligation allocations.
- Explore personal spending, cash movement, category breakdowns, interactive glass bubbles and group reports.
- Correct records with audited revisions, guarded replacements and canonical voids.
- Install the Android-friendly PWA, use desktop layouts, and switch Light/Dark/System themes.
- Export financial CSV/JSON and verify encrypted backups with isolated recovery tooling.
- Optionally invoke AI explicitly in Telegram; deterministic entry, reports and calculations use no AI.

**Released baseline: 2.6.2.** Smart-notification infrastructure, all-time Insights, destination skeletons, checkbox settlements, metadata alignment and semantic financial colours are deployed. Notifications require explicit owner consent; Telegram is a separate opt-in. Actual Android receipt remains pending a device test. Development-preview delivery is simulated. See [CHANGELOG](CHANGELOG.md).

## Product screenshots

Curated screenshots below show the isolated preview using fictional records. Notification delivery is simulated; no real account data is published.

| Mobile Home                                       | Insights                                                    |
| ------------------------------------------------- | ----------------------------------------------------------- |
| ![Mobile Home](docs/screenshots/mobile-home.webp) | ![All-time Insights](docs/screenshots/mobile-insights.webp) |

| People                                                | Explicit netting                                         |
| ----------------------------------------------------- | -------------------------------------------------------- |
| ![Fictional contacts](docs/screenshots/contacts.webp) | ![Explicit netting draft](docs/screenshots/netting.webp) |

![Desktop dashboard](docs/screenshots/desktop-home.webp)
![Local notification settings and simulated previews](docs/screenshots/notifications.webp)

## Engineering at a glance

Exact allocations preserve integer paise across equal, weighted, percentage and explicit splits. Shared expenses count only the owner's share as personal spending; loans, repayment and netting keep cash movement distinct from balances. Reviewed confirmation, durable inbox identities and audited revisions connect the web and Telegram workflows. The PWA provides an installable interface and public offline fallback rather than offline ledger editing.

![Stash source-based architecture](docs/assets/architecture.svg)

*Diagram reflects the current source, not proposed production infrastructure.*

## Architecture

```mermaid
flowchart LR
  Owner[Owner / Android PWA / desktop] --> App[Next.js App Router]
  Owner --> Bot[Private Telegram bot]
  Bot --> Inbox[Authenticated webhook + durable inbox]
  Inbox --> Logic[Deterministic parsing and financial rules]
  App --> Logic
  App --> Auth[Supabase Auth / owner check]
  Logic --> DB[(Supabase PostgreSQL / RLS)]
  Logic -. explicit opt-in only .-> AI[Gemini Free tier]
  Cron[Supabase Cron + pg_net] --> Recovery[Protected recovery worker]
  Recovery --> Inbox
  DB -. spending signals .-> Outbox[Consent-gated notification outbox]
  Recovery --> Outbox
  Outbox -. explicit owner consent .-> Channels[Web Push / opted-in Telegram]
```

Financial amounts use integer paise and Asia/Kolkata ledger dates. Shared expenses count only the owner's share as personal spending. Loans, repayments and netting have separate cash/balance effects. PostgreSQL validates ownership, allocations, versions and replay identities at confirmation. [Architecture](docs/ARCHITECTURE.md).

## Technology

Next.js 16, React 19, TypeScript, Tailwind CSS 4/custom CSS, Lucide/Radix components, Supabase PostgreSQL/Auth, grammY/Telegram Bot API, Zod, and an optional Gemini Developer API integration. Tests use Node's test runner, PGlite, native PostgreSQL, Playwright and axe. Hosting targets Vercel and Supabase. The notification candidate uses VAPID/Web Push and the existing recovery scheduler.

## Get started

Prerequisites: Node.js 22 or newer satisfying package.json, npm, and Git. Native recovery drills additionally need a compatible PostgreSQL client/server. Production services are unnecessary for the isolated preview.

```sh
npm ci
npm test
npm run lint
npm run typecheck
npm run build
```

For a connected development environment, copy `.env.example` to ignored `.env.local`, provision an isolated owner/database/bot, apply the reviewed migrations in order, then run `npm run dev`. Never point development tests at production. `npm run build` reads local environment files; use the isolated harness below when preparing a sanitized preview.

```sh
node --conditions=react-server --disable-warning=ExperimentalWarning --experimental-strip-types scripts/local-smoke.mjs --serve --visual-fixtures --phase262-fixtures
```

Wait for **Visual preview ready**, then open `http://127.0.0.1:3101/session`. It signs into a disposable fictional owner and redirects to `http://127.0.0.1:3100/`. No password or production credentials. Hosted settings are blanked, AI is paused and notification transports are mocked. Bind only to loopback. Stop with Ctrl+C; restart recreates the disposable data. [Detailed setup and release gates](docs/SETUP.md).

## Telegram examples

Fictional contacts must be saved or explicitly resolved before a financial Save:

```text
150 lunch
/add 12.50 tea | Food
200 groceries: "bread; milk"; 80 auto: office
/people add Rahul
/groups add Roommates | Rahul, Karan
900 dinner split Rahul, Karan
900 dinner split exact me 300, Rahul 400, Karan 200
lent Rahul 500: travel advance
Rahul returned 200
settle Rahul
/quota
```

Personal deterministic entries may save immediately; shared expenses, debts, AI and management workflows require review and Save. The website uses Review → Confirm. Editing a Telegram message does not edit the ledger. [All commands and user guide](docs/USER_GUIDE.md).

## Security and privacy

Single configured owner; no public signup. Authenticated server checks, owner-scoped RLS/RPCs, durable idempotency, audited corrections and explicit financial review protect the ledger. They are not a substitute for secure credentials, device access and verified recovery.

Gemini remains `gemini-3.5-flash-lite`, Free-tier-only, at most 10 accepted requests/day with 15-second spacing and the existing Los Angeles quota reset. No paid fallback, automatic model switch or background AI. Free-provider data-use limitations apply; use deterministic entry for sensitive information. PWA offline support is a public fallback screen, not offline finance editing.

[Security](docs/SECURITY.md) · [Recovery](docs/RECOVERY.md) · [Notifications](docs/NOTIFICATIONS.md) · [Maintenance](docs/MAINTENANCE.md)

## Status and contributing

No production changes are authorized by cloning this repository or running tests. Future migration/deployment safeguards and deferred device acceptance are documented in [Setup](docs/SETUP.md). Receipt/voice ingestion, banking integrations, multi-owner collaboration and Phase 3 are not implemented. No open-source licence is added by this documentation change.


[Technology icon notices](docs/assets/badges/THIRD_PARTY_NOTICES.md).
