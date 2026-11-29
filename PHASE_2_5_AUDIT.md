# Phase 2.5 independent pre-production audit

Date: 29 November 2026, Asia/Kolkata. Recommendation: **Not ready**.

Reviewed branch `codex/phase-2-5`, HEAD `9445ab24293f79fd8569136738d0853566a6a68d`, against production baseline `df60713e13bb8ff841fb3bd2f13e36cc395cc4b5`. Initial tracked working tree was clean. Diff: 53 files, 4,554 insertions and 53 deletions. This audit adds this report only to the tracked deliverables; application code, migrations and tests were not corrected. No push, merge, deployment, production migration, environment change, webhook change, production financial test, live Gemini request or paid service was performed.

## Scope and evidence

Read the complete approved implementation plan, progress record, release record, backup runbook and USER_GUIDE. Inspected the actual diff, new domain/server/Telegram/export code, migrations 010–013, affected dashboard actions/forms, existing accounting/authentication/quota/recovery code and tests. Previous completion reports were treated as claims to check.

Evidence labels below:

- **Confirmed:** reproduced using synthetic data/local RPCs, or directly established by the code and its caller.
- **Release gate:** missing evidence or prerequisite; not a claim that hosted production is defective.
- **Unverified:** live behavior not established in this audit.

Severity measures release impact. No Critical finding was established. The findings comprise two High release gates, seven Medium findings/gates and one Low verification-tool defect. This is not a guarantee that undiscovered defects are absent.

## Browser access and production state

Authenticated access was verified through the existing Brave window, not inferred from tab titles:

| Service | Observed evidence | Limits |
| --- | --- | --- |
| Vercel | Project overview loaded authenticated; Hobby scope; production deployment Ready; source `main`, commit `df60713`; production domain `expensetracker-psi-bay.vercel.app` | Did not reveal secrets, change settings or redeploy. Actual environment flag values and runtime behavior were not newly verified. |
| Supabase | Authenticated `personal-expense-tracker` project; SQL Editor accessible with Primary Database / postgres role; Connect dialog exposes direct and session methods | Did not execute production SQL or read financial rows. Actual installed schema/functions/policies/server version remain unverified in this audit. The prior 001–009 claim is not substituted for a fresh catalog check. |
| Telegram | Authenticated web session opens ExpenseTrackerBot conversation and existing expense reviews/confirmation | No message sent and no financial/cancel button clicked. This proves conversation access, not Phase 2.5 hosted acceptance. |

Supabase Connect explicitly showed direct IPv6 connection on port 5432 and free IPv4 session pooling. Direct host is `db.onzcffrtklbiwkithpcm.supabase.co`; session host is `aws-0-ap-northeast-1.pooler.supabase.com`, database `postgres`, port 5432, user `postgres.onzcffrtklbiwkithpcm`. These are connection identifiers, not credentials. The password was a placeholder, not available through the authenticated browser session. Do not select the paid IPv4 add-on.

## Findings

### A01 — High — Current production backup/recovery gate is unsatisfied

**Status:** Release gate, confirmed missing local prerequisites; current production backup coverage is unverified.

**Affected:** `docs/PHASE_2_5_BACKUP.md:15`, `docs/PHASE_2_5_BACKUP.md:41`; release sequencing at `docs/PHASE_2_5_RELEASE.md:68`.

**Evidence/reproduction:** `Get-Command pg_dump,pg_restore,psql,docker,supabase -ErrorAction SilentlyContinue` found none on PATH. No database-native production connection or isolated native restore was established. The preserved old backup is documented as Phase 1 only. The schema-13 JSON endpoint requires the very migrations that must first be backed up. The successful test-suite recovery drill restores synthetic application data into PGlite with an Auth UUID stub, not current production into Supabase.

**Impact:** Migrations would change the production recovery surface without a freshly demonstrated way to recover current Phase 2 records, authentication dependencies, functions and policies. An old Phase 1 snapshot cannot protect later shared/debt records.

**Fix:** Complete the native encrypted archive and isolated restoration procedure below, record its actual capture time/hash/coverage, and accept explicitly documented platform exclusions before approving migrations. No paid backup service is required.

