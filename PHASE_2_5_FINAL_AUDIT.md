# Phase 2.5 final targeted release-readiness audit

30 November 2026, Asia/Kolkata. **Recommendation: Ready with conditions.**

Reviewed `codex/phase-2-5` at `1bef29625a432e4cba1632810c61f0de2e979a24`, including remediation commits `9c2f671`, `ae20877` and `1bef296`, against the original audit checkpoint `9445ab2` and production baseline `df60713`.

**No remaining confirmed Critical or High application defect was identified in the targeted remediation diff.** A02–A07 and A10 can be closed for their original defect scope. The technical application-database backup/restore gate and native concurrency gate now have substantive evidence and need not be repeated merely because the original audit marked them High. Remaining conditions are operational acceptance, retention, release-time preflight and controlled hosted verification, detailed below. This recommendation is not authorization to push, migrate, deploy or run production financial tests.

The tracked working tree was clean at entry. This review creates this report only. Application code, migrations, settings, production records and webhook configuration were not modified. No native database server was restarted, no production connection was opened, and no backup recapture, migration, restore, native race suite, full build or full automated suite was rerun.

## Evidence examined and independent checks

Read `PHASE_2_5_AUDIT.md`, `PHASE_2_5_AUDIT_REMEDIATION.md`, `PHASE_2_5_PROGRESS.md` and the updated release/backup runbooks. Inspected actual commit diffs, affected callers, new regression fixtures, native capture/restore and independent-session verification scripts, retained capture/restore/concurrency evidence and the encrypted archive itself. The original audit remains a historical record, superseded where this review closes findings.

Fresh checks performed during this re-audit:

- Git identity/status and diff inspection; no application/migration/test changes after `9c2f671` were found in the two later commits. `ae20877` adds native verification tooling; `1bef296` records documentation/evidence.
- `node scripts/audit-release.mjs` passed: **115 tracked files, 235 reachable history objects, 13 client bundles**. This is a real artifact scan rather than the original zero-bundle pass. `git diff --check 9445ab2..HEAD` passed.
- Recomputed the retained native archive SHA-256 and authenticated its decryption in memory with the retained verified key copy. Confirmed PostgreSQL custom archive magic and inspected its table of contents using `pg_restore --list` through stdin. No plaintext dump was written and no row values or key material were printed.
- Authenticated decryption of encrypted capture/restored-catalog evidence established that the capture inventories 16 public tables, 8 views, all 24 relation fingerprints, 24 functions and 15 policies; restored catalog evidence also contains 24 functions and 15 policies. Detailed catalog equality and actual restored row checks are supported by the prior native verifier execution and its assertion code, not inferred just from these counts.

The first key lookup used this execution sandbox's relocated LOCALAPPDATA and returned file-not-found. Reading the explicit retained key directory from capture metadata succeeded. This was a local path mismatch, not failed backup authentication or a credential retry. Future recovery should use the recorded secure location rather than assume every sandbox inherits the same LOCALAPPDATA.

Reused evidence is clearly distinguished from fresh execution: full **37/37 tests**, lint/typecheck, default Turbopack build, dependency audit with zero production advisories, local HTTP/browser acceptance and 16 native checks were previously executed and recorded. Their relevant assertions and artifacts were inspected; they were not all rerun here. Current `.next` artifacts are readable and pass the corrected release audit. The retained local-smoke log shows server startup, not a complete assertion transcript; the executable fixture and recorded prior execution are the basis for accepting its HTTP assertions.

## 1. A02–A07 and A10 remediation correctness

