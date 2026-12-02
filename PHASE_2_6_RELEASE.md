# Stash Phase 2.6 — local preview and release checkpoint

December 2, 2026 (Asia/Kolkata). **PRODUCTION RELEASE CONCLUDED WITH OWNER-ACCEPTED DEFERRALS.** Source3e1403e deployed Ready;014–017 applied once. [Final production evidence](PHASE_2_6_PRODUCTION_ACCEPTANCE.md) records cleanup/original preservation and deferred manual net/Telegram/device/AT coverage. No essential manual cleanup remains; Phase3 unstarted.

Preview/future-release instructions below are historical, superseded by this status. **Do not reapply migrations/cleanup or create more synthetic transactions.** Backup175600/key separately retained off-device; compatible rollbackb3b19ca retains schema14 exports/additive schema/all legitimate data. Final documentation identity is in Git/progress.

## Preview

Use `http://127.0.0.1:3101/session` while the isolated preview is running; it opens `http://127.0.0.1:3100/`. This is a disposable synthetic owner, not your production account. No password is required for this loopback fixture. The synthetic session lasts 24 hours from fixture startup; restart the fixture afterward. Both servers bind only to loopback. Never expose these ports publicly.

To restart from the repository in PowerShell:

```powershell
node --disable-warning=ExperimentalWarning --experimental-strip-types scripts/local-smoke.mjs --serve --visual-fixtures
```

Wait for “Visual preview ready”, then open the session URL. Restarting discards this fixture, recreates only synthetic records and rebuilds the app. The script explicitly blanks hosted environment values; Gemini is paused locally with cap 0, with the unchanged 10/day policy explained in Settings. Do not use `npm run dev` with production credentials to create preview records.

For the refined visual fixture the ready message is **“Visual preview ready”**. It contains ordinary synthetic contacts, groups and varied-date expenses, never technical regression names. `--phase26-fixtures` is reserved for the separate disposable regression environment and its write tests. Both modes keep hosted credentials blank and bind only to loopback. New source always requires a rebuild; `--skip-build` is only for restarting the already marked same-source synthetic build, never for a default/production-credential build.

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

## Migrations — applied once in the authorized release

**014 → 015 → 016 → 017 applied once after verified backup/restore/preservation/off-device gates. Do not rerun.**

| Migration | Purpose |
|---|---|
| `202611300014_stash_reads_metadata.sql` | Owner-scoped bounded history/details/aggregates/directories, reliable group allocation reports, nullable curated category/group appearance; recovery format 14 |
| `202611300015_stash_web_reviews.sql` | Private ephemeral reviews, duplicate/stale guards, exactly-once/cancel tombstones, atomic one-time participants, retained personal correction/replay RPC and service-only cleanup |
| `202611300016_stash_catalog_safety.sql` | Owner catalog/learning/style history read and future Other-archive protection |
| `202612010017_stash_personal_confirmation.sql` | Universal explicit confirmation, current duplicate acknowledgement under owner locks and fail-closed review policy2 |

Migrations 001–013 are unchanged. These migrations do not reclassify old transactions, change paise/date/owner/quota/replay data, or drop existing structures. Ephemeral web reviews are excluded from logical ledger exports; permanent terminal identities remain. Native encrypted public-schema backups include the reviews. Existing scheduler invokes review cleanup through recovery; no new hosted service, Cron job or polling is introduced.

## Historical release procedure — completed or explicitly deferred

No command below is authorization to execute production changes.