### A02 — Medium — Quoted-note batches fail in Telegram routing

**Status:** Confirmed, actual Telegram25 engine plus isolated RPCs.

**Affected:** `src/domain/phase25-intents.ts:59`, called before personal parsing at `src/server/telegram/phase25-engine.ts:452`.

**Reproduction:** Send `200 groceries: "bread; milk"; 80 auto: office`. `parsePersonalInput` returns two correct expenses. `parseFinancialIntent25` first calls `extractNote` on the entire message, treating everything after the first colon as one note, then returns an ambiguous result: `Close the quoted note.` The engine returns that error and never reaches the valid personal parser. The same problem affects `/add` with such a batch because extraction happens before the explicit-command early return.

**Impact:** A documented, explicitly approved notes/batch format is unusable. Pure personal-parser tests pass while real routing rejects the same input. No partial write was observed.

**Fix:** Preserve command precedence and identify batch boundaries before applying single-financial-intent note extraction. Do not interpret a personal batch's entire suffix as one note. Add engine-level tests for quoted semicolon/newline batches, `/add`, malformed quotes and notes containing debt keywords.

### A03 — Medium — Notes CSV overwrites historical notes with the current note

**Status:** Confirmed with real isolated ledger/note revisions.

**Affected:** `src/domain/recovery.ts:53`.

**Reproduction:** Create a loan with `OLD NOTE`; note-only edit to `NEW NOTE`; export `scope=notes`. JSON correctly retains version 1 `OLD NOTE` and version 2 `NEW NOTE`. CSV spreads the revision row and then overwrites `note` with `event.note`, producing `NEW NOTE` for both versions. Both rows are also labelled active, obscuring revision status.

**Impact:** The documented note-history CSV misrepresents audit history. JSON recovery remains correct in this reproduction; this is not demonstrated database data loss.

**Fix:** Preserve the revision's own note and timestamp in notes scope, use a separately named current-note field if needed, and distinguish historical/current/voided state. Assert exact old/new note values in CSV tests, rather than only presence of generic history/status strings.

### A04 — Medium — Shared-expense grammar accepts an unsupported currency as INR

**Status:** Confirmed through parsing, preview and financial Save on synthetic data.

**Affected:** `src/domain/phase25-intents.ts:59` and the shared grammar beginning at `src/domain/phase25-intents.ts:100`.

**Reproduction:** With saved contact FlagTest, send `900 USD dinner split Me, FlagTest`. It previews `USD dinner · ₹900.00`, Me ₹450 and FlagTest ₹450, then saves the INR shared entry. Personal parsing has an explicit unsupported-currency check; financial-intent parsing does not apply it.

**Impact:** Currency-marked input can be recorded with incorrect accounting meaning. Review reduces the risk but does not satisfy the INR-only/reject-unsupported-currencies invariant.

**Fix:** Apply common currency/financial-clause ambiguity validation to all deterministic financial grammars before staging. Keep currency words in notes literal. Add shared/debt routing tests for USD/EUR codes/symbols and conflicting amounts/dates; do not silently strip currency markers.

### A05 — Medium — Pending management callbacks bypass the Phase 2 pause

**Status:** Confirmed through actual engine and isolated database.

**Affected:** `src/server/telegram/phase25-engine.ts:260` and `src/server/telegram/phase25-engine.ts:275`.

**Reproduction:** With Phase 2 enabled, stage `/people add FlagTest`. Disable Phase 2 while keeping Phase 2.5 enabled, then click the old Save. The callback guard checks shared/lend/borrow/receive/repay/net/void/note but not `person_add` or other contact/group management actions. The contact is created. The reply reports `Saved` while normal `/people` is disabled.

**Impact:** Pausing Phase 2 does not reliably pause its staged management writes. This is a feature-flag regression, not an unauthorized-user exploit.

**Fix:** Centralize action-to-feature authorization and recheck all contact/group/debt actions at final callback execution, including management and relevant controls. Test pending callbacks across every supported flag transition. Preserve safe cancellation when a feature is disabled.

### A06 — Medium — Duplicate warning omits the previous note and matched record details

**Status:** Confirmed engine response.