| Finding | Actual correction and supporting evidence | Final disposition |
| --- | --- | --- |
| A02 quoted-note batches | `src/domain/phase25-intents.ts:60` handles explicit commands before note extraction, splits outside quotes and examines separate entries before deciding whether to claim a financial intent. `tests/phase25-audit-routing.test.ts` sends quoted semicolon/newline batches, `/add`, literal debt/currency note text, malformed quotes and mixed financial batches through Telegram25 and SQL. Counts and zero AI calls are checked. | **Closed.** Original documented batch now reaches personal parsing; malformed/mixed cases do not produce partial personal writes. |
| A03 CSV note history | `src/domain/recovery.ts:53` retains revision `note` and timestamp, adds `current_note`, and computes historical/current/voided revision status. Enhanced recovery test parses the actual download handler's CSV and checks exact version 1 Before/version 2 After values and recorded timestamps against SQL history. | **Closed.** JSON history remains intact; CSV no longer rewrites old notes as current. |
| A04 unsupported currency | New `src/domain/currency.ts:2` validates the financial clause for currency symbols/codes; both personal and financial parsing use it. Currency rejection returns invalid rather than staging split-help or contact choices. Tests verify no staged actions/contacts and preserve currency text inside notes. | **Closed for the confirmed defect.** The original USD shared input is rejected before review/save. This is deterministic input validation, not currency conversion or a promise to recognize every possible natural-language currency name. |
| A05 paused-feature callbacks | `src/domain/feature-authorization.ts:3` centralizes permitted actions. Engine callbacks and active inputs use it; contact/alias/group management and shared/debt controls are included. `src/server/telegram/bot.ts:153` continues routing old v25 callbacks when the flag is off so they cannot bypass the check and can cancel safely. Sender/private-chat and server-side token checks remain. | **Closed.** Tests stage the original contact creation, pause and verify blocked Save; cover other action names, shared controls, Phase 2.5 pause, safe cancellation and still-allowed personal/category behavior. |
| A06 duplicate evidence | Corrected migration 011 supplies one bounded existing match per incoming entry with position/date/amount/description/category/note. Engine renders both sides, including empty notes and within-batch positions. Longer previous-note evidence becomes ordered additional messages before the final incoming review and buttons. Engine flattens these into the existing durable outbox batch. | **Closed.** Tests check original and incoming notes, batch positions, no public UUIDs, repeated Save anyway and 12 long previous notes. One representative match per affected entry is explicitly disclosed, rather than claiming every historical match is shown. |
| A07 replacement category | `src/app/people/page.tsx` carries category UUID from event metadata. `src/app/people/split-form.tsx:33` selects by stable identity, labels renamed categories with the recorded label and supplies a required empty choice for archived categories. `src/app/people/actions.ts:68` resolves only an active owner category ID, with legacy label fallback for old forms. | **Closed.** Separate built HTTP fixture tests rendered rename selection, actual replacement, archived blank-choice rejection/no added event, deliberate active choice, retained note and conserved allocations. Prior local Chromium verifies native required-select behavior. |
| A10 zero-bundle audit | `scripts/audit-release.mjs:36` requires BUILD_ID, manifests and referenced client JS; missing artifact directories/zero inspected JS fail. Source-only mode explicitly states it is not a release artifact gate. Regression fixture checks missing output, missing referenced JS and successful readable artifacts. Fresh full audit inspected 13 real bundles. | **Closed.** This is an artifact/secret heuristic, not independent proof that every file belongs to the current commit or that the build itself passed; existing build evidence supplies that separate gate. |

No financial algorithm, quota function, production configuration or new dependency was changed by these corrections. SQL remediation is confined to richer duplicate evidence in pending migration 011. The expanded ESLint ignores cover private/generated binary, backup and upload directories; application source, tests and versioned scripts remain included.

## 2. Adequacy of the 37 automated tests

**Adequate for the original confirmed defects when combined with the separate built HTTP fixture.** The total alone is not the evidence:

- Four new engine/database tests cover A02, A04, A05 and A06 through execution paths that the original component-only tests missed. They assert side effects as well as reply text.
- A03 strengthens an existing recovery test with actual CSV values/status/timestamps. It does not add a new top-level test merely to increase the count.
- A10 adds an isolated Git/build-artifact fixture that verifies failure conditions and source-only semantics.
- **A07 is exercised in `scripts/local-smoke.mjs`, outside `npm test`.** Calling all seven findings covered by “37 tests” alone would be inaccurate. The rendered form/server-action fixture and recorded browser result complete its evidence.
- Existing regression coverage continues to exercise paise precision/conservation, cancellation/replay, stale edits, notes, RLS, repayment constraints, exports and encryption. No mock provider call was used to prove real billing state.

The default suite still uses PGlite and mocked external services. It establishes application behavior, not real hosted Auth, Telegram delivery or native independent-session locking. Those evidence categories remain separate. No specific concern found in the reviewed assertions warrants repeating the full suite/build solely for this re-audit. Future source changes require affected checks to be rerun.

## 3. Native production backup and isolated recovery

**The application database recovery requirement is technically satisfied for the captured public schema, with the stated dependencies/exclusions.** It is no longer merely a proposed procedure or synthetic JSON drill.

