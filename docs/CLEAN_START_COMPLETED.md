# Owner-approved clean start completed

November30,2026 (Asia/Kolkata). The one-time production clean start is **complete**. It was separately approved after the inventory distinguished test data from potentially real records. The owner confirmed the new encrypted pre-reset archive and key were retained separately off-device.

All previous personal/shared/loan/borrowing/repayment/settlement records, financial revisions and note history were removed by a guarded native transaction. Test contacts/aliases/groups, custom categories, category learning and stale drafts/interactions were removed. Owner-authenticated reports/history/financial CSV and JSON exports now contain no financial entries, and balances/spending/payments/cash received are zero. No synthetic financial record or Gemini request was created after the reset.

Preserved: owner authentication/UUID and existing browser session, all13 default category identities with active canonical labels, database structure/migrations/functions/constraints/indexes/RLS/grants, existing production service identities/secrets/webhook/recovery configuration, every existing AI quota row/timestamp and permanent replay protection. Minimal closed replay identities remain; cached financial bodies were removed. Existing encrypted backups and external chat/export history remain private and unchanged. This was not a whole-project Auth/platform restore.

Safety evidence:

- Fresh encrypted native backup authenticated and restored only into an independently verified isolated PostgreSQL target; original data/catalog/security fingerprints matched. Existing schema001–013 was restored without reapplying migrations.
- Full isolated reset plus exact rollback passed, including zero-state/reconciliation,13 defaults, byte-equivalent quota records, unchanged catalog/Auth and old-source/draft/callback no-recreation assertions.
- Temporary deployment `7a284f2` returned503 for every dashboard/API/webhook/recovery entrypoint. A110-second drain and zero workers/leases/backlog preceded locked drift verification.
- Production transaction committed at **2026-11-30T16:02:32Z /21:32:32 IST**, after all financial/quota/replay/catalog/Auth assertions passed.
- The exact accepted application proxy was restored in `cd84ac9a913de6d5980d32a7f63be2441ab5de65`; Vercel deployment `91CDnNZnFoK8WdjDnBH9vtrboQX9` observed Ready. Application source and migrations are identical to accepted release `b544cf0`; no reset endpoint/command or permanent maintenance setting remains.
- Hosted private dashboard/history/report/quota/exports and actual owner-browser empty state passed. Existing owner session remained signed in; all visible totals were zero and no revisions/edit cards remained. Normal anonymous protections remain.
- Automatic existing Cron succeeded and returned HTTP200 after reopening. Webhook identity/destination/backlog and owner authorization were verified unchanged. Local rehearsal server and temporary HTTP/Auth sessions were stopped/revoked.

Gemini remains the approved pinned model on the unbilled Free tier, **10 accepted requests/day and15-second spacing**. The reset neither resets quota nor adds requests. The local regression/build evidence for the accepted code remains valid; focused maintenance lint/types/build and ten local/hosted503 checks passed. The temporary build was removed afterward.

Detailed inventory, selected IDs, source fingerprints, archive/key locations and execution evidence remain under ignored `private/` and `backups/`; do not publish those files. The one-time SQL was archived privately and is not left as a public operational reset script. **Do not repeat the reset, restore old financial records or reapply migrations.** Future recovery or destructive changes require separate authorization. No Phase3 work was started.
