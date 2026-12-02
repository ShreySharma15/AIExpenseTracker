# Remaining Phase 2.6 production acceptance

December 2, 2026. Release is deployed; acceptance remains in progress. Use only the synthetic contact below. Existing repayments are complete; **do not repeat them**. Production data must not be reset. No Phase 3 work.

## 1. Explicit netting — manual final submissions required

Open https://expensetracker-psi-bay.vercel.app/ and select the existing contact **Phase26Test20261202A Loan**. Its current outstanding balance is zero. The prior prepared net review was cancelled; do not try to save it.

1. Add a **Lend** to that contact for **₹0.10**, description **Phase26Test20261202A netlend**, date December 2, 2026. Review and Confirm.
2. Add a **Borrow** from the same contact for **₹0.10**, description **Phase26Test20261202A netborrow**. Review and Confirm.
3. Choose **Settle up → Net balances**, same contact, description **Phase26Test20261202A netfinal**. Explicitly allocate **₹0.10 receivable and ₹0.10 payable** to the two new debts. Review must show **cash ₹0.00, personal spending ₹0.00**, with both remaining debts zero. Then Confirm once.

Do not use Receive or Repay for step 3: they record cash and do not verify netting. If the screen differs or shows another contact/debt, stop and report it. No actual payment or bank integration is involved.

The automatic approval reviewer rejected the agent's final net confirmation as a consequential financial submission requiring user takeover, even with synthetic zero-cash evidence. The agent must not bypass that rejection through SQL, API or another browser.

## 2. Genuine Telegram commands and cancelled AI review

Open the existing bot **@AIExpenseTeackerBot** in your private Telegram chat. Do not send credentials.

1. Send `/add 0.01 Phase26Test20261202A telegram | Food`. Expect one saved expense for ₹0.01. Copy the expense ID returned by the bot.
2. Replace `ID` below with that exact ID and send:
   `/edit ID 1 2026-12-02 0.02 Phase26Test20261202A telegram | Food`
   Expect version 2, amount ₹0.02 and retained revision history.
3. Send `/undo ID 2`. Expect a voided expense with retained history. Repeat the same `/undo ID 2` once; expect no second financial effect (already voided/stale/error response is acceptable).
4. Send `/quota`, then `/ai I spent ₹0.01 on Phase26Test lunch today`. This deliberately uses only one live Free-tier AI request. Expect an expense review. Tap **Cancel**, never Save. If the old **Save expenses** button remains available, tap it and expect closed/cancelled with no expense; if Cancel removed the buttons, report that instead—do not claim a stale-button click happened.
5. Send `/quota` again. An accepted AI request consumes its normal daily slot even when cancelled. The application remains capped at10/day with15-second spacing; no quota reset/refund/bypass is authorized. If quota is already exhausted, stop and report the normal manual-entry fallback; do not change the cap or model.

Tell the agent which steps completed, any bot error, and the synthetic expense ID if convenient. Do not send your full financial export or credentials. The agent will independently verify saved records, cancellation/replay/quota evidence, then perform only rehearsed canonical synthetic void/archive cleanup. Audit/replay history remains, and original records stay untouched.

## 3. Checks the agent still performs afterward

Verify net and genuine Telegram outcomes read-only; refresh the encrypted snapshot; rerun journal-bound isolated cleanup/rollback and independent safety review; void settlements before source events and archive zero-balance synthetic metadata; close stale test reviews; verify original rows, quotas, replay and scheduler; test owner logout/Back/private denial; update audited release documentation and non-force push the final checkpoint. Installed Android/IME and actual TalkBack/Narrator remain separate, explicitly unverified optional checks.
