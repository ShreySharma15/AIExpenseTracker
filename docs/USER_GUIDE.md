# Stash user guide

Stash tracks your information; it does not move money or message your contacts. Released 2.6.1 functionality is described first.2.6.2 additions below are a local candidate, not production-enabled. All names/amounts in examples are fictional. Do not test by changing real records.

## Sign in and navigate

Use your own deployed app address and existing owner email/password. No public signup or app password-reset page. Keep credentials in a password manager; never enter API keys as a password. Open **Settings → Sign out** when finished. After logout/expiry, private pages require login again. The local synthetic preview instead starts at `http://127.0.0.1:3101/session` without a password; see [Setup](SETUP.md).

Open **Settings → Telegram bot**, then **Open bot**, to reach your configured private bot. Use the authorized owner Telegram account. The public guide intentionally omits account/chat identifiers and production infrastructure values. The bot's searchable command guide is the same source as the list below.

Home shows personal spending, cash figures, recent transactions and gross balances. Month arrows change the period; privacy control masks displayed amounts. The main navigation opens Transactions, Insights, People, Categories, Reports and Settings. The floating **Add** opens personal/shared/lend/borrow/settlement choices. Refresh fetches newly saved Telegram data; there is no collaborative live feed.

## What the financial figures mean

Personal spending includes your purchases and **only your share** of shared bills. Lending/borrowing and repayments are cash/debt movements, not purchases. Netting reduces equal opposite balances without cash movement or personal spending. Contacts are ledger labels, not invited users. Owed to you and You owe stay separate until you explicitly net them.

Amounts are INR with at most two decimals. Every split sums exactly to the bill: ₹1 split equally among Me/Rahul/Karan gives ₹0.34/₹0.33/₹0.33 in that order. Maximum per transaction is ₹9,999,999,999.99; 2–20 participants including Me/payer, at most 20 selected obligations per settlement. The UI rejects totals beyond the supported transaction cap.

## Telegram commands

| Command     | Purpose                                                                   | Example                                      |
| ----------- | ------------------------------------------------------------------------- | -------------------------------------------- |
| /start      | Open Stash entry help.                                                    | `/start`                                     |
| /help       | Show supported entry formats.                                             | `/help`                                      |
| /add        | Record a deterministic personal expense or batch.                         | `/add 12.50 tea \| Food`                     |
| /edit       | Legacy direct personal correction; use the actual ID and current version. | `/edit ID VERSION YYYY-MM-DD 15 tea \| Food` |
| /undo       | Legacy direct personal void; history is retained.                         | `/undo ID VERSION`                           |
| /last       | Browse five recent entries, search notes/descriptions or request a page.  | `/last tea · /last page 2`                   |
| /value      | Answer an active Edit/choice prompt explicitly.                           | `/value 15.50`                               |
| /clear      | Clear a note when the bot requests a note value.                          | `/clear`                                     |
| /cancel     | Close a pending input/review without a financial save.                    | `/cancel`                                    |
| /today      | Show today’s personal spending and cash movements.                        | `/today`                                     |
| /yesterday  | Show yesterday’s figures in India time.                                   | `/yesterday`                                 |
| /week       | Monday–Sunday report.                                                     | `/week`                                      |
| /month      | Calendar-month report.                                                    | `/month`                                     |
| /balance    | Gross debts by direction, optionally for a person/page.                   | `/balance Rahul · /balance page 2`           |
| /people     | Search/manage contacts and aliases; every management change is reviewed.  | `/people Rahul · /people page 2`             |
| /groups     | Search/manage reusable groups; Me is included when splitting.             | `/groups Roommates · /groups page 2`         |
| /categories | Browse/manage categories and exact-description learning.                  | `/categories`                                |
| /quota      | Actual AI usage, remaining requests and IST reset time.                   | `/quota`                                     |
| /ai         | Explicit personal parsing with Gemini; review before saving.              | `/ai I spent 250 on lunch today`             |

## Supported message formats

Examples use fictional saved contacts. A note follows a colon; quote notes that contain semicolons/newlines. Batches allow 12 entries / 1,000 characters and notes of up to 500 Unicode characters. An invalid batch saves nothing. Ordinary text is deterministic; only /ai invokes Gemini.

### Personal expenses & notes