| Evidence | Assessment |
| --- | --- |
| Capture timestamp | `2026-11-29T20:50:57.472982Z`, **30 November 2026, 02:20:57 IST**. Filename/run ID is not the timestamp. |
| Archive | `backups/pre-phase25-20261130T000001Z.dump.enc`; recomputed SHA-256 **17cf89ca9b397fdeade67e93a80a7da18230d9d0f7179dc6b663120551020118** matches capture and restore evidence. |
| Independent re-audit authentication | AES-GCM decryption with verified retained key copy succeeded; decrypted bytes are a PostgreSQL custom archive with 16 TABLE DATA entries. Plaintext remained in memory. |
| Snapshot consistency | `scripts/native-production-recovery.mjs:76` starts repeatable-read read-only, exports a snapshot, computes inventory/fingerprints in that session and passes the same snapshot to pg_dump before closing it. Source major 17 with compatible 17.12 tools. |
| Restoration isolation | Restore target is hardcoded loopback 127.0.0.1:55432, generated target database name, server identity/major/emptiness assertions, no `--clean`, one transaction and exit-on-error. No source service is used as restoration target. |
| Coverage verification | `fingerprints` explicitly selects original inventory columns for every public table/view. Counts and deterministically ordered row fingerprints are checked before and after 010–013, not just account totals. Catalog verification covers columns, functions, views, constraints, indexes, triggers, policies and ACLs. |
| Recoverability | Retained `restore-evidence.json` reports actual native restore, original table/view equality, owner reconciliation, non-superuser denial and all public tables RLS. The verifying script asserts these before recording success. |

The catalog normalization is bounded and explained: local ownership/grantor mapping, ACL ordering/default owner-only equivalence and one cosmetic PostgreSQL deparser alias. This deliberately does **not** prove original managed role ownership was restored. No normalization of monetary values, financial dates, descriptions or revision contents is used to conceal differences. UTC normalization is appropriate for comparing timestamptz representations across sessions.

Source row fingerprints use counts plus MD5 of ordered row JSON: suitable here for accidental change/restore verification, not an adversarial authenticity guarantee. Archive SHA-256 and authenticated encryption provide distinct file integrity/authentication evidence. No reason was found to reject application recovery because a full platform image was not captured.

Capture metadata still says `restore: PENDING`; the separate completed restore evidence and its linked native-race result are the later authoritative stages. This is not evidence of a failed restore. A future evidence format could consolidate stage state, but it does not justify reopening the gate.

## 4. Sixteen native checks and concurrency safety

**Sufficient to close A08's pre-release native-database evidence gap for the implemented single-owner accounting design.** The 16 checks include setup, reporting, authorization and preservation checks; they are not 16 distinct financial races.

Retained evidence: `private/native-drills/mx2bj5dm/evidence.json`. Its target and server system identifier match `private/production-recovery/20261130T000001Z/restore-evidence.json`, linking it to the restored production public catalog rather than the earlier entirely synthetic 13-check run.

Inspected `scripts/native-verify.mjs`: each SQL call spawns an independent psql process. It tests final tenth quota reservation, identical confirmations, distinct duplicate messages, competing repayments, source void versus repayment, note versus void, stale loan balances, group/contact change versus confirmation, old/new personal writers, legacy/new repayments and legacy edit versus note confirmation. Group, contact and legacy-writer overlap use a held transaction plus observed `pg_stat_activity` lock waits. Remaining Promise races use independent connections, although not every scheduling interleaving is forced. Unexpected deadlock/lock timeout is not accepted as an allowed successful outcome.

Assertions check the appropriate result: exactly one financial effect, one pending duplicate review, no overpayment, stale preview/version rejection, gross balance constraints and reconciliation. The unchanged canonical owner locks and row guards support these results by code inspection. The stale-loan case is sequential stale-state validation, correctly useful without pretending it proves an additional lock race.

This is bounded confidence, not proof against every possible schedule or hosted timeout/load condition. Repeating the full suite on hosted production is **not** a new prerequisite to migrating simply because the old hosted checklist still lists concurrency. The native gap is closed; deployment acceptance should verify hosted integration/recovery and repeat a race only if different behavior or infrastructure raises a concrete concern.

## 5. Original financial records, history, balances and quota preservation

The strongest preservation evidence is the restored source inventory comparison in `scripts/native-production-recovery.mjs:100` and `:105`: all original public table/view rows are compared using original columns before and after migration. This includes audit revisions, current versions, void/replacement rows, shares, obligations, settlement allocations and existing quota/operational rows. New metadata columns/category identities may legitimately be added without altering original financial values.

Native tests then create new synthetic owners and compare original restored owners' financial/quota fingerprints again after the races. Monthly new reports are checked against canonical personal/shared spending and cash paid/received for every recorded month, with owner reconciliation. This supports preservation of balances and history beyond a simple total-count test. The post-race helper covers a narrower financial table list than the full pre/post-upgrade snapshot; those are complementary assertions, not a claim that the race helper rechecks every operational table.

