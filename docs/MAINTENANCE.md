# Development and maintenance

Use a development branch and follow [AGENTS.md](../AGENTS.md). Check Git status, stage relevant maintained files explicitly, inspect the staged diff and run applicable checks. Internal plans, progress, audits and release evidence belong in the private external archive or ignored private/ workspace. The archive contains byte-verified originals; Git history is not the only copy.

## Repository map

| Path                               | Purpose                                                                     |
| ---------------------------------- | --------------------------------------------------------------------------- |
| src/app, src/components            | App Router pages/actions/APIs, PWA and UI                                   |
| src/domain                         | Deterministic parsing, exact money, allocation/reporting and validation     |
| src/server, src/lib                | Server-only providers, authenticated reads/writes and recovery              |
| supabase/migrations                | Versioned SQL; inspect applied schema before each release                   |
| supabase/ops                       | Reviewed scheduler/verification SQL; execution needs appropriate access     |
| tests                              | Node/PGlite domain, financial, security and integration regressions         |
| scripts                            | Operational backup/recovery, synthetic fixtures, browser/native/audit tools |
| public                             | Brand/PWA/offline assets and original notification artwork                  |
| docs                               | Maintained public setup, architecture, security, recovery and user guidance |
| docs/screenshots                   | Small curated fictional product images only                                 |
| private, backups, external archive | Ignored/restricted local data; never publish                                |

Source-native scripts may retain historical phase names because automation/recovery references depend on them; they are maintained tools, not disposable reports. Do not rename/remove them without checking dependencies. No application directory reshuffle is part of repository cleanup.

## Checks

```sh
npm test
npm run lint
npm run typecheck
npm run build
npm audit
node scripts/audit-release.mjs
```

The final audit scans tracked files, reachable Git blobs/commits, ignore protections and built public JavaScript for configured sensitive values/credential patterns/personal emails. It is a heuristic plus manual review, not a proof that every possible secret or financial fact is absent. --source-only skips artifacts and is explicitly not the final release gate. Never stage reports just to satisfy an audit.

Native synthetic tests require the guarded PostgreSQL 17 cluster on localhost:55432 and private local pgpass; never substitute a hosted connection. Use `scripts/native-verify.mjs` and `scripts/phase262-native.mjs` with the documented Node strip-types/react-server flags. They create disposable synthetic databases and use independent connections. No restored actual financial data in ordinary development. Browser scripts target the isolated preview, block external hosts and save raw screenshots/results under ignored private/.

## Public presentation recommendations

Repository description: **Stash — A privacy-focused personal finance PWA with Telegram expense tracking, shared expenses, debt management and spending insights.**

Suggested topics: personal-finance, expense-tracker, telegram-bot, nextjs, typescript, supabase, postgresql, pwa, finance-dashboard, expense-management.

These are recommendations only; repository metadata/name/visibility/licence is not changed. Keep the existing Stash artwork. A social preview may use a curated fictional desktop screenshot; no private infrastructure/account details. No open-source licence is introduced without separate owner approval.