**Affected:** `src/server/telegram/phase25-engine.ts:71`–73; evidence is available from `supabase/migrations/202611290011_telegram_interactions.sql:245` onward.

**Reproduction:** Save `0.05 tea: original duplicate note`, then send `0.05 tea: changed duplicate note` as a new message. The warning says to check all entries/notes but shows only `changed duplicate note`; the earlier note is absent. SQL returns duplicate evidence containing the matched ID/note, but render uses only evidence length.

**Impact:** The user cannot compare note differences from the warning as required by plan section 11. Legitimate repeated purchases versus accidental duplicate entry become harder to distinguish.

**Fix:** Render bounded matched-entry date/amount/description/category/note context, including within-batch match positions, without exposing ordinary internal IDs. Add an engine assertion that both original and incoming notes appear; retain one-time Save anyway semantics.

### A07 — Medium — Shared replacement loses a renamed/archived category selection

**Status:** Confirmed source defect; browser submission after category lifecycle change was not executed.

**Affected:** `src/app/people/page.tsx:66`, `src/app/people/page.tsx:200`, `src/app/people/split-form.tsx:52`, `src/app/people/actions.ts:68`.

**Reproduction:** Record a shared expense in custom category Hobbies; rename it Leisure or archive it; open Replace expense. The original retains historical label Hobbies, but options contain only current active names. The select's default `Hobbies` has no matching option. A native single select falls back to an available option; submission can replace the expense under that unrelated category. Unlike the personal form, this form does not include the original label or resolve its stable ID for selection.

**Impact:** Financial replacement can silently change classification, affecting reports and historical continuity. Amount/share arithmetic is not implicated.

**Fix:** Carry stable category identity into replacement forms, preserve or deliberately resolve the original selection, and require an explicit decision when an archived category cannot be reused. Add a rendered form/submission test covering rename and archive, and ensure replacement preserves notes and allocations unless intentionally changed.

### A08 — High — Real multi-connection concurrency and hosted migration acceptance remain unproven

**Status:** Release gate, not a confirmed race or accounting corruption.

**Affected:** `tests/helpers/isolated-db.ts:6`, `tests/phase25-telegram.test.ts:59`, `docs/PHASE_2_5_RELEASE.md:86`.

**Evidence:** Concurrency assertions use competing promises on a single PGlite instance. They establish replay behavior under serialized statements, not independent PostgreSQL sessions waiting on advisory/row locks. Migrations were independently exercised on fresh/upgrade synthetic fixtures, but not against a restored production catalog with managed roles, extensions, actual grants and independent connections.

**Impact:** The financial/quota/preview invariants are central release promises. Passing local tests cannot establish actual lock ordering, timeout/deadlock behavior, competing payments, metadata races or production schema compatibility.

**Fix:** After A01, restore to an isolated native PostgreSQL/local Supabase target. Use separate connections for last quota slot, same callback, distinct identical purchases, two repayments against the same remaining debt, source void versus payment, note edit versus void, group/contact changes versus confirmation, and old/new writer overlap. Assert one financial effect, nonnegative balances, split conservation, quota ≤10, stale rejection and reconciliation after each race. Verify migration 010–013 preservation against the restored data/catalog before any production application.

### A09 — Medium — Independent build, dependency and hosted billing gates are incomplete

**Status:** Release gate/unverified environment behavior; no application build defect established.

**Affected:** `package.json:12`, `scripts/local-smoke.mjs:76`, `src/server/ai/gemini.ts:17`, `docs/PHASE_2_5_RELEASE.md` hosted acceptance.

**Evidence:** Independent lint/typecheck and 32 tests passed. The synthetic build/HTTP fixture failed twice at startup because Turbopack could not connect to its spawned CSS/PostCSS Node worker (`node process exited before we could connect ... exit code: 0`), including an approved outside-sandbox retry. HTTP/browser smoke did not run in this audit. `npm audit` failed DNS resolution; its outside-sandbox retry was not executed because automatic approval review could not complete due to usage limit. Earlier reported passes are retained as previous evidence, not newly passed checks.

The Gemini code pins the model, explicit route and policy flag; it cannot inspect the upstream project's linked billing state. Official pricing offers free text input/output for the selected model, but this audit did not access Google project billing/quota. The app flag alone cannot establish strict free-tier project configuration.

