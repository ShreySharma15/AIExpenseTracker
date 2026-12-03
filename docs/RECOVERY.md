# Backup, recovery and rollback

Financial exports and native database archives have different coverage. Neither is a promise of whole-platform recovery. Never restore over production or reset live data without a separately reviewed and approved plan.

## Financial export

Export provides private CSV and a checksummed JSON recovery bundle. Current logical schema15 contains the financial/catalog/replay table inventory, metadata and audit history required by the compatible adapter. Older13/14 bundles permit only explicitly missing nullable additions. Use current recovery tooling and an isolated compatible target; old applications cannot safely read new metadata/pending interaction forms.

The bundle excludes Auth credentials, hosted configuration, Vault values, Telegram/Vercel/Google settings, raw notification subscription credentials and notification queue state. A notification history export is not added to a financial download. CSV category/total/daily sections are different views of the same amounts: do not add them together.

The bounded local backup tool writes only under ignored private/ or backups/, refuses overwrites and restricts Windows ACLs. Example placeholders (never actual key material):

```powershell
npm run backup -- keygen --keyfile private/recovery.key
npm run backup -- encrypt --keyfile private/recovery.key --input private/financial-export.json --output backups/financial-export.enc
npm run backup -- drill --keyfile private/recovery.key --input backups/financial-export.enc
```

The logical drill decrypts/verifies and restores only an isolated PGlite target. Protect and remove plaintext when no longer needed. Encryption alone does not prove database or managed Auth restoration.

## Native public-schema backup

Use a compatible PostgreSQL client, direct/session-pooler connection, TLS verification and restricted private service/password files. Never put passwords in command arguments/history. Do not use transaction pooling for pg_dump. Native custom-format `--schema=public` archives cover all public tables/functions/policies/grants, including sensitive operational notification subscriptions after020. Preserve role/extension dependencies and verify exact tables, sequences, functions, RLS/ACLs and financial projections in a fresh isolated target.

Managed Auth/user passwords, Vault, Storage objects, Cron/pg_net schemas, platform owners, Vercel/Telegram/Google configuration and VAPID private keys remain separate recovery dependencies. Stubbed local Auth UUIDs do not prove hosted login recovery. Retain encrypted archive and key in separate secure off-device locations; every new archive requires its own retention confirmation before a production change. Existing archives are not moved, overwritten or deleted by repository cleanup.

`native-production-recovery.mjs` is version/profile guarded. Historical capture profiles intentionally reject already-upgraded sources; do not bypass them or rerun a pre-upgrade profile blindly. A new release needs a reviewed profile for its actual source/target, fresh consistent baseline, verified isolated restore/rollback and zero unexpected drift. The `--phase262` profile accepts only the 001–019 source catalog, rehearses pending 020–021, and supports a loopback-only `rehearse` mode that verifies transactional rollback against its restored baseline. It deliberately rejects already-upgraded production sources; do not treat it as a generic current-schema capture profile. `native-verify.mjs` without --restored uses synthetic localhost-only databases; a restored private database is a separately scoped operation, not development data.

## Verification and cutover

1. Inventory actual schema, table/FK dependencies, applied catalog markers and data drift read-only. Manual SQL execution may not populate CLI migration history; never infer pending state solely from that table.
2. Capture a consistent encrypted archive and verify authenticated decryption plus isolated restore. Keep keys separate; do not upload them.
3. Rehearse pending migrations and rollback against a verified isolated target. Reconcile original financial, metadata, quota and permanent replay records before/after.
4. Obtain explicit release authorization and current archive/key off-device retention confirmation. Verify no pending jobs/leases or unexpected activity under the approved maintenance/drain procedure.
5. Apply only pending reviewed files once, in order and transactionally where supported. Validate catalog, grants, RLS, reconciliation and preserved records before reopening.
6. Verify actual deployment/owner flows/HTTP recovery and approved synthetic scope; record UI/API/mock evidence separately. Restore normal availability after safe cleanup.

## Notification recovery and compatibility rollback

Restore with STASH_NOTIFICATIONS_ENABLED=false. Expire stale queued/claimed/attempted delivery work, treat potentially sent attempts as uncertain, and deliberately rearm consent/devices rather than replaying a restored backlog. VAPID key rotation requires new subscription generation/re-enrolment. Never include private push credentials in financial CSV/JSON.

Prefer roll-forward or reviewed compatibility rollback retaining current financial mutations, bot durable-pointer handling and schema15 export/import support. Disable optional notification gates while keeping additive tables/RLS/audit and existing data intact. Do not drop schema, restore an old database over new records, erase replay identities or reset quota. A historical clean-start reset was one-time and is not a supported routine recovery operation.