Gemini reservation logic and existing counters were not replaced/reset by remediation. Code retains explicit AI routing, pinned model, 10/day and existing 15-second interval with Los Angeles day boundaries. Native last-slot tests exercise database reservations, not ten live provider calls. The successful production source capture was read-only; no evidence examined suggests remediation changed live financial records. No fresh production mutation or source-drift check was performed in this re-audit.

## 6. Auth and platform recovery exclusions

**Accurately documented and material, but separate from the now-verified application database restore.** The public archive does not contain managed Auth credentials/identities/sessions, Vault, Storage file bytes, cron/net schemas or platform secrets/configuration. Role names/ACLs/catalog information are inventoried; actual source passwords, memberships and managed ownership are not recreated as a complete hosted security environment.

Same-UUID Auth stubs and local role mapping are explicit prerequisites in the drill. They establish FK/owner/RLS application behavior; they do not demonstrate Supabase login, password recovery or full-project disaster recovery. Hosted recovery must preserve the same owner UUID and recover actual Auth/configuration through a supported path. A newly registered account with a different UUID is insufficient.

The backup and release runbooks do not promise complete project recovery from JSON/public-only pg_dump. Owner acceptance of this scope remains required. The key and verified copy currently on the same machine prove decryption but do not protect against loss of that device. **Independent secure retention of archive and key remains a real release condition.** Neither belongs in chat, Git, Vercel public variables or Telegram.

## 7. Controlled production release procedure

The documented sequence is safe for a controlled release **subject to these remaining conditions**:

1. **Before production migration:** owner accepts the application-versus-platform recovery exclusions; encrypted archive is retained off-device, key in a separate secure location, and recovery access is verified privately. If complete managed Auth/platform disaster recovery is required instead, complete that additional supported recovery work before release. No paid plan is necessary for the application recovery already demonstrated.
2. **At release preflight:** confirm intended project, deployed baseline, absent/pending 010–013 markers, current source drift/backup age and deployment flags. If important records were created since capture, obtain an appropriately fresh capture or explicitly accept the recovery point. Compare stable snapshot/known-original records or use a controlled write window so legitimate concurrent entries are not mistaken for migration damage.
3. **Privately verify deployed AI configuration:** pinned model, explicit-only path, limit 10, Free-only policy and API key's actual unbilled project. The observed AI Studio Free project is useful evidence but does not itself bind a deployed key to that project. Keep AI paused if this cannot be established; deterministic entry remains available. Do not consume ten real calls to repeat the mocked/native quota proof.
4. **Separate release authorization and acceptance scope:** authorize push/merge if it can trigger deployment, pending migrations, deployment/flag activation and narrowly identified synthetic financial tests. This audit supplies no such authorization. A separate Free hosted test target is an option, not a mandatory new project purchase.
5. **Execute the existing ordered procedure:** keep Phase 2.5 disabled while applying the corrected current 010–013 once, stop on any error, verify original records/security and PostgREST schema reload, deploy approved source and enable the flag. Do not reapply 001–009 or use obsolete migration 011 from the original audit checkpoint. Retain owner/bot/webhook/recovery identities and secrets.
6. **Before declaring production accepted:** run bounded hosted owner login/logout/session/mobile checks, actual Telegram buttons/cancel/stale/duplicate/edit/undo, representative split/debt and quoted-note flows, owner-private export and recovery HTTP status/delivery checks. Inspect redacted errors. Clean only explicitly identified synthetic entries by voiding settlements before sources; retain history. Stop/pause for unexpected financial or authorization behavior.

The release runbook's hosted acceptance is appropriately still unchecked. These integration checks can occur during the separately approved controlled rollout; they do not require relabelling the corrected local code as defective. A flag pause retains new schema and records and supports a forward fix. It is not a schema rollback or permission to drop history/restore over the live database. Avoid legacy editing of new-category rows during a pause, as already documented.

## 8. New Critical/High defects and final decision

**None identified in the targeted remediation changes.** No application correction is requested by this re-audit before a controlled release. A02–A07/A10 are resolved; application backup/native restoration/upgrade and independent-session evidence satisfy the technical scope of A01/A08. The prior build/advisory failures have later passing execution evidence, with a fresh artifact audit confirming readable client outputs; their historical failure alone is not a remaining blocker.

The genuine unresolved release conditions are secure independent backup/key retention and scope acceptance; release-time source/configuration/AI preflight; explicit controlled-release authorization; and hosted acceptance before final production sign-off. Owner permission is an authorization checkpoint, not a code defect. The deferred full Auth/platform recovery is an accepted-scope decision unless the owner requires that broader guarantee.

**Final recommendation: Ready with conditions.** Proceed only through the controlled release gates above. Do not claim Phase 2.5 is deployed or hosted acceptance passed yet. No Phase 3 work is authorized or required.