**Impact:** Current deployment build reproducibility, current advisory status and actual provider free-tier account configuration remain unknown. No paid fallback or model substitution was found, and no live AI quota was consumed.

**Fix:** Resolve the local worker execution issue or obtain a clean isolated CI build of the reviewed commit, then repeat the synthetic HTTP smoke and public bundle inspection. Re-run the registry advisory check when access is available. Privately verify the API key's project has no linked paid billing and supports the pinned model; leave AI disabled if that cannot be established. Complete hosted Auth/mobile/Telegram/recovery checks on a safe target before final acceptance. Do not upgrade a plan to unblock these checks.

### A10 — Low — Release audit succeeds when zero public bundles were inspected

**Status:** Confirmed tool output.

**Affected:** `scripts/audit-release.mjs:27`–33 and `scripts/audit-release.mjs:47`.

**Reproduction:** Run the audit after the failed build or before building. It reports `Release audit passed ... 0 client bundles` and exits successfully because directory-read errors become an empty list.

**Impact:** A green exit code can be mistaken for a client-secret scan even when no client assets exist. The printed count makes the limitation visible, but automation can overlook it.

**Fix:** Require expected built artifacts for a release-mode client audit, or offer explicit source-only mode with a distinct result. Test missing build output and ensure it cannot satisfy the release bundle gate.

## Requirement coverage

| Requested review area | Assessment and implementation evidence | Remaining issue/gate |
| --- | --- | --- |
| 1. Approved requirements | Most backend capabilities exist in actual code, including durable flows, reports, categories, exports and recovery. No dashboard redesign/Phase 3 found. | “Entire scope complete” is overstated by A02–A07; release gates remain. |
| 2. Deterministic parser/ambiguity | Pure typed parser validates decimals, grouped amounts, dates, batches and multiple amounts; financial intent routes before personal; no automatic AI fallback. | A02, A04; test whole routing, not only component parsers. |
| 3. Categories/learning | Stable IDs, owner catalog/aliases, exact normalized learning; explicit > learned > keyword > Other. Deliberate changed category teaches; note-only does not. Renames retain labels and old records. | A07; custom alias collisions are rejected; archived fallback Other can become unavailable, which is disclosed and fails closed. |
| 4. Notes/edit/search/export | Nullable 500-codepoint notes, quotes/escapes, note-only event versions, revision retention, personal/unified search and private downloads implemented. | A02, A03, A07; A06 reduces comparison quality. |
| 5. Paise accuracy | BigInt decimal parsing and allocation; SQL bigint/numeric arithmetic; exact conservation and largest-remainder rounding. 0.05 and 1 rupee split verified by tests. | No floating-point monetary defect found; unsupported-currency meaning in A04. |
| 6. Spending versus cash/debt | Reports use personal share; loans/repayments/netting do not contribute spending; cash paid/received and gross balances separate. Voids excluded. | Real restored-ledger comparison pending A01/A08. |
| 7. Four split methods | Equal/exact/percent/weight grammars and canonical allocator; count/unique participants/payer validation; group expansion and guard. | Native concurrent confirmation/group change acceptance pending. |
| 8. Debts/allocations/netting | Direction preserved; explicit selected obligations, overpayment/date/same-person validation; equal opposite netting; dependent reversal ordering. | A08; displayed previews need hosted acceptance. |
| 9. Atomicity/concurrency | SQL transactions, durable idempotent mutation results, owner advisory locks, canonical Phase 2 locking, staged contacts rollback. Batch errors write nothing in fixtures. | A08. Direct dashboard management still uses existing table/RPC paths, so include them in races. |
| 10. Callback security | Opaque short UUID tokens, server-side owner/action/expiry/guard, expected entity versions, immutable choices, stale/replay rejection. Incoming sender and private chat checked. | A05; hosted stale/replay button behavior unverified. |
| 11. Duplicate detection | Five-minute financial-field match and within-batch matching under owner lock; warns rather than merges; Save anyway/cancel and transport idempotency distinct. | A06; real distinct simultaneous-message race pending. |
| 12. Supabase security | New tables enable RLS; raw callback tables deny authenticated/service direct reads; definer functions pin empty search_path; public/anon grants revoked; owner parameters checked; route verifies actual owner session. | No confirmed cross-owner bypass found. Managed hosted grants/default privileges and function ownership not freshly checked. |
| 13. Migrations 010–013 | Transactional ordered files; note/category additions, identity-only category backfill, closed-list constraint replacement, invoker views, explicit function grants. Canonical financial bodies largely reused. | A01/A08. Not generally rerunnable; actual baseline object names/privileges/extensions must be checked. Column/backfill/index locks need a controlled window. |
| 14. Existing production records | Upgrade fixture retains original personal/shared/loan financial fields and accepted quota. Old writers preserve omitted notes. History/voids retained. | A07; restored real data, revisions, repayments, aliases, archived objects and managed catalog upgrade pending. |
| 15. Gemini quota/free policy | Existing migration 002 retained: owner advisory lock, 10 configured slots, existing 15-second interval, LA day; Phase 2.5 refuses aiLimit other than 10. Accepted failure/cancel costs slot; manual/report/edit uses none; timezone-aware IST reset. | A09 upstream billing; real last-slot race A08. SQL reserve accepts caller limit but is restricted service RPC; actual engine supplies 10. |
| 16. CSV/JSON security | Owner-authenticated no-store attachment, no public storage; CSV quoting/formula protection; exact money strings; version/count/checksum; snapshot is one stable SQL read. | A03; 4 MB response cap and full snapshot materialization limit scalability. Large backups must use native tools. |
| 17. Backup/recovery | AES-256-GCM, random nonce/key, authenticated header/tag, no-overwrite/restricted file output; wrong-key/tamper and exact logical restore tested. | A01; no fresh current production/native platform recovery. |
| 18. Test quality/edge cases | Independent 32/32 pass; meaningful DB constraints/RLS/reconciliation tests and synthetic encryption CLI drill. | Component test gaps A02–A07; serialized concurrency A08; artifact false positive A10. |
| 19. Deployment/flags | Server-only Phase 2.5 default false; endpoints return 404 disabled; old path retained; migrations before flag; no new hosted secrets. Route budgets/recovery endpoint preserved. Vercel actual production baseline verified. | A05/A09; actual deployed flags, scheduler responses, session refresh and preview secret scoping unverified. |
| 20. Phase 1/2 preservation | Existing tests pass; baseline migrations retained; additive fields; legacy correction/add and old callback handlers remain; dashboard layout/totals/navigation preserved. | Not all flag/category-lifecycle transitions are preserved (A05/A07). Native restore and hosted old-client checks required. |