```text
150 lunch
lunch 150
yesterday 80 auto
200 bread, Groceries: bought for home
10 food: biscuit
150 lunch; 80 auto
200 groceries: "bread; milk"; 80 auto: office
/add 100 internet | Utilities | November coverage
```

### Contacts & aliases

```text
/people add Rahul
/people rename Rahul | Rahul S
/people alias Rahul S | R
/people unalias Rahul S | R
/people save Rahul S
/people archive Rahul S
```

### Reusable groups

```text
/groups add Roommates | Rahul S, Karan
/groups save Roommates | Rahul S, Karan
/groups rename Roommates | Flatmates
/groups archive Flatmates
```

### Shared expenses

```text
900 dinner split Rahul, Karan
900 dinner split 3 with Rahul, Karan
Rahul paid 900 dinner split me, Rahul, Karan
1200 dinner split Roommates
900 dinner split exact me 300, Rahul 400, Karan 200
1000 dinner split percent me 50%, Rahul 30%, Karan 20%
600 dinner split weights me 1, Rahul 2
900 dinner split Rahul, Karan: birthday
```

### Loans, repayments & explicit netting

```text
lent Rahul 500: travel advance
Rahul borrowed 500
borrowed 400 from Rahul
Rahul returned 200: cash
Rahul paid me 200
repaid Rahul 100
balance Rahul
settle Rahul
```

### Categories & learning

```text
/categories add Hobbies
/categories rename Hobbies | Leisure
/categories alias Leisure | hobby
/categories archive Leisure
/categories forget exact description
```

## Record, review and correct

**Personal expense:** Website Add → Personal expense; enter description/amount/date/category and optional note/coverage. Review, then Confirm transaction. A clear deterministic Telegram personal message normally saves immediately; a recent similar purchase warns before Save anyway. Review both entries rather than assuming they are duplicates.

**Shared bill:** Choose payer, Me and other participants, group if relevant, and Equal/Exact/Percent/Weights. Exact amounts must sum to the total; percentages100%; weights positive integers. Review bill total, each share, cash and debts. Only your share increases personal spending. Multiple payers are unsupported.

**Lending/borrowing:** Lend means they owe you; Borrow means you owe them. Choose contact, amount, date/description and optional note. Review/Confirm. A shared bill can also create an obligation based on its payer. It does not create obligations between two other participants.

**Repayment:** Settle up → Receive repayment or Pay repayment. Select the correct contact/direction and explicit source obligations. Allocate full or partial amounts; never exceed outstanding or payment total. Telegram supports descriptive debt choices and, when prompted, `/value 1=100;2=50`. Those references belong to the current review, not old messages. Confirm once; retries use the same identity.

**Explicit netting:** Select the same contact's opposite obligations with equal positive amounts. Review both directions and remaining balances, zero cash and zero spending, then Confirm. No automatic FIFO, hidden credit or silent netting. A net amount is not a cash payment.

**People/groups:** People defaults to Contacts; use Groups or Activity tabs. Create/rename/archive a contact, add/remove aliases, or promote a one-time participant to saved. Groups use saved contacts and add Me when splitting. Search/load more/archived/settled filters retain access to historical debts. Archiving never erases history or settles a debt. Group/contact details show linked history and outstanding obligations; refresh if another action changed them.

**Corrections:** Open a transaction for full details/history. Personal corrections create a new version. Shared description/category/date/note/coverage can change on the same record with an audit revision. Changing financial allocations/payer/group uses a reviewed replacement, not a silent edit. Linked settlements must be reversed before changing or voiding their source. Telegram button Edit requests `/value NEW VALUE`; `/clear` only clears a requested note. `/cancel` closes a pending interaction, and Cancel draft creates no expense. Old Save on a cancelled draft is blocked. Legacy `/edit ID VERSION ...` and `/undo ID VERSION` act directly using the actual ID/current version. Editing the Telegram message itself does not change a saved transaction.

## Dashboard pages and controls

