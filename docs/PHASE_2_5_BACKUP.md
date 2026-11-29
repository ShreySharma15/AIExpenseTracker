# Phase 2.5 backup and recovery runbook

**Local logical recovery is tested. Full hosted/platform recovery is not yet verified. Do not migrate production until an adequate backup/recovery path is agreed.** All tooling described here is free; do not enable a paid backup plan. Keep the existing pre-Phase-2 encrypted backup unchanged.

## Coverage

| Backup | Includes | Excludes |
| --- | --- | --- |
| Owner JSON logical export, schema 13 | All 19 application ledger/catalog/contact/group/audit/replay/quota tables, stable IDs, relationships, separate notes and note history; consistent SQL snapshot; counts and SHA-256 manifest | Auth credentials/sessions; Vault, storage/platform settings; queue delivery leases; unsaved AI/Telegram drafts; callback/input tokens. Cached response bodies are deliberately null |
| `pg_dump` public-schema custom archive | Current public schema/data, views, functions, triggers, indexes, RLS policies, grants and application tables including operational state | Managed Auth schema/users/password hashes, Vault, storage objects/files, Cron/pg_net schemas, database roles, project API keys, Vercel settings, Telegram webhook configuration, Google billing/project access |
| Git source | Versioned migrations, application code, dependency lockfile, deployment configuration examples, this runbook | All secrets and financial exports |

A logical export cannot recreate a complete Supabase project or reset the owner's password. The isolated drill creates a UUID-only Auth stub, then validates application data and RLS. Hosted recovery must separately preserve/recover the **same owner UUID**, Auth setup, custom roles/grants and the platform configuration. Never claim a complete hosted restore from the JSON alone.

The JSON download is `/api/phase25/export` after migrations/flag activation, with the owner signed in. Save it directly under ignored `private/` (move it there from Downloads if necessary; remove the extra plaintext copy). Before migration 010, this new endpoint does not exist: use the public-schema PostgreSQL archive or an explicitly agreed equivalent current backup. The old Phase 1-only archive does not cover Phase 2.

## Portable encrypted logical backup

From the repository, using Node 22+ and installed dependencies:

```powershell
npm run backup -- keygen --keyfile private/phase25-backup.key
npm run backup -- encrypt --keyfile private/phase25-backup.key --input private/expense-tracker-recovery.json --output backups/phase25-recovery-YYYYMMDD.enc
npm run backup -- drill --keyfile private/phase25-backup.key --input backups/phase25-recovery-YYYYMMDD.enc
```

Generate a key once, then keep a separate secure copy outside this machine/repository. The CLI never prints the key, never overwrites files and never loads `.env.local`. Encryption uses AES-256-GCM with random nonce, authenticated header/tag and an additional plaintext checksum. It decrypts its output in memory to verify encryption before writing. File access is restricted to the current user (Windows ACL or POSIX mode); outputs must be under ignored `private/` or `backups/`. The tool has a 256 MiB input budget; stop and choose an agreed free streaming backup method if exceeded.

`drill` decrypts in memory, checks the manifest and row counts, creates a fresh in-memory PostgreSQL fixture, applies all migrations, restores rows in dependency order and compares every table exactly. It verifies FK/CHECK constraints, historical labels/notes, ledger reconciliation and bounded application reads. It rejects a nonempty target. The automated recovery test additionally verifies wrong-key/tamper rejection, balances, anonymous/cross-owner denial, and refusal to overwrite existing rows. No production database URI is accepted by the restore helper or drill command.

If a plaintext copy is explicitly needed:

```powershell
npm run backup -- decrypt --keyfile private/phase25-backup.key --input backups/phase25-recovery-YYYYMMDD.enc --output private/recovered-inspection.json
```

Remove plaintext after inspection using an exact checked path. Do not commit, email, paste into chat or upload backups/keys. Never put them in public storage or send the entire ledger through Telegram. Losing the key loses the backup; a separate key copy must be tested securely. The local drill fixture's current date is not evidence of a fresh production backup.

## Current public-schema PostgreSQL archive (before approved production changes)