## Independently executed checks

| Check | Result |
| --- | --- |
| Git branch/HEAD/status and baseline diff | Matched supplied commit/baseline; clean at start. |
| `npm test` | 32 passed, zero failed/skipped. Disposable PGlite, synthetic records, mocked external services. |
| `npm run lint` | Passed. |
| `npm run typecheck` | Passed. |
| Targeted parser and actual Telegram25/SQL probes | Reproduced A02–A06; no live connections/provider requests. Repro script retained in ignored `private/phase25-audit-repro.mjs`. |
| `scripts/local-smoke.mjs` build/HTTP fixture | Build startup failed twice with local Turbopack worker error; HTTP/browser fixture not reached. See A09. |
| `node scripts/audit-release.mjs` | Source/history/ignore scan passed: 106 tracked files, 202 history objects; zero client bundles (A10). |
| `npm audit --omit=dev --audit-level=low` | Unverified: registry DNS failed; elevated retry rejected by automatic approval review because review usage was exhausted. No new vulnerability count claimed. |
| Existing browser session reads | Vercel, Supabase Connect/SQL Editor and Telegram access verified. |
| Production/native backup and restore | Not performed; prerequisites missing. |

Missing regression cases should directly exercise the defects above. Also include all split methods through the complete engine, archived-category correction/replacement, quote batches through `/add`, duplicate evidence with null/different notes, maximum 12×500-character response budgets, callback replay after reply failure, schema upgrade of every existing financial kind and actual concurrent sessions. Never convert serialized promise tests into a hosted-race claim.