| Page            | Controls and expected use                                                                                                                                                                                                                                       |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Home            | Month arrows, spending/cash cards, recent rows, People/groups summaries, Add and amount masking. Click a row for its source details.                                                                                                                            |
| Transactions    | Search description/note, period/date/category/person/group/type/status filters, pagination, detail/edit/void/replacement and revision/settlement history. Totals describe all matching rows, not only the visible page.                                         |
| Insights        | Category bubbles/donut/bar choice, accessible breakdown, calendar with month navigation, daily/cumulative/cash charts, comparable periods, monthly/category trends, largest shares and group drilldowns. Inspect exact values and filtered source transactions. |
| Reports         | Period and category/person/group/type filters, personal/cash/day/category totals and filtered CSV. Total/day/category CSV record types overlap; do not sum them together.                                                                                       |
| People          | Contacts/Groups/Activity tabs, search, archived/settled filters, create/manage contact/alias/group, exact gross directions and details; start shared expenses/settlements from context.                                                                         |
| Add             | Personal/shared/lend/borrow/receive/pay/net forms, optional fields, exact preview, Review/Confirm/Edit/Cancel. Unsaved changes prompt before leaving. Nothing is written by a website financial draft alone.                                                    |
| Categories      | Create/rename/archive category, aliases, icon/colour and exact-description learning rules. Referenced history stays intact. Preserve an active Other category for unmatched deterministic entry.                                                                |
| Settings        | Light/Dark/System, amount masking, AI quota/reset, install status, Telegram/help/export/recovery and Sign out. Only appearance preferences persist on this device.                                                                                              |
| Export          | Private financial CSV, checksummed recovery JSON, encrypted backup/recovery guidance. Protect downloads. An export is not managed Auth/platform recovery.                                                                                                       |
| Telegram / Help | Searchable supported examples, limits and guidance. No money-transfer or contact-messaging feature.                                                                                                                                                             |

Install from supported browser controls or Settings → Install Stash. Offline reload shows the public fallback and retry; financial pages/edits need internet. Unsaved changes should be saved/cancelled before installing a waiting update. Actual device keyboard/splash/AT behaviour is separate from browser automation.

## Phase 2.6.2 features

- **All time:** Insights/Transactions/reusable report selector derives the first eligible recorded ledger date through today's IST date, ignoring a stale month selection. Default voids/future entries are excluded. Daily averages include calendar zero days; monthly averages count calendar months touched, partial first/current months as one each. Long charts aggregate on the server and group timeline display as documented. Filtered drilldowns preserve scope; a CSV over 4 MB asks for a narrower range.
- **Destination loading:** A pending navigation shows the destination heading/layout skeleton while current records load, with no invented₹0 figures. Real Back, dirty-draft and authentication protections remain. Error pages offer Retry.
- **Checkbox settlements:** Checked means full outstanding; uncheck excludes it; a partial field or Full button edits that row. Select all/Clear/full outstanding work within 20 obligations after all debts load. See selected/after balances. For netting, Use maximum proposes only unambiguous allocations. If several larger-side debts could absorb the amount, choose explicitly; Review remains unavailable until equal. Review/Confirm is still mandatory.
- **Financial colour/metadata:** Mint indicates owed-to-you/incoming, coral owes/outgoing, blue neutral spending/navigation, alongside labels/icons. Shared/category/group metadata wraps with aligned separators.
- **Notifications:** Settings → Smart notifications is available in production. Its master switch remains off until you opt in. Master defaults off; browser PWA permission is explicit; Telegram is a separate opt-in. Daily 22:00 IST even when entries exist; weekly Sunday 22:00; same-time daily+weekly combine per shared destination. Weekly WTD includes Sunday so far, with a separately labelled matched-completed-weekday comparison. Abnormal checks default to 2.5× previous 30 completed observed calendar days and ₹300 minimum, with at least 14 days including zeros after first activity. Optional cold-start fixed threshold, personality/quiet/privacy/images/type channels and devices are configurable. No AI. Quiet hours 22:00–08:00 suppress abnormal alerts rather than storing a morning backlog; chosen scheduled times remain allowed. Generic payloads omit financial facts by default; explicit detailed mode sends them to the chosen provider. Lock-screen display is OS-controlled.
- **Delivery history:** Queued/claimed/attempted/provider accepted/uncertain/failed/expired/suppressed are lifecycle states, not read receipts. At most 3 attempts for known-safe retries; uncertain acceptance is not blindly retried. Test action 1/minute, 3/hour, 5/24 hours across tabs. Provider acceptance is not proof the device displayed/read a message. Removing/revoking a device fences future queued sends; already accepted messages cannot be recalled. The local preview labels all provider outcomes SIMULATED.

