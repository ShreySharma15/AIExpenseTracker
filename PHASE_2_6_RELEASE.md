# Stash Phase 2.6 — local preview and release checkpoint

December 1, 2026 (Asia/Kolkata). **Local development only. No production release is authorized.** Existing production remains ExpenseTracker Phase 2.5. Phase 3 has not started.

## Preview

Use `http://127.0.0.1:3101/session` while the isolated preview is running; it opens `http://127.0.0.1:3100/`. This is a disposable synthetic owner, not your production account. No password is required for this loopback fixture. The synthetic session lasts 24 hours from fixture startup; restart the fixture afterward. Both servers bind only to loopback. Never expose these ports publicly.

To restart from the repository in PowerShell:

```powershell
node --disable-warning=ExperimentalWarning --experimental-strip-types scripts/local-smoke.mjs --serve --phase26-fixtures
```

Wait for “Local HTTP smoke passed”, then open the session URL. Restarting discards this fixture, recreates only synthetic records and rebuilds the app. The script explicitly blanks hosted environment values; Gemini is paused locally with cap 0, with the unchanged 10/day policy explained in Settings. Do not use `npm run dev` with production credentials to create preview records.

Sanitized screenshots and machine evidence are ignored under `private/phase26/`; native recovery/concurrency evidence is under `private/native-drills/`. Supplied reference boards are local and ignored because they include personal imagery. Do not add these inputs, private exports, backups, logs or keys to Git.

## Owner review order

1. Home, month arrows, direct month picker, amount privacy, compact transactions, desktop sidebar collapse and mobile floating navigation.
2. Add personal expense; deliberately duplicate it, cancel the warning, then deliberately Save anyway. Check search/details, correction before/after, version history and void.
3. Shared expense: Me plus contacts, group and one-time participant; Equal, Exact, Percentages and Weights. Check ₹1 across three people gives Me ₹0.34/₹0.33/₹0.33 in displayed order. Review payer, personal share, cash and who owes whom. Cancel must create no staged contact.
4. People: contacts/groups/activity, aliases, saved versus one-time, archived outstanding obligations, separate owed/owe totals; settle explicitly. Gross debts remain separate unless you choose Net.
5. Insights and Reports: every chart mode, calendar arrows/day selection, past leap day, custom range and filtered CSV. Full shared bills are different from personal shares; received loans/repayments are not income.
6. Categories, icon/colour picker, aliases, learning/forget, Settings, quota/reset, Export, Telegram guide and Help. Metadata errors keep fields; after a successful metadata operation, use the explicit reload control before another change.
7. Light/Dark/System, hide amounts, keyboard focus/Tab/Escape, small widths/landscape/zoom, offline public shell, update/install controls and Sign out. Edits and downloads intentionally reveal values. Free-text descriptions/notes are not encrypted or redacted by the amount mask.

Only synthetic fixture data may be changed during this preview. Owner visual approval, especially secondary screen compositions and installed-device appearance, is still required.

## New migrations — not applied to production

Apply **014 → 015 → 016 once, only after separate production authorization**:

| Migration | Purpose |
|---|---|
| `202611300014_stash_reads_metadata.sql` | Owner-scoped bounded history/details/aggregates/directories, reliable group allocation reports, nullable curated category/group appearance; recovery format 14 |
| `202611300015_stash_web_reviews.sql` | Private ephemeral reviews, duplicate/stale guards, exactly-once/cancel tombstones, atomic one-time participants, retained personal correction/replay RPC and service-only cleanup |
| `202611300016_stash_catalog_safety.sql` | Owner catalog/learning/style history read and future Other-archive protection |

Migrations 001–013 are unchanged. These migrations do not reclassify old transactions, change paise/date/owner/quota/replay data, or drop existing structures. Ephemeral web reviews are excluded from logical ledger exports; permanent terminal identities remain. Native encrypted public-schema backups include the reviews. Existing scheduler invokes review cleanup through recovery; no new hosted service, Cron job or polling is introduced.

## Required future release gates

No command below is authorization to execute production changes.

1. Obtain owner approval of the complete local preview and independent audit. Verify final source commit, clean working tree, full automated/browser/native evidence and nonempty built-bundle audit.
2. Recheck actual current main/deployment/schema/flags, owner, webhook, scheduler and Free-tier project binding read-only. Do not assume the November 30 baseline still matches live usage.
3. Create a **fresh** TLS-verified consistent native public-schema backup, encrypt it and keep its key separately. Restore into an isolated database; apply 014–016 there; compare original row fingerprints, financial totals, RLS/grants/functions/reconciliation and quota. This is not a full managed Supabase disaster recovery: managed Auth sessions/passwords, Vault, Storage, Cron/net/platform settings are excluded. Same owner UUID is required for logical recovery.
4. Owner must confirm this new archive and its key are retained separately off-device. Historical backup confirmations do not cover a new archive.
5. Separately approve non-forced push/merge, production migration application, deployment and minimal uniquely marked hosted smoke/cleanup. None is authorized in this development task. Preserve existing URLs, project, bot/webhook, owner, scheduler, Phase 2/2.5 flags, Gemini model, Free-only binding, cap 10 and 15-second spacing. No new Phase 2.6 flag or paid service is required.
6. Coordinate the short migration/deployment window. Apply only pending 014–016, verify schema cache/permissions/original rows and deploy the approved commit. There is no build-time automatic migration. Do not reapply 010–013.
7. Verify real hosted login/logout/expiry, all responsive pages/forms, report/export consistency, Telegram signed webhook and actual owner controls, recovery/Cron and quota. Hosted Telegram taps, physical installation and managed Auth are distinct from local mocked-provider/browser tests. Do not claim them from local evidence.
8. Cleanup only approved `Phase26Test` records: reverse settlements first, then source obligations/expenses; archive zero-balance test contacts/groups/categories and forget only synthetic rules. Retain audit/replay history, compare real records against a coordinated baseline and reconcile. Never reset the ledger or quota.
9. Create `PHASE_2_6_PRODUCTION_ACCEPTANCE.md` **only after these hosted checks actually occur**. It is intentionally absent now.

## Rollback safeguards

Retain additive schema and every legitimate new record. Redeploy a reviewed compatible app or restrict the affected write workflow; do not drop tables/columns, reapply migrations, delete real records or restore over production.

Recovery format 14 accepts old format 13 in the new code. An older deployed app that accepts only format 13 may not generate/validate the new logical export after migration014. A rollback must therefore retain the new compatible recovery/export code or use the reviewed current local backup tooling, and explicitly verify exports. Do not claim full old-binary compatibility for the logical-export path. Financial source tables and existing Telegram financial RPCs remain compatible.

Current source/audit/evidence status is maintained in `PHASE_2_6_PROGRESS.md`, `PHASE_2_6_REQUIREMENTS_MATRIX.md` and `PHASE_2_6_INDEPENDENT_AUDIT.md`. Any pending or failed gate remains a release blocker.