## Production backup blocker: exact resolution procedure

### Required tools and local setup

1. Install free official PostgreSQL client tools: `psql`, `pg_dump`, `pg_restore`; optionally `createdb` for a native local target. Obtain server version with a read-only `SHOW server_version;` in the authenticated SQL Editor or after connecting. Use the same major PostgreSQL client version as the source where practical; pg_dump must not be older than the server major. Keep matching pg_restore available. Tools were absent from PATH in this audit; an off-PATH installation was not exhaustively searched.
2. Use a separate local PostgreSQL server or local Supabase stack for restoration. A local Supabase stack needs its free CLI and Docker-compatible runtime; they are optional for dumping and not currently on PATH. A separate hosted Free target is an alternative only if available within existing free allowance; do not upgrade or create a billable target. Plain PostgreSQL with Auth stubs verifies application recovery but not hosted Auth recovery.
3. Browser access is sufficient to inspect project/connection details and run read-only metadata SQL. It does **not** give libpq credentials, a pg_dump archive, a consistent per-table CSV recovery set or a restorable platform image. Supabase API secret/publishable keys, Telegram tokens and Vercel sessions are not database passwords.
4. Privately configure the existing database password in a local libpq password file. Do not paste it in chat, put it in arguments/URLs, print it, or reset it during this read-only audit. If unknown, retrieve it from the owner's secure store; any later password reset is a separate coordinated production change. Configure host/port/db/user/TLS in `private/pg_service.conf`; configure the exact source and isolated target password entries in `private/pgpass.conf`. Escape `:` and `\` as libpq requires. Use `sslmode=verify-full` and the appropriate trusted certificate/root configuration; do not disable validation to solve connectivity.
5. Restrict the `private` directory and credential files to the current Windows user **before** entering secrets or dumping plaintext. For example, after creating the directory, use `whoami` to obtain the account and `icacls private /inheritance:r /grant:r "ACCOUNT:(OI)(CI)F"`, substituting only the returned account. Verify effective ACLs. Store credentials with a trusted editor/secret manager, outside terminal history. Do not print file contents for verification. Existing ignored paths do not themselves enforce access control.
6. Define two service sections, `expensetracker_source` and `expensetracker_isolated`. Source may use the verified free IPv4 session-pooler parameters above, or the direct IPv6 host if reachable. Use **session mode on 5432**, not transaction mode on 6543. Target must be a separately identified disposable database. The source role needs CONNECT, schema usage and permission to read every selected table/sequence and schema metadata, with full intended RLS coverage; the existing postgres database login is the straightforward privileged source. Stop on privilege errors; do not use `--enable-row-security` to conceal omitted rows.

### Capture and encrypt before migration 010

The following are proposed commands, not commands already executed against production. Run locally after the setup above, using a unique date/time suffix and an existing secure backup key or a newly generated one. Do not overwrite the old Phase 1 backup. Check `$LASTEXITCODE` immediately after **every** external command and stop on failure.

```powershell
$env:PGSERVICEFILE = (Resolve-Path private/pg_service.conf).Path
$env:PGPASSFILE = (Resolve-Path private/pgpass.conf).Path
psql -X --dbname="service=expensetracker_source" -v ON_ERROR_STOP=1 -c "select current_database(), current_user, current_setting('server_version');"
pg_dump --version
pg_restore --version
pg_dump --dbname="service=expensetracker_source" --format=custom --schema=public --no-owner --file=private/pre-phase25-YYYYMMDD-HHMM.dump
pg_restore --list private/pre-phase25-YYYYMMDD-HHMM.dump
npm run backup -- keygen --keyfile private/phase25-native-backup.key
npm run backup -- encrypt --keyfile private/phase25-native-backup.key --input private/pre-phase25-YYYYMMDD-HHMM.dump --output backups/pre-phase25-YYYYMMDD-HHMM.dump.enc
Get-FileHash -Algorithm SHA256 backups/pre-phase25-YYYYMMDD-HHMM.dump.enc
```

Skip keygen if reusing a securely retained key; the CLI refuses overwrite. Its encryption command accepts native archive bytes as well as JSON. Its `drill` command accepts only application JSON and **cannot** restore a pg_dump archive. The 256 MiB input budget applies; for larger archives choose an agreed free authenticated streaming encryption tool (for example age) and verify its decryption/restore before relying on it.