## One Android notification test

This checks device receipt without creating a financial transaction:

1. Open your deployed Stash on your phone and sign in. If an update is offered, save/cancel any draft and reload to update.
2. Open Profile / Settings → Smart notifications. Turn on **Enable smart notifications**, keep **PWA / browser notifications** selected, leave **Telegram notifications** off, and save the settings.
3. Use **Enable / renew on this device** and grant browser notification permission only if you want it. The browser-channel checkbox alone does not grant device permission.
4. Press **Send explicit test** once. Confirm that the notification appears on the phone; history saying “accepted” alone does not prove receipt.
5. Keep or disable the master switch as you prefer. Daily/weekly/abnormal schedules use your saved settings; Telegram remains a separate opt-in.

Physical Android background/lock-screen/image/action and device lifecycle checks remain deferred unless personally verified. The initial supported push providers are Chromium FCM and Firefox Mozilla; other providers fail closed. No real test notification was sent automatically during release.

## Safe personal inspection checklist

Use only the isolated preview for these fictional transactions. Preview navigation/simulations can be explored without repeated financial creation. Hosted financial tests need a separately agreed scope.

1. Open the automatic local session; inspect Home in Light/Dark/System, show/hide amounts and switch month. Expect fictional records and labelled personal versus cash totals.
2. Open Transactions → any shared row: see your share in the list and full bill/payer/shares/obligations/status in detail. Review a metadata edit, cancel, and expect no extra revision.
3. Insights → All time: see historical2024/2025records through today, not the selected month. Filter a category and open its source rows; expect matching totals. Inspect a bubble/accessible table and largest source.
4. People → Avery Quinn → netting. Owed to you₹45, you owe₹1,390. Use maximum: receivables₹20+₹25 selected, larger-side debts not silently chosen. Enter₹45 against the₹80cinema debt. Review shows owed-to-you₹0, you owe₹1,345, cash₹0 and spending₹0. Cancel to preserve the fixture; Confirm is optional only in this disposable preview.
5. Add personal description `Fictional preview tea`, amount12.50, Food, today. Review writes nothing; Cancel creates nothing. If deliberately confirmed locally, source correction/void retains audit history.
6. Smart notifications: see the simulation notice, register a simulated device, send explicit test, refresh/drain the local recovery worker if earlier work is ahead. Expect simulated PWA/Telegram acceptance, safe history and immediate repeat-test limit. Daily/weekly/abnormal demo buttons use mocked destinations and permanent period identities. No actual browser permission or Telegram message.
7. Navigate rapidly between People/details, Transactions and Insights; expect destination skeleton then correct current content. Test keyboard Tab/Enter/Escape, visible focus and a dirty-form discard cancellation. No zero totals should be used as a loading placeholder.
8. Sign out, use Back and reload a private route: expect login. Reopen the synthetic session when continuing. Installed PWA/TalkBack/actual push remain separate physical-device checks.

## Cleanup, limits and planned features

Restarting the isolated fixture is the safest reset; it recreates only its disposable in-memory data. For deliberately created synthetic hosted records, identify the exact records first, reverse/void dependent settlements before their loans/shared sources, then void personal entries; archive synthetic contacts/groups/categories only after checking dependencies. Never erase audit/replay/quota records or use TRUNCATE/reset/restore-over-production. Cleanup by keyword alone is unsafe. Do not change real records to make a test pass.

AI has a 10 accepted/day cap, minimum 15 seconds and Los Angeles midnight reset shown in IST. Accepted failed/cancelled requests count. At the limit use deterministic `/add`, manual forms, search/reports; no paid retry/model fallback. Sensitive information should use the non-AI path because free-provider processing is not guaranteed confidential.

There is no bank connection/payment initiation, multiple-payer split, multi-owner collaboration, offline financial write queue, receipt OCR or voice ingestion. Receipt/voice/bank-import Phase 3 is not started; notification/device acceptance does not authorize it. Historical production manual netting/Telegram/AI cancellation taps, physical Android/IME, actual assistive technology and naturally elapsed hosted session checks remain deferred/unverified unless separately completed; local mocks do not close them. [Release status](../CHANGELOG.md), [Setup gates](SETUP.md), [Recovery](RECOVERY.md).