Prerequisites are **not currently available on this machine**: compatible PostgreSQL `pg_dump`/`pg_restore` and an approved direct/session connection with adequate privileges, plus an isolated PostgreSQL/Supabase restore target. No Docker, Supabase CLI or PostgreSQL client was present during implementation. Installing free official tools or creating a separate Free project is a later owner decision; no hosted test credentials are needed for the completed local code/tests.

1. In Supabase **Connect**, select the direct connection or **Session pooler** suitable for the network. Do not use the transaction pooler for this dump. Use a PostgreSQL client compatible with the server major version. Follow [Supabase's backup/restore guidance](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore) and [PostgreSQL pg_dump](https://www.postgresql.org/docs/current/app-pgdump.html).
2. Store connection settings in `private/pg_service.conf` and the password in `private/pgpass.conf`, with current-user-only access. Configure TLS certificate verification appropriate to the supplied Supabase connection. Define services named `expensetracker_source` and `expensetracker_isolated`; the second **must** name a disposable target. Never place passwords in command arguments, shell history, screenshots or this documentation.
3. Set only local paths in this shell:

```powershell
$env:PGSERVICEFILE = (Resolve-Path private/pg_service.conf).Path
$env:PGPASSFILE = (Resolve-Path private/pgpass.conf).Path
pg_dump --dbname="service=expensetracker_source" --format=custom --schema=public --no-owner --file=private/pre-phase25.dump
pg_restore --list private/pre-phase25.dump
npm run backup -- encrypt --keyfile private/phase25-backup.key --input private/pre-phase25.dump --output backups/pre-phase25-YYYYMMDD.dump.enc
```

Stop on any nonzero exit status or permission warning. Verify dump contents privately include migrations' functions/policies/grants and all ledger tables. Do not use `--no-acl` to hide missing privilege recovery; inventory the required managed roles. The archive may contain operational callback/queue secrets, so encrypt it promptly and restrict plaintext access.

4. Obtain the required managed Auth/role dependencies on the isolated target (or recover the existing owner UUID there through a supported Auth procedure). A plain PostgreSQL fixture needs compatible `auth.uid()`/`auth.role()` and Auth UUID references. Do not restore public financial rows against different UUIDs. This dependency is why a successful app-only PGlite drill is not full hosted recovery proof.
5. Verify the target hostname/project reference is isolated, empty and disposable. Inspect the archive list first: if it includes a `SCHEMA public` create entry and the target already has the default empty public schema, save the list with `pg_restore --list private/pre-phase25.dump > private/restore.list`, comment out only that redundant schema-create entry with a leading semicolon, and add `--use-list=private/restore.list` below. Retain all function/table/policy/grant entries. Resolve managed dependencies explicitly rather than ignoring errors. After inspection, restore **without `--clean`**:

```powershell
pg_restore --dbname="service=expensetracker_isolated" --no-owner --exit-on-error --single-transaction private/pre-phase25.dump
```

6. On that isolated target compare original row counts and private checksums; run owner/anonymous/cross-owner checks, canonical totals, allocations/balances, `phase2_reconcile()`, revision history, and application smoke. Apply pending migrations there and repeat preservation checks. Test decryption from the separately stored key. Record backup capture time, source schema, encrypted checksum, tool versions, exclusions and verified restore result **without secret values**.
7. Inventory recovery separately for owner authentication/signup policy, RLS roles, Vault values, pg_cron/pg_net extensions/job, Telegram webhook/secret, Vercel environment variables, app URL and unbilled Gemini project. Store secret recovery material in the owner's secure secret store, not Git or this runbook. The app currently stores no receipt/media files; revisit Storage coverage before Phase 3.
8. Only after the owner accepts the coverage/exclusions and an adequate restore has passed should a production migration be approved. A public-schema dump is not a full Supabase/platform image. Never test restoration over the live project, and never enable paid billing to obtain a backup.

## Incident recovery

Pause new writes, preserve the failed database and audit history, identify the last verified backup's age, and decide the isolated recovery/cutover plan with the owner. Restore first to a separate target, reconcile financial data and any records newer than the backup, recover Auth/configuration securely, then obtain approval for cutover. A feature-flag rollback keeps new data and schema; it does not require restoring a database. Never perform unattended destructive restore or erase financial history as cleanup.