pg_dump provides a consistent database snapshot for the selected objects. For exact contemporaneous source comparisons while writes continue, hold a read-only repeatable-read transaction in one psql session, call `pg_export_snapshot()`, and pass that snapshot identifier to pg_dump with `--snapshot=IDENTIFIER` while the exporting transaction stays open. Run source counts/canonical financial fingerprints in that same transaction; then commit after dump completion. Do not compare a moving live total against a historical snapshot and call drift corruption. Avoid a long open snapshot; a separately approved quiet-write window is an alternative.

Record source project/database identity, server/client versions, start/end/capture time, schema scope, archive size, plaintext hash privately, encrypted hash, row counts, exclusions and restore evidence. Keep source financial verification outputs private. Check the archive table-of-contents includes the expected ledger tables, revisions, people/groups/aliases, quota/drafts/queue state, functions, views, triggers, indexes, constraints, policies and ACLs. Do not suppress ACLs to make restoration appear successful.

### Coverage and exclusions

| Component | Native public archive coverage / required additional recovery |
| --- | --- |
| Personal/shared/debt records | All public tables at capture, including revisions, voids, obligations, allocations, idempotency, quota and operational queue/drafts. Public-only selection is broader than the 19-table JSON export. |
| Schema/security | Public tables/views/functions/triggers/indexes/CHECK/FK/RLS policies and public object grants. `--no-owner` deliberately does not restore source ownership; inspect function owner/definer behavior and desired target ownership explicitly. |
| Migration history | Git 001–013 is retained. A public-only dump does not include `supabase_migrations` metadata; inventory it separately if used. SQL Editor application may not have populated it. |
| Auth | Public foreign keys depend on `auth.users`, and functions depend on `auth.uid()`/`auth.role()`. Public-only dump excludes managed Auth users/identities/password hashes/sessions and Auth configuration. Preserve same owner UUID and privately establish supported Auth recovery. A UUID stub is only a local application drill. |
| Roles/extensions | Database roles, memberships/default platform configuration and schemas such as auth/extensions/vault/cron/net are not covered by `--schema=public`. Inventory exact extension dependencies and custom role grants. Global role export or Supabase CLI `db dump --role-only` is separate; do not blindly recreate managed roles on Supabase. |
| External/platform | Storage file bytes, Vercel environments/domains, Telegram webhook/secret, Google project/key/billing, Vault values, cron job definition and pg_net delivery state require a secure configuration/secret recovery inventory. No app receipt/media functionality exists yet; do not infer Storage is empty without checking. |

If complete project portability is required, supplement the application archive with a supported Supabase Auth/roles/data backup workflow and a separately verified platform configuration recovery. The official CLI workflow splits roles/schema/data and handles managed-schema differences; it also needs database credentials and a local container runtime. Auth exports, where privileges permit, contain highly sensitive password/identity data and must be encrypted immediately. Do not claim full Supabase recovery from public-only pg_dump or from JSON. Missing managed-schema access must remain a stated exclusion until resolved and accepted.

### Isolated restoration and verification

1. Create a clean disposable target at a compatible PostgreSQL version. Verify hostname/project reference/database **independently of the service label**. Keep production credentials out of the target application environment. Disable outbound network/cron/webhooks/provider calls on the target. Never restore cron jobs or Vault destinations that could invoke production. Do not restore into production and do not use `--clean`.
2. Establish prerequisite roles, extensions and compatible Auth functions/users. For plain local application checks, create minimal auth schema/UUID fixtures equivalent to `tests/helpers/isolated-db.ts`, with actual owner UUID obtained privately from the backup. For full local Supabase/hosted recovery, follow its supported Auth data restoration and verify owner login and identical UUID; a newly registered user with a new UUID does not own the restored ledger.
3. Decrypt into a new ACL-restricted path, inspect the TOC, and restore only to the verified target:

