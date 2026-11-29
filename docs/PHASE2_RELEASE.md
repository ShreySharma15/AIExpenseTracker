# Phase 2 production release

Verified on November 29, 2026, after the owner's production release approval. Phase 1 remains complete. Phase 2 production accounting and integration acceptance passed. Phase 3 has not started.

## Deployment and database

- Source: `dd0a6c7379feec561f6e8f5320ecf0ed2af2b415`; no application-code changes during this release.
- Production: https://expensetracker-psi-bay.vercel.app
- Vercel deployment: `AfpktTe2gY2hyYww1U17JzcuUfQV`, Ready and assigned to the existing production domain.
- Added only `EXPENSE_PHASE_2_ENABLED=true`, scoped to Production. Existing owner, Telegram, recovery and Gemini configuration was preserved. Gemini remains the owner-confirmed unbilled model `gemini-3.5-flash-lite` with the 10/day application cap; this release did not change billing or make Gemini generation requests.
- Verified the existing Phase 1 schema and migration 004 correction function. Applied pending migrations 005, 006, 007, 008 and 009 in order through SQL Editor. Each transaction succeeded. All ten new tables have RLS and deny anonymous reads. Existing Phase 1 tables were not altered.
- SQL Editor does not automatically record these files in `supabase_migrations.schema_migrations`. Do not run an unreviewed CLI push that would reapply them; reconcile CLI history against the verified objects first.

## Verification evidence

The resumption run passed all 12 automated tests, ESLint, TypeScript checking and the production build. These tests include disposable PostgreSQL fixtures for migrations, exact allocations, authorization, concurrency, replay, settlements and reversals. `npm audit --omit=dev` reported zero vulnerabilities. The setup verifier passed owner authentication, disabled public signup, anonymous ledger denial, bot/private-chat configuration and Gemini metadata connectivity. Metadata connectivity does not independently establish current Google billing status.

Actual authenticated production dashboard HTTP form submissions verified contact/group creation, a one-rupee split allocating 34/33/33 paise, duplicate submission, lending, borrowing, partial repayment, same-person net settlement and reconciliation. Overpayment and voiding an obligation with active settlements were rejected. Rendered allocation/settlement history and monthly personal spending passed; loans and settlements added no personal spending. RLS rejected a forged owner, private helper execution was denied, and an anonymous production form submission redirected to login without inserting a record.

Signed synthetic updates to the actual production webhook reached terminal `done` with payloads scrubbed and bot replies accepted by Telegram. Shared previews, delivery replay, loan parsing and unambiguous partial repayment passed. Hosted confirmation RPCs verified that saving twice creates one event and cancelling before saving creates none. This is production HTTP/RPC integration evidence, not a real-user Telegram button-tap or production browser interaction test. The prior isolated Chromium smoke covered the client split preview; no new production browser UI claim is made.

Phase 1 `/add` still created one personal expense on repeated webhook delivery and the production dashboard rendered it. SQL checks verified the active one-minute recovery schedule, exact production Vault destination and recent scheduled HTTP 200 responses, exposing only booleans. Following redeployment, recovery returned 401 without authorization and 200 with the existing secret. Telegram reported the correct production webhook, zero queued updates and no recorded delivery error.

All synthetic settlements were voided before their source entries. The synthetic personal expense was voided, and test contacts/group were archived. Test audit history remains intentionally. Synthetic balances are zero and reconciliation passes. The original 12 expenses, 21 revisions and 48 postings matched pre-release hashes after migration and after test cleanup. No original financial record was edited or deleted.

## Local recovery snapshot

Supabase currently reports no hosted backup on this Free project. Before migration, an ignored local snapshot of the Phase 1 ledger was encrypted using AES-256-GCM with its key protected by Windows DPAPI for the current Windows user. Its stored ciphertext was read back, decrypted and compared successfully. The file is `backups/phase1-ledger-pre-phase2-20261129.encrypted.json` in the local checkout and must remain outside Git.

The snapshot contains expenses, revisions and derived postings, with schema available in migrations 001–004. It is **not** a full database backup: Auth, Vault, quota, drafts and queue state are excluded. Decryption requires the same Windows user's DPAPI access; copying this file alone to another machine is not a portable recovery plan. The snapshot predates all Phase 2 records. Do not overwrite production as a restore test. Establish a separate secure, portable backup process before relying on it for disaster recovery; do not enable a paid backup service under this project's Free-only policy.

## Optional manual acceptance

Use new synthetic contacts named `ReleaseDemo A`, `ReleaseDemo B` and `ReleaseDemo C` so existing debts are not selected.

1. Sign in at the production site and open **People & groups**. Add the three contacts; create a group containing A and B.
2. Create a shared expense of ₹1, paid by **Me**, split equally among Me, A and B. Verify the displayed order and shares ₹0.34/₹0.33/₹0.33. Save and inspect **Allocation details**, the two receivables and reconciliation status.
3. In Telegram send `ReleaseDemo C borrowed 5 from me`. Inspect the draft and tap **Save entry** twice; verify one ₹5 loan and no personal spending. Send `ReleaseDemo C returned 2`, confirm, and verify a ₹3 remaining receivable.
4. Send `Paid 1 for dinner split equally between me, ReleaseDemo A, and ReleaseDemo B`. Tap **Cancel**, then **Save entry** on that same draft; verify no new shared expense. A separate new message is a distinct request and can legitimately create another draft.
5. In the dashboard, void the synthetic repayment first, then the loan and shared expense. Archive the test group/contacts. Verify zero test balances and **Shared ledger reconciled**. Preserve real records and the synthetic audit trail.

## Phase 3 scope

The documented next phase covers receipt extraction, voice transcription, bounded natural-language reports, trends/reconciliation insights and opt-in review/loan reminders. Resolve unpaid-service media/privacy constraints first; then implement preview/clarification, trusted bounded downloads, private retention, and durable idempotent scheduling with timezone, quiet-hour and cooldown rules. Keep the existing model, Free-only policy and 10/day cap unless the owner authorizes a change. No Phase 3 code or services were enabled.