1. Obtain owner approval of the complete local preview and independent audit. Verify final source commit, clean working tree, full automated/browser/native evidence and nonempty built-bundle audit.
2. Recheck actual current main/deployment/schema/flags, owner, webhook, scheduler and Free-tier project binding read-only. Do not assume the November 30 baseline still matches live usage.
3. Create a **fresh** TLS-verified consistent native public-schema backup, encrypt it and keep its key separately. Restore into an isolated database; apply014–017 there; compare original row fingerprints, financial totals, RLS/grants/functions/reconciliation and quota. This is not a full managed Supabase disaster recovery: managed Auth sessions/passwords, Vault, Storage, Cron/net/platform settings are excluded. Same owner UUID is required for logical recovery.
4. Owner must confirm this new archive and its key are retained separately off-device. Historical backup confirmations do not cover a new archive.
5. Separately approve non-forced push/merge, production migration application, deployment and minimal uniquely marked hosted smoke/cleanup. None is authorized in this development task. Preserve existing URLs, project, bot/webhook, owner, scheduler, Phase 2/2.5 flags, Gemini model, Free-only binding, cap 10 and 15-second spacing. No new Phase 2.6 flag or paid service is required.
6. Coordinate the short migration/deployment window. Apply only pending014–017 in order, verify schema cache/permissions/original rows and deploy the approved commit. There is no build-time automatic migration. Do not reapply001–013.
7. Verify real hosted login/logout/expiry, all responsive pages/forms, report/export consistency, Telegram signed webhook and actual owner controls, recovery/Cron and quota. Hosted Telegram taps, physical installation and managed Auth are distinct from local mocked-provider/browser tests. Do not claim them from local evidence.
8. Cleanup only approved `Phase26Test` records: reverse settlements first, then source obligations/expenses; archive zero-balance test contacts/groups/categories and forget only synthetic rules. Retain audit/replay history, compare real records against a coordinated baseline and reconcile. Never reset the ledger or quota.
9. Create `PHASE_2_6_PRODUCTION_ACCEPTANCE.md` **only after these hosted checks actually occur**. It is intentionally absent now.

## Rollback safeguards

Retain additive schema and every legitimate new record. Redeploy a reviewed compatible app or restrict the affected write workflow; do not drop tables/columns, reapply migrations, delete real records or restore over production.

Recovery format 14 accepts old format 13 in the new code. An older deployed app that accepts only format 13 may not generate/validate the new logical export after migration014. A rollback must therefore retain the new compatible recovery/export code or use the reviewed current local backup tooling, and explicitly verify exports. Do not claim full old-binary compatibility for the logical-export path. Financial source tables and existing Telegram financial RPCs remain compatible.

Current source/audit/evidence status is maintained in `PHASE_2_6_PROGRESS.md`, `PHASE_2_6_REQUIREMENTS_MATRIX.md` and `PHASE_2_6_INDEPENDENT_AUDIT.md`. Any pending or failed gate remains a release blocker.

## Refined visual comparison and review artifacts

The implementation follows the reference blue gradient/layered hero, flowing-S identity, compact mobile navigation and desktop sidebar, semantic action icons, financial hierarchy and circular glass depth. It uses deterministic proportional tangent packing instead of rigid stacks. Tiny circles keep correct area but use a ranked accessible drilldown; exact amounts/percentages always come from canonical reports. There are no dark rectangular label plates. Dark/System are original consistent adaptations of the approved Light direction.

Intentional differences: real expense/share/cash/debt semantics replace fictional bank balances; original initials replace reference photos; no unsupported notifications/banking/premium controls. Full data tables/ranked fallbacks, category searches and collapsible policy/recovery details remain where accessibility/security requires them. The compositions of secondary screens and the original Stash artwork still need owner visual acceptance; source review is not aesthetic approval.

Actual built gallery: private/phase26/refined/index.html and gallery-manifest.json; every major mobile/desktop Light/Dark route, filled amounts and supplementary actual loading/error/partial/offline/privacy/empty/zero/single states. The gallery shows copied shipped icon/wordmark assets and a short actual glass/privacy/theme recording, not generated concepts. Different supplemental evidence has its own timestamp. Regenerate the local index with node scripts/stash-review-gallery.mjs after successful capture. Screenshot inputs/recordings/evidence are ignored, not public repository content.

## Remaining manual device and assistive-technology steps