```powershell
npm run backup -- decrypt --keyfile private/phase25-native-backup.key --input backups/pre-phase25-YYYYMMDD-HHMM.dump.enc --output private/restore-pre-phase25-YYYYMMDD-HHMM.dump
pg_restore --list private/restore-pre-phase25-YYYYMMDD-HHMM.dump
pg_restore --dbname="service=expensetracker_isolated" --no-owner --exit-on-error --single-transaction private/restore-pre-phase25-YYYYMMDD-HHMM.dump
```

If `CREATE SCHEMA public` conflicts with the target's existing **empty** public schema, inspect a saved TOC list and comment only that redundant schema-create entry, then use `--use-list`. Retain policies/grants/functions/tables. Resolve managed dependencies explicitly; do not ignore restore failures or disable financial constraints. Do not preapply application migrations to a target receiving the complete public schema archive.

4. Compare every application's table row count, deterministic ordered row fingerprints, revisions/current versions, IDs/relationships, dates, labels/notes and void/replacement state against the captured snapshot. Compare personal paise totals and category/month totals, shared personal shares versus cash paid, gross receivables/payables per contact, settlement remaining amounts and exact allocation sums. Run `phase2_reconcile()` as the owner. Referential integrity and reconciliation are both required; reconciliation alone cannot detect a completely omitted valid loan.
5. Compare catalog inventories: tables/columns/types/defaults, indexes/constraints, triggers, views, `pg_policies`, `relrowsecurity`, function definitions/security-definer/search_path, owners and EXECUTE grants/default ACLs. Test actual anon, owner and different-owner roles/sessions; changing only a claim while remaining superuser is insufficient. Verify direct ledger writes and private helpers are denied where intended.
6. On the restored **001–009** target, apply proposed 010, 011, 012 and 013 once, in order. Repeat counts/fingerprints on original financial columns (new nullable metadata/backfilled category IDs may legitimately differ), quota preservation, financial totals, RLS/function checks and `supabase/ops/verify-phase25.sql`. Run application smoke and A08 multi-connection tests there. Do not send target data to the production Telegram bot or real Gemini.
7. Test decryption using the separately stored key copy and verify ciphertext hash. Retain encrypted archive and secure key in separate locations; remove known plaintext copies after the successful drill using verified exact paths. SSD secure erasure cannot be guaranteed by ordinary deletion; prevent extra copies and use encrypted local storage. Preserve the old backup unchanged.
8. Record the drill outcome and explicit Auth/platform exclusions in a release addendum. Only then request a new release decision. These steps resolve A01 only when performed successfully; this document is a procedure, not backup evidence.

## Release sequence after corrections

Resolve A02–A07 with focused approved changes and regression tests; complete A01/A08/A09; make A10's verification limitation explicit or fix it. Re-review the resulting diff. Establish a clean reproducible build and bundle audit. Verify hosted configuration privately, retain both existing feature flags, pinned model, cap 10 and existing recovery destination. Do not push a preview with production secrets merely to obtain build evidence.

Following separate production authorization, keep Phase 2.5 disabled while applying only the verified pending 010–013 files, compare preservation/security checks, reload PostgREST schema, deploy the approved source and enable the flag. A flag pause/forward fix retains schema/data; it is not a complete rollback for new category behavior. Never drop ledger data or overwrite production with a backup as a routine rollback.

**Final recommendation: Not ready.** Most architecture and financial invariants are implemented and local regression passes, but confirmed behavior defects and unfulfilled recovery/concurrency/build/hosted gates prevent independent production approval.

## External references checked

- [Supabase backup and restore using CLI](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore): managed restore workflow and dependency handling.
- [Supabase database connections](https://supabase.com/docs/guides/database/connecting-to-postgres): direct versus pooler methods; the actual project's free session option was also observed in-browser.
- [Supabase database backups](https://supabase.com/docs/guides/platform/backups): recommends manual exports for Free projects.
- [PostgreSQL pg_dump](https://www.postgresql.org/docs/current/app-pgdump.html): consistent archive behavior, client compatibility and selected-schema dependency limits.
- [Gemini pricing](https://ai.google.dev/gemini-api/docs/pricing): selected model lists free input/output; this is not account-specific billing proof.
- [Gemini billing](https://aistudio.google.com/docs/billing): project/tier/billing relationship; verify the actual key's project privately.