1. Review the desktop preview through http://127.0.0.1:3101/session. In a supported browser, inspect Install Stash and the installed standalone window: icon/maskable crop, name, splash, start URL, Light/Dark/System and offline public-only message. Never install a production build as evidence of these unshipped changes.
2. For a physical Android test without exposing loopback to the LAN, use an already authorized USB-debugging connection and available Android platform tools. Run adb reverse tcp:3100 tcp:3100 and adb reverse tcp:3101 tcp:3101, then visit http://127.0.0.1:3101/session in phone Chrome. Both mappings target only the disposable synthetic fixture. If unavailable, keep the physical check pending; do not change hosted configuration or purchase a service.
3. On the phone, install/add Stash where supported; launch standalone and verify icon/splash, floating navigation safe area, rotation, keyboard-open amount/note editing, reachable sticky Save/Cancel and Back/discard. Use synthetic data only. Check offline blocks writes and shows no cached financial history. Remove USB mappings afterward with adb reverse --remove tcp:3100 and adb reverse --remove tcp:3101. These steps have not been executed by the automated Chromium suites.
4. On Windows, start built-in Narrator with Windows+Ctrl+Enter (or use an already installed NVDA). With synthetic preview, traverse skip link/navigation/headings, open Add, inspect field names/errors, Tab/Shift+Tab/Escape focus/trap/return, then Insights selection/ranked drilldown and Hide amounts. Values must be masked in accessible output. Verify equivalent behavior with TalkBack if testing Android. Stop Narrator with the same shortcut. Record actual results; axe and ariaSnapshot are not actual screen-reader use.
5. Send owner visual feedback and the device/assistive results before further major changes. Physical checks plus owner acceptance remain gates; no production action follows automatically.

Local source/verification checkpoint: c714c2a on codex/phase-2-6, preceded by visual-system60438b0. Final independent review closed the ordinary-balance finding after actual intermediate desktop screenshots and182 independent isolated theme/width/value cases. The owner/device/AT/production gates above remain open. No production changes or push occurred.

## Mobile-first refinement release prerequisite (local only)

Owner accepted Desktop design and requested mobile-first usability. Current local source adds compact mobile Profile/secondary disclosures, bottom-anchored dynamic-viewport sheets, background locking, clear readiness and universal Review > Confirm > server-confirmed success. Existing Desktop compositions, integer-paise calculations, Telegram and Gemini configuration are retained. See PHASE_2_6_MOBILE_REFINEMENT.md for the exact new requirements and scoped evidence.

**017:202612010017_stash_personal_confirmation.sql is applied to production.** The following compatibility explanation predates release: Future authorized release requires014 >015 >016 >017 in order. It replaces only guarded review functions and adds a policy marker: personal Prepare no longer posts, confirmation rechecks intervening duplicates under canonical locks, and explicit duplicate-ID acknowledgement prevents lost-warning retries from becoming consent. There is no new table/export format or financial data migration. New clients fail closed if the confirmation policy is missing. Older already-open web clients can cancel/replay/save nonduplicates, but must reload the new app to acknowledge a duplicate; legacy three-argument confirmation intentionally fails closed. Apply the migration before serving the new client only after the separately approved backup/recovery/preservation/production gates. Do not deploy now.

Full-outstanding is an explicit shortcut, not FIFO: load all current debts and keep at most20 selected allocations. Partial/multiple-debt payments remain explicit; netting requires matching positive directions and no cash. Current per-debt review amounts come from the authoritative Prepare snapshot. A recovered debt-pagination read clears its error, and stale refresh preserves entered values for correction. Success Undo opens the existing guarded reversal and preserves history/dependency ordering.

Actual mobile before/after gallery: private/phase26/mobile-refinement/index.html (before5011f4e, after current built synthetic source). Main screenshots use realistic visual data; review/success supplements come from separate technical test data. Modal captures are viewport-sized so a stitched full-page background cannot look like a gap below a bottom-anchored sheet. Ordinary full-page screenshots may show fixed navigation at the capture viewport; use the live preview to inspect scrolling. No screenshot is a generated mockup.

Physical installed Android, real IME/rotation/back/OS splash and real TalkBack/Narrator operation remain unverified. Use the existing USB-loopback manual steps above; authorize/debug only your test device and keep production untouched. Owner mobile approval remains open even when all local browser checks pass. No Phase3 work or production authorization is implied.

Final mobile code checkpoint: b11768c (foundation b2808c1). Actual comparison gallery contains117 updated captures and21 before-after pairs. Profile/Insights default full-page content heights at390px reduced about44%/52%, with information retained through disclosure. Full48/native23/mobile14, financial4/SPA8/replacement3/state3/PWA4,96 unique zero-violation axe variants with explicit affected rechecks, current lint/types/build/dependency/security gates pass. Genuine independent review has no remaining mandatory finding in its inspected source/static-image scope. Physical/AT/owner and production gates remain open.
