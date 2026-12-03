# ExpenseTracker / Stash user guide

**December 2, 2026:** Stash Phase2.6 is LIVE at https://expensetracker-psi-bay.vercel.app/ . See [section16](#16-stash-phase-26--current-production) for current screens/universal Review → Confirm. Release concluded with explicit deferred manual net/Telegram/device/AT coverage; see [production record](../PHASE_2_6_PRODUCTION_ACCEPTANCE.md). Original financial records preserved; test entries voided, not erased.

Reviewed November30,2026. **Phase1, Phase2 and Phase2.5 are LIVE and production acceptance passed.** Start with [section15](#15-phase-25--current-production-features) for current Telegram commands, notes, categories and limits; it supersedes older Telegram limitations in sections3–13. Earlier dashboard guidance remains useful. Phase3 has not started. Examples are instructions, not permission to alter real records. See [verified production acceptance](../PHASE_2_5_PRODUCTION_ACCEPTANCE.md).

The separately approved [clean start was completed](CLEAN_START_COMPLETED.md) on November 30: at that checkpoint the ledger/history and balances were empty, all13 default categories were available, and normal service was restored. Existing AI quota usage was preserved. Real usage has since resumed; do not treat that historical empty state as the current ledger or repeat the reset. Earlier acceptance examples describe historical tests removed by the approved clean start.

## 1. Open the app and sign in

- **Dashboard:** [expensetracker-psi-bay.vercel.app](https://expensetracker-psi-bay.vercel.app/)
- **Login:** [Sign in](https://expensetracker-psi-bay.vercel.app/login)
- **Shared expenses and debts:** [People & groups](https://expensetracker-psi-bay.vercel.app/people)

Enter the existing owner account's **Email** and **Password**, then select **Sign in**. Use your app account, not an API key or a Telegram token. This guide intentionally contains no email address, password or key.

Only the configured owner can use the dashboard. There is no public signup, account invitation or password-reset control in the app. If sign-in fails, check your existing credentials; account recovery requires help outside this app. If your session can no longer be refreshed, sign in again. There is no fixed logout countdown displayed.

Use **Sign out** on the main dashboard when finished. From People & groups, select **Dashboard** first. These pages require an internet connection. Refresh the dashboard after using Telegram; there is no live-update feed.

## 2. Open your Telegram bot

Your bot's username is **[@AIExpenseTeackerBot](https://t.me/AIExpenseTeackerBot)**. The spelling is `Teacker`, exactly as registered and confirmed by Telegram's bot metadata.

Open that link in Telegram, or search for the exact username. Open the private conversation and select **Start** or send `/start`. Use the owner Telegram account already authorized for this bot. Other users and group chats cannot use it to access your tracker.

The bot records information in your ledger. It does not transfer money, invite contacts or message the people you name.

## 3. What is available now

| Available feature | Where to use it |
| --- | --- |
| Owner login/logout and a mobile-friendly dashboard | Website |
| Personal expenses with amount, date, description, category and optional coverage note | Website; structured Telegram entry |
| Multiple personal expenses in one message | Telegram; up to 12 entries |
| Optional Gemini interpretation of ordinary personal expenses, with review before saving | Telegram `/ai` |
| Personal expense edits, versions, voids and revision history | Website; Telegram `/edit` and `/undo` |
| Monthly personal spending, payments made, cash received, category totals and previous-calendar-month spending | Main dashboard |
| Personal transaction search, category/month filters and pagination | Main dashboard |
| Saved contacts, one-time participants, aliases and reusable groups | People & groups |
| Shared expenses with one payer; equal, exact-amount, weight and percentage splits | Website; equal splits also through Telegram |
| Lending, borrowing, partial/full repayments and explicit debt allocations | Website; supported simple phrases through Telegram |
| Explicit netting of opposite debts with the same person | Website |
| Separate amounts a person owes you and you owe them; person-specific history | People & groups |
| Shared-expense replacement, financial reversals and retained history | People & groups |
| Draft confirmation/cancellation and protection against delivery/submission replay | Telegram and supported save operations |
| Background recovery of saved Telegram work after temporary processing/delivery failures | Automatic; no user setup needed |
| Installable app shortcut and a basic offline message | Supported browser/device; not offline bookkeeping |

All money is INR. Enter rupees, such as `12.50`; the app calculates using whole paise. Use positive amounts with at most two decimal places. In website amount fields omit `₹`, commas and currency words. Telegram examples may optionally use `₹` before the number.

The fixed categories are **Food, Transport, Groceries, Utilities, Shopping, Health, Other**. A coverage note is only a label, such as `November internet`; it does not spread a payment across months or create recurring charges.

### Understand the totals

| Example | Personal spending | Payments made | Cash received | Balance |
| --- | --- | --- | --- | --- |
| Your own ₹250 lunch | +₹250 | +₹250 | — | None |
| You pay ₹1,200 for yourself and two people equally | +₹400 | +₹1,200 | — | Each other person owes you ₹400 |
| Another person pays that same bill | +₹400 | — | — | You owe the payer your ₹400 share |
| You lend someone ₹500 | No change | +₹500 | — | They owe you ₹500 |
| They repay ₹200 | No change | — | +₹200 | Their debt falls by ₹200 |
| You borrow ₹1,000 | No change | — | +₹1,000 | You owe ₹1,000 |
| You repay ₹300 | No change | +₹300 | — | Your debt falls by ₹300 |

Cash received is not necessarily income: it includes borrowing and repayments. People & groups keeps opposite debts separate until you explicitly net them. It records your relationships with others, not debts between two other people.

For a shared purchase, either record the full shared bill or record only your own share as a personal expense. Recording both counts your share twice.

## 4. Every dashboard page and control

### Login

**Email**, **Password**, and **Sign in** are the available controls. A failed attempt displays a sign-in error; it does not offer a new account.

### Main dashboard

| Control or area | How it works |
| --- | --- |
| **Sign out** | Ends this browser's session and returns to login. |
| **Skip to transactions** | Keyboard shortcut link to the transaction section. |
| **Home**, **Transactions**, **Insights** | Jump to sections on this page. |
| **People & groups** / **Open shared expenses, loans and balances** | Open the separate shared-expense/debt page. |
| **Personal spending** | All ordinary personal expenses plus your shared-expense portions in the selected month. Loans/repayments add no spending. |
| **Payments made**, **Cash received** | Separate monthly cash movements, including the loan/repayment effects above. |
| **Insights** | Category totals and **Previous calendar month** spending. This is a full-calendar-month comparison, not an equivalent-days comparison or an AI report. |
| **New expense** | Complete **Description**, **Amount (₹)**, **Date**, **Category**, optional **Coverage**, then **Add expense**. It saves immediately. |
| **Month**, **Category**, **Search**, **Apply filters** | Choose the personal transaction list's month, category and description search. Clear Search and choose All categories to remove those two filters. |
| **Previous page**, **Next page** | Move through personal transactions, 25 per page. Links appear when applicable. |
| **Edit or void** | Expand one personal expense to see its ID, current version and editable fields. **Save changes** revises it; **Void expense** removes its financial effect while retaining history. |
| **Revision history** | Latest 25 personal-expense revisions dated in the selected month, including creates, edits and voids. |

**Filter details:** Month changes the monthly totals. Category and Search narrow only the personal transaction list; they do not narrow the totals or Revision history. Shared expenses and loans have their detailed list in People & groups, not in the main Transactions list. Search looks at personal expense descriptions, not coverage notes or contact names.

The New expense date initially defaults to today in India, even if you selected an older reporting month. Choose its date explicitly. If an edited expense moves to another month, view that month to find it. Saving an expense can reset the category/search filters. A successful personal create, edit or void currently uses the general message **Expense updated.**

### People & groups

**Dashboard** returns to the main page. The section links **Contacts**, **Groups**, **Shared expense**, **Loans**, **Settle**, and **History** jump down this page. **Shared ledger reconciled.** means its financial entries balance internally; it does not verify bank statements or prove that every real purchase was recorded.

| Area | Available controls |
| --- | --- |
| **Contacts and balances** | **Name**, **Save to address book**, **Add person**. Each contact shows **Owes you** and **You owe** separately. |
| **History for [name]** | Narrows shared/debt history and settlement choices to that person. It does not hide the other contact cards. **Show all history** and **Show all people** remove that person filter. |
| **Manage [name]** | Expand to change Name/saved status using **Update person**; add an **Alias** with **Add alias**; remove an existing alias with **Remove alias**; or **Archive person**. |
| **Reusable groups** | Enter **Group name**, tick **Saved people in this group**, then **Save group**. Expand an existing group's name to use **Update group**, **Use group for a split**, or **Archive group**. |
| **Shared expense** | **Description**, **Total (₹)**, **Date**, **Category**, participant checkboxes, **Paid by**, **Split by**, any share inputs and a calculated preview. **Save shared expense** saves immediately. |
| **Loans and borrowing** | **Direction**, **Person**, **Note**, **Amount (₹)**, **Date**, then **Save loan**. |
| **Repayments and settlements** | **Settlement type**, **Note**, **Date**, individual **Allocations in rupees**, then **Record settlement**. |
| **Shared and debt history** | Shows dates/types, active/Voided/Replacement status; expand **Allocation details** or **Settlement allocations**. Use **Replace expense** on an active shared expense, or expand **Void entry** and select **Confirm void**. |
| History **Previous page** / **Next page** | Move through shared/debt history, 25 entries per page. |

Successful saves show **Saved.** Validation errors ask you to check details. If a source has repayments, the app asks you to reverse the linked settlements first. If records changed while you were reviewing them, reload and inspect the current state before retrying.

People & groups History has person filtering and pagination, but no separate description-search, month or category filter. Its outstanding balances are not restricted to the main dashboard's selected month.

There is no separate dashboard AI chat, settings page, contact-invitation screen or group-chat integration.

## 5. Personal expenses and corrections

### On the website

Use **New expense** for ordinary purchases or just your own share when you do not want to track the full bill. For example: Description `Lunch`, Amount `250`, your actual Date, Category **Food**, then **Add expense**.

To correct it, find the row, expand **Edit or void**, change the fields, and select **Save changes**. Its version increases. To reverse it completely, use **Void expense**. This retains the old records; there is no hard-delete or unvoid button.

### All supported Telegram commands

Use these in the private bot conversation. Uppercase `ID`, `VERSION` and `YYYY-MM-DD` below are placeholders, not text to send literally.

| Command | Supported input example | Result |
| --- | --- | --- |
| `/start` | `/start` | Shows entry help; saves nothing. |
| `/help` | `/help` | Shows the same basic entry help. The guide covers more formats than that short reply. |
| `/add` | `/add 250 lunch \| Food` | Saves one personal expense immediately, dated today. |
| `/ai` | `/ai I spent 250 on lunch today` | Requests optional Gemini parsing; saves nothing until **Save expenses**. |
| `/edit` | `/edit ID VERSION 2026-11-29 275 lunch \| Food` | Replaces one personal expense's details using its current version. |
| `/undo` | `/undo ID VERSION` | Voids that specific personal expense at its current version. This is not “undo my last message.” |

For `/edit` and `/undo`, copy the full expense ID and current version from the saved reply or the dashboard's **Edit or void** area. For example, a new expense is v1; edit it with version `1`; after that edit, undo it with version `2`. `/edit` requires an explicit date, amount, description and category, and changes only one expense per command. It can also include the optional coverage field below. A stale version is rejected.

These correction commands are for personal expenses. Use People & groups to correct shared expenses, loans or repayments. Editing or deleting your original Telegram message does not correct or void a saved expense. An edited message gets correction instructions.

There are no implemented `/cancel`, `/balance`, `/split`, `/loan`, `/settle`, `/receipt`, `/report` or reminder commands. Cancellation is a draft button.

### Structured personal formats: no Gemini needed

```text
/add 12.50 tea | Food
/add ₹12.50 tea | Food
/add today 12.50 tea | Food
/add yesterday 20 bus | Transport
/add 2026-11-29 50 groceries | Groceries
/add 100 internet | Utilities | November coverage
/add 10 tea | Food; 20 bus | Transport
/add 10 tea | Food and 20 bus | Transport
```

You can also separate batch entries with line breaks. Use at most 12 entries. The optional fields are `| Category | Coverage`; omitted category means **Other**. Category names are matched without regard to capitalization. If you provide coverage, provide the category first.

These command-free forms also save personal expenses immediately:

```text
spent 250 on lunch | Food
today 250 lunch | Food
yesterday spent 250 on lunch | Food
2026-11-29 250 lunch | Food
```

Bare `250 lunch` has no supported routing prefix; use `/add 250 lunch` instead. Start a batch with `/add` for clarity. A batch inherits the latest date prefix: `/add yesterday 10 tea | Food; 20 bus | Transport` dates both entries yesterday. Add `today` or another explicit date to change it for a later entry.

Dates without a prefix default to the original message's date in **Asia/Kolkata**, including after delayed processing. `today`, `yesterday` and `YYYY-MM-DD` are the structured date formats. Money can have up to two decimals. Use `/add` only for personal spending: it does not turn a description containing “loan” into a loan.

## 6. Contacts, aliases and groups

1. Open People & groups → **Contacts**. Enter a person's Name and leave **Save to address book** checked for a reusable contact. Select **Add person**.
2. For a one-time participant, uncheck **Save to address book** before adding. The person still remains in history and is available for direct split/loan selection; they are not automatically deleted after use.
3. Expand **Manage [name]**. Add an Alias, such as `GuideAliasA`, to recognize another spelling of the same person in Telegram. Aliases do not create another person's balance. You can rename a contact, change their saved status, or remove an alias here.
4. Under **Groups**, enter a Group name, tick saved contacts, and select **Save group**. You do not add “Me” as a contact: the split form supplies Me separately.
5. Expand the group and select **Use group for a split**. It preselects its active members plus Me; review participants before saving. Use the link again when starting another group split.

Groups are reusable participant lists, not shared accounts with other logins. Changing group membership does not recalculate old bills. Existing share amounts and participant-name snapshots remain in history. A group does not automatically expand from its name in Telegram: list people individually there.

Telegram resolves a whole active contact name or alias, ignoring capitalization and surrounding spaces. It does not create missing contacts or guess fuzzy matches. Use distinct names/aliases; two matching contacts require clarification. Avoid names containing commas or the standalone word “and” for Telegram split lists, since those separate participants. Do not name a contact Me, I or Myself.

Archiving removes a person from new selections and Telegram lookups, but does not clear debts or erase history. Archived contacts remain visible with their balances. There is no unarchive control. Clear synthetic debts before archiving; keep real contacts active while you still need to record their repayments.

## 7. Shared expenses and splits

### On the website

1. Open **Shared expense**, directly or through **Use group for a split**.
2. Enter Description, full Total, actual Date and Category.
3. Tick the participants, including Me and the payer. Choose **Paid by** from those participants. Only one payer is supported per bill.
4. Choose **Split by**, fill any share inputs, and check every amount in the preview.
5. Select **Save shared expense**, then inspect **Allocation details** in History.

| Split by | Inputs for Me, A and B, with total ₹1 | Expected shares in that order |
| --- | --- | --- |
| **Equal shares** | No share values needed | ₹0.34 / ₹0.33 / ₹0.33 |
| **Exact amounts in rupees** | `0.50`, `0.30`, `0.20` | ₹0.50 / ₹0.30 / ₹0.20 |
| **Integer weights** | `1`, `2`, `3` | ₹0.17 / ₹0.33 / ₹0.50 |
| **Percentages** | `50`, `30`, `20` | ₹0.50 / ₹0.30 / ₹0.20 |

Exact inputs must add to the total; percentages must add to 100 and allow up to two decimal places; weights must be positive whole numbers. Zero shares are allowed for exact amounts/percentages, but the bill total must be positive. A warning and disabled save button mean the allocation is incomplete or invalid.

Remainder paise go to the largest fractional remainders; ties follow the participant order shown in the preview. Review that order instead of assuming alphabetical order. If A pays, your own share becomes **You owe A**; other people's debts to A are outside your ledger.

### All supported Telegram shared-expense formats

Create the contacts first. These are complete pattern examples, not general-purpose AI instructions:

```text
Paid 1200 for dinner split equally between me, GuideTest A, and GuideTest B
I paid 1200 for dinner split equally between me, GuideTest A and GuideTest B
GuideTest A paid 1200 for dinner split equally between me, GuideTest A, and GuideTest B
yesterday Paid 1200 for dinner split equally between me, GuideTest A, and GuideTest B
2026-11-29 Paid 1 for GuideTest dinner split equally between me, GuideAliasA, and GuideTest B
```

`I`, `me` and `myself` identify you. Omitting the payer before “Paid” also means you paid. List unique participants, including yourself and the payer. Names may be active contact names or aliases. Commas and “and” separate participants. These messages show **Review before saving**, exact shares and **Save entry** / **Cancel** buttons. Nothing is saved financially before confirmation. Telegram shared entries use category **Other** and do not attach a reusable group; use the website for other categories, unequal splits or group selection.

## 8. Lending, borrowing, repayments and settlements

### Loans on the website

Under **Loans and borrowing**, choose **I lent money** or **I borrowed money**, select the Person, enter a Note, Amount and Date, then **Save loan**. Use a useful note so you can later identify the specific debt. Loans do not add personal spending.

### All supported Telegram loan/repayment patterns

```text
GuideTest C borrowed 500 from me
I lent 500 to GuideTest C
I borrowed 1000 from GuideTest D
GuideTest C returned 200
GuideTest C returned 200 to me
GuideTest C repaid 200
GuideTest C repaid 200 to me
I returned 300 to GuideTest D
I repaid 300 to GuideTest D
```

Each creates a review draft with **Save entry** and **Cancel**. You can prefix any of these with `today`, `yesterday` or `YYYY-MM-DD`, and optionally put `₹` before the number. These deterministic Phase 2 messages do not use Gemini or its quota. Do not prefix them with `/ai` or `/add`.

Telegram repayments work only when there is exactly one eligible outstanding debt for that person and direction, the amount fits, and the repayment is not dated before the debt. Multiple possible debts require the website: the bot does not silently choose the oldest debt or combine them. Missing/ambiguous names or unsupported wording produce clarification rather than a financial entry.

### Repayment allocations on the website

1. Open **Settle**, or **History for [person]** to narrow the choices.
2. Choose **I received a repayment** when they paid you, or **I paid a repayment** when you paid them.
3. Enter Note and Date. Beside each relevant outstanding obligation, enter the amount being settled in rupees.
4. Leave unused allocation fields **blank**, not `0`. Allocate only for one person and the matching direction. Select **Record settlement**.

For a ₹500 loan with a ₹200 repayment, enter `200` beside that loan; ₹300 remains. For a full repayment, enter its entire remaining amount. You can allocate across several debts to the same person explicitly. You cannot overpay, combine different people, or date the settlement before a selected source debt.

### Explicit net settlement

If A owes you ₹500 and you owe A ₹200, both balances remain visible. To offset ₹100, choose **Net opposite balances**, allocate `100` to A's debt to you and `100` to your debt to A, then **Record settlement**. Balances become ₹400 owed to you and ₹100 owed by you. The net operation itself creates no cash movement or personal spending.

Both directions must total the same positive amount, all for the same person. Netting is a website feature, not a Telegram command.

## 9. Cancel, reverse or correct an entry

| Situation | Supported action |
| --- | --- |
| Unsaved website form | Leave the form without submitting; there is no separate Cancel button. |
| Unsaved Gemini personal draft | Tap **Cancel**. **Save expenses** on that same cancelled draft cannot save it. |
| Unsaved Phase 2 draft | Tap **Cancel**. **Save entry** on that same cancelled draft cannot save it. |
| Draft already saved | Cancel does not reverse it. Find the saved entry and use the appropriate void/correction control. |
| Personal expense needs changes | Dashboard **Edit or void → Save changes**, or `/edit` with ID/current version. |
| Personal expense should be reversed | **Void expense**, or `/undo` with ID/current version. |
| Shared expense needs changes | In People & groups History, select **Replace expense**, review the form and **Replace expense** to save. The old entry becomes Voided; the new one is marked Replacement. |
| Shared expense should be reversed | **Void entry → Confirm void** in its History row. |
| Loan, repayment or net settlement needs changes | Void the incorrect entry and record the correct one. There is no direct edit form for these types. |
| Source already has repayments/settlements | Void the linked settlement entries first, then replace/void the source. Re-enter any valid settlements against the corrected debt afterward. |

Replacement forms initially use **Exact amounts in rupees** to preserve the old allocation. If you change the total, adjust the shares or choose another split method before saving. Corrections/voids adjust the original effective expense month, rather than inventing a new purchase or income today.

Both draft types expire after about **30 minutes**. Expired or closed drafts require a new message. Repeated confirmation of the same saved draft does not create a second entry. However, sending the same wording as a **new Telegram message** is a new request and can legitimately create another entry. There is no general repeated-text duplicate warning.

If a reply is delayed, first refresh the dashboard and inspect history before sending another purchase. Background recovery may retry saved work, and a reply can be repeated even though the financial entry was saved only once.

## 10. Gemini: optional, limited personal-expense help

Use `/ai` only for non-sensitive ordinary personal purchases, for example:

```text
/ai I spent 250 on lunch today and 40 on a bus yesterday
```

Inspect every proposed amount, date, description and category. Tap **Save expenses** only if the entire draft is right; otherwise **Cancel** and send a complete revised message. There is no conversational draft editor or per-line approval. If the bot asks for clarification, nothing has been saved.

The configured model is **gemini-3.5-flash-lite**, with an application cap of **10 accepted new AI requests per quota day**, and a minimum spacing of about **15 seconds**. The quota day uses **America/Los_Angeles**, not midnight in India. There is no quota counter in the dashboard.

- An accepted new `/ai` request reserves a slot before calling Gemini. Later failure, clarification, or cancellation does not refund it. A batch uses one request; pressing Save/Cancel does not call Gemini again.
- At the app cap, the bot replies **AI quota reached. Use /add or the dashboard.** A provider quota error similarly directs you to manual entry. No expense is automatically saved by that failed request.
- A spacing warning asks you to wait briefly. Provider unavailability or invalid output asks you to use `/add` or try later. There is no automatic paid fallback, model substitution, or promised automatic resumption of a failed AI request.
- Personal website entry, `/add`, and deterministic Phase 2 messages continue working without Gemini.

The code minimizes text and blocks recognizable sensitive identifiers and unsupported split/loan wording, but it cannot guarantee that free text is non-sensitive. Do not send bank/account details, identifiers, contact details or confidential financial descriptions through `/ai`; use manual entry. Some explicit dates/long numbers can also trigger its identifier protection. Use structured `/add` when that happens. See [SETUP.md](SETUP.md) for the documented unpaid-service privacy limitations; an owner login does not make upstream AI processing private.

## 11. Your manual testing checklist

These checks are **not recorded as personally verified yet**. [PHASE2_RELEASE.md](PHASE2_RELEASE.md) specifically leaves real production browser interactions and Telegram button taps for optional manual acceptance: previous release tests used actual production HTTP/RPC requests and delivered bot replies. Steps 4, 7 and 8 below cover those remaining client interactions.

### Prepare safely

- Use only fictional records. Check that the names `GuideTest A`, `GuideTest B`, `GuideTest C`, `GuideTest D`, `GuideTest OneTime`, alias `GuideAliasA`, and group `GuideTest Group` are not already in use. If needed, choose a new consistent suffix throughout the examples.
- For fixed-date tests use **2026-11-29**, and select **November 2026** on the main dashboard. This date remains valid if you read the guide later. Record the month's starting totals so you can check changes rather than expect your real totals to be zero.
- Start with no outstanding debts for these new test contacts. Finish cleanup for each test before moving to the next unless a step says to keep a record.
- Use exactly the shown amounts and descriptions. `ID` in correction commands must be replaced with the ID of your own synthetic expense.

### 1. Sign in and personal website controls

- [ ] Sign in. In New expense enter Description `GuideTest personal`, Amount `0.10`, Date `2026-11-29`, Category Food, Coverage `Synthetic only`. Select **Add expense**. Expected: one row; November personal spending and payments made each rise by ₹0.10.
- [ ] Search `GuideTest personal`, Category Food, November 2026; select **Apply filters**. Expected: that personal row. Search a nonmatching description; expected **No matching expenses**, while monthly totals stay the same. Clear the search afterward.
- [ ] Expand **Edit or void**, change amount to `0.11`, select **Save changes**. Expected: v2, total change from the starting baseline now ₹0.11, and create/edit entries in Revision history.
- [ ] Select **Void expense**. Expected: no active row, totals back to the starting baseline, and a void revision at v3. History remains.

### 2. Personal Telegram commands and batches

Send:

```text
/add 2026-11-29 0.12 GuideTest command | Food
```

- [ ] Expected: a saved reply with one expense ID and v1, plus one dashboard row. Refresh the dashboard.
- [ ] Replace `ID` below with that synthetic expense's ID, then send the two commands in order:

```text
/edit ID 1 2026-11-29 0.13 GuideTest command corrected | Food
/undo ID 2
```

- [ ] Expected: edit reports v2, undo reports v3; the expense is no longer active. This must not change another expense.
- [ ] Send this separate batch:

```text
/add 2026-11-29 0.01 GuideTest tea | Food; 0.02 GuideTest bus | Transport | Synthetic only
```

- [ ] Expected: two expenses dated November 29, total ₹0.03. Void both through their own dashboard rows.

### 3. Contacts, alias, one-time participant and group

- [ ] Add saved contacts `GuideTest A`, `GuideTest B`, `GuideTest C`, `GuideTest D`. Expected: four contacts with zero balances.
- [ ] In **Manage GuideTest A**, add alias `GuideAliasA`. Expected: it appears under that contact, without another balance.
- [ ] Add `GuideTest OneTime` with **Save to address book** unchecked. Expected: marked One-time and selectable directly in a split, but not listed as a saved group member. Its saved status can be changed with **Update person**.
- [ ] Save `GuideTest Group` containing A and B. Expand it and select **Use group for a split**. Expected: Me, A and B are selected.

### 4. Equal split, replacement and another payer — test first

- [ ] In that group's split form use Description `GuideTest equal`, Total `1.00`, Date `2026-11-29`, Category Food, Paid by Me, Equal shares. Expected preview, with Me/A/B in that order: **₹0.34 / ₹0.33 / ₹0.33**. Save.
- [ ] Expected: spending rises ₹0.34 and payments made ₹1.00; A and B each owe ₹0.33. **Allocation details** shows those exact shares; **Shared ledger reconciled.** remains visible.
- [ ] In History select **Replace expense**. Change Description to `GuideTest equal revised`, Total to `1.03`, and select **Equal shares** again. Save with **Replace expense**. Expected: ₹0.35 / ₹0.34 / ₹0.34, the original marked Voided, and one active Replacement, not two active purchases. Void the replacement afterward.
- [ ] Create another ₹1 equal split with Me/A/B, description `GuideTest other payer`, same fixed date, but Paid by A. Expected: your spending +₹0.34, no cash payment by you, and **You owe A ₹0.34**. The app does not create a debt between A and B. Void it afterward; test balances return to zero.

### 5. All unequal split controls

Create a fresh ₹1 split each time, Me paying, date `2026-11-29`, participants Me/A/B in that order. Use a description starting `GuideTest unequal`. Void each saved entry before the next test.

| Select | Enter for Me / A / B | Expected preview |
| --- | --- | --- |
| Exact amounts in rupees | `0.50` / `0.30` / `0.20` | ₹0.50 / ₹0.30 / ₹0.20 |
| Integer weights | `1` / `2` / `3` | ₹0.17 / ₹0.33 / ₹0.50 |
| Percentages | `50` / `30` / `20` | ₹0.50 / ₹0.30 / ₹0.20 |

- [ ] Save and inspect Allocation details for each valid case.
- [ ] Before saving a separate test, try exact shares `0.50 / 0.30 / 0.10`, or percentages `50 / 30 / 10`. Expected: warning/disabled save and no financial entry. Clear or leave that unsaved form.

### 6. Website loan, repayment and protection checks

- [ ] Save a loan: **I lent money**, Person C, Note `GuideTest website loan`, Amount `5.00`, Date `2026-11-29`. Expected: C owes ₹5, payments made +₹5, no extra personal spending.
- [ ] In Settle choose **I received a repayment**, Note `GuideTest website repayment`, same date, and `2.00` beside that particular loan; leave all other allocation fields blank. Record settlement. Expected: C owes ₹3, cash received +₹2, personal spending unchanged.
- [ ] Try a new `4.00` repayment against the remaining ₹3. Expected: rejected; balance remains ₹3. Clear the invalid form.
- [ ] Try to void the original loan while its repayment is active. Expected: **Reverse the linked settlements before changing or voiding this entry.** Nothing is voided.
- [ ] Void the ₹2 repayment first, then the ₹5 loan. Expected: C's test balance returns to zero, both entries remain as Voided history.

### 7. Real Telegram Save entry, replay and cancellation — test first

Send:

```text
2026-11-29 Paid 1 for GuideTest Telegram dinner split equally between me, GuideAliasA, and GuideTest B
```

- [ ] Expected: correct contact resolution and ₹0.34/₹0.33/₹0.33 draft. Before tapping Save, refresh the website: no new financial entry from this draft.
- [ ] Tap **Save entry**, then tap **Save entry on that same draft again**. Expected: exactly one saved shared expense and only one set of balance changes. Do not send the message again to test replay; that would be a new request.
- [ ] Void that saved shared expense in the website History.
- [ ] Send this new cancellation test:

```text
2026-11-29 Paid 1 for GuideTest cancelled dinner split equally between me, GuideTest A, and GuideTest B
```

- [ ] Tap **Cancel**, then **Save entry on that same draft**. Expected: **Draft closed.** No new financial expense, spending or balance change. If the buttons have expired, repeat with a fresh synthetic draft within 30 minutes.

### 8. Real Telegram loans and repayments — remaining release acceptance

Send each message separately, review its draft, and tap **Save entry** before sending the next. C and D must start with no other outstanding test debts.

```text
2026-11-29 GuideTest C borrowed 5 from me
2026-11-29 GuideTest C returned 2
2026-11-29 I borrowed 4 from GuideTest D
2026-11-29 I repaid 1 to GuideTest D
```

- [ ] Expected after the first two: C owes you **₹3**; no personal spending from either entry.
- [ ] Expected after the last two: you owe D **₹3**; borrowing contributed ₹4 to cash received, repayment ₹1 to payments made, and neither increased personal spending.
- [ ] Inspect person-specific History and Settlement allocations. Void each repayment before its loan; expected test balances return to zero.

### 9. Explicit netting and ambiguity

- [ ] On the website lend A `5.00` and borrow `2.00` from A, using separate Notes `GuideTest net lent` and `GuideTest net borrowed`, fixed date `2026-11-29`. Expected: both directions visible: A owes ₹5 and you owe A ₹2.
- [ ] Record a **Net opposite balances** settlement with Note `GuideTest net`, fixed date, allocating `1.00` to each of those two obligations. Expected: A owes ₹4 and you owe A ₹1; the net settlement itself adds no cash or spending. Void the net settlement, then both loans.
- [ ] Optional ambiguity check: create two website loans to C of `0.10` and `0.20`, fixed date, with distinct `GuideTest ambiguity` notes. Send `2026-11-29 GuideTest C returned 0.01`. Expected: clarification to choose an allocation on the website; no automatic repayment or balance change. Void both source loans afterward.

### 10. Optional Gemini check — at most two new requests

Use fictional content only and do not deliberately exhaust the daily quota. These examples use **today**, so check the current India month on the main dashboard, not necessarily November 2026.

```text
/ai I spent 0.05 on lunch today
```

- [ ] Expected: a draft for ₹0.05 dated today, or a clarification/quota/unavailability message that saves nothing. Check the output rather than assuming the model is correct. If correct, tap **Save expenses** twice on the same draft: one personal expense only. Void that synthetic expense afterward.
- [ ] Wait at least 15 seconds, then send `/ai I spent 0.06 on dinner today`. If a draft appears, tap **Cancel** and then **Save expenses** on that draft. Expected: no expense. If already quota-limited, skip this optional check and use `/add 0.01 GuideTest fallback | Other` to confirm manual entry still works; void that fallback expense afterward.

### 11. Install/offline, keyboard and logout

- [ ] If your browser offers an installation/Add to Home Screen control, install the app shortcut and open it online once. There is no custom install button inside the tracker.
- [ ] With no form submission in progress, disconnect the device and reload the main dashboard or login page. Expected: **Expense Tracker is offline** and **Try again**. Reconnect and select Try again. The custom offline shell is implemented for `/` and `/login`; People & groups may instead show the browser's network error. No offline financial editing/saving is supported.
- [ ] Use Tab/Shift+Tab through fields and buttons, Space for checkboxes, and Enter on focused links/buttons. Check that focus is visible, labels make sense, and expandable sections can be opened.
- [ ] After cleanup, select **Sign out**. Visit or reload the dashboard and `/people`. Expected: login is required; sign in again when ready for real use.

## 12. Safely clean up your synthetic tests

1. Finish or cancel unsaved drafts; a saved entry needs a void, not Cancel. Do not confuse a new message with a replay of an old draft.
2. In People & groups History, identify the exact synthetic entries by note, person, date and amount. Person-specific History helps. **Void all synthetic repayments and net settlements first.**
3. Void the synthetic loans and active shared expenses next. Replaced originals already show Voided; void their active replacements rather than creating another replacement.
4. In the main dashboard, select the appropriate month, search `GuideTest`, and void each matching **synthetic personal** expense. Check the current month too if you used `/ai ... today`. Confirm each row is yours to clean up before voiding it.
5. Check every test person's **Owes you ₹0.00 · You owe ₹0.00** and **Shared ledger reconciled.** Compare monthly totals with your starting notes, allowing for any real entries you deliberately added meanwhile.
6. Under the test group, use **Archive group**. Under each test contact, remove the synthetic alias if desired, then **Archive person**. Archive the one-time test person too. Do this only after the test balances are clear.

Voided history and archived contacts intentionally remain. They are not active financial entries and are not an error. There is no supported “erase every test record” or bulk-delete button. Do not use database deletion or a production restore to tidy these tests, and do not touch the old release-test records or your real entries.

## 13. Current limits and troubleshooting

- **Precision and size:** INR only; at most two decimal places; maximum per recorded amount ₹9,999,999,999.99. Splits support 2–20 participants including yourself. A group can contain up to 20 saved people, but a split still cannot exceed 20 total participants after adding Me.
- **Text:** Telegram messages are limited to 1,000 characters; personal batches to 12 expenses; descriptions/notes to 200 characters; names, aliases and group names to 80; coverage to 120. Keep notes short and use a complete date when correcting an expense.
- **Lists:** Main transactions and shared/debt history show 25 per page. Personal Revision history shows only the latest 25 revisions in the selected month. Settlement choices show up to 100 outstanding obligations; a person's History narrows the list. At most 20 obligations can be allocated in one settlement. If a person still has more choices than the interface shows, get help rather than assume hidden debts are cleared.
- **No background screen refresh:** After Telegram confirmation or a change in another tab, refresh and review the current version. Do not submit an old open form blindly.
- **Restricted Telegram grammar:** Equal splits and simple loan/repayment phrases are supported; unequal splits, group-name expansion, multiple-payer bills, multi-debt allocations and netting need the website or are unsupported as described above. Ordinary unprefixed free text is not automatically sent to Gemini.
- **No ordinary purchase content deduplication:** Delivery/submission replay is protected, but two separate new messages or new forms can record two identical purchases. There is no bank matching or repeated-text duplicate warning.
- **No negative purchase/refund form:** Void an erroneous purchase; a real partial refund has no dedicated supported workflow. Do not disguise a refund as a repayment or negative expense.
- **Archive is not debt forgiveness:** Archiving contacts/groups leaves amounts and history intact, and there is no user-facing unarchive/unvoid control.
- **Offline:** Only a public offline message is cached for supported entry pages; there is no downloaded financial ledger, offline entry queue or later automatic sync. Already-open screen content can remain visible until you navigate/reload.
- **Temporary errors:** If data is unavailable or a save response is uncertain, reload and check the relevant history first. If reconciliation fails, stop making financial corrections and report it; the app does not automatically repair financial records.
- **Backup:** There is no user-facing export/restore control. The release record reports no hosted Supabase backup and only an encrypted local **Phase 1 ledger-only** snapshot from before Phase 2. It excludes later Phase 2 records, Auth, Vault and queue state and is not a complete, portable disaster-recovery backup. Do not rely on it as a backup of your new usage; arranging a separate secure backup remains an operational follow-up within the Free-only policy.

## 14. Not implemented yet

The documented **Phase 3** scope is planned, not available:

- Receipt/photo extraction, receipt previews and media duplicate warnings.
- Voice-note download/transcription and confirmation of interpreted actions.
- Natural-language report questions backed by bounded reporting tools.
- Advanced trends, coverage-period analysis and monthly reconciliation insights beyond the current totals/internal balance check.
- Opt-in daily reviews, monthly summaries and loan reminders with timezone, quiet hours, cooldowns and reliable delivery.

Media privacy and unpaid-service data handling must be resolved before receipt/voice processing is enabled. Sending photos or voice notes now does not create a supported expense draft.

The current app also has no multi-user collaboration, automatic bank integration, real money transfer, multiple currencies, custom category editor, recurring expense automation, CSV import/export, or offline financial writes. These are not promises for Phase 3.

## 15. Phase 2.5 — current production features

These additions are live now. The dashboard URL, owner login and **@AIExpenseTeackerBot** are unchanged. Refresh the dashboard after Telegram changes. This release records information; it never transfers money or messages the contacts you name.

### Everyday personal entry and notes

Send `150 lunch`, `80 auto`, `12.50 tea`, `0.05 tea`, `₹500 groceries`, or `lunch 150`. A clear personal expense saves immediately. Add `today`, `yesterday` or `2026-11-29` before an entry for its date (India time). `300 my share dinner` records only your share, with no debt.

Use `200 bread, groceries: bought for home` to choose the category and add a separate note. Without a category, local keywords choose one; unmatched/uncertain descriptions use Other. Explicit category wins over learned corrections, which win over keywords. Deliberately changing a saved expense's category teaches that exact description; changing only its note does not. Historical entries are never automatically recategorized.

Notes are optional, separate from the description and coverage, and allow up to **500 Unicode characters**. They do not change the amount, date, category or people. `200 groceries: bread and milk` is one expense. A note can contain `split`, `borrowed`, numbers, commas and more colons literally. Clear it through Edit → Note → `/clear`. The older website loan/settlement label **Note** becomes **Description**, with a separate optional note below it.

For a batch use `150 lunch; 80 auto`, a newline, or `150 lunch and 80 auto`. Once a note begins, use semicolon/newline for the next entry. For a literal separator, quote the note: `200 groceries: "bread; milk"; 80 auto: office`. Inside quoted notes, `\"` means a quote and `\\` means a backslash. At most 12 entries and 1,000 characters per message; an invalid batch writes nothing. A review that is too long is rejected rather than silently shortened. Existing `/add 150 lunch | Food` and coverage syntax remain supported.

### Save, correct and undo

Saved replies show the entries, category/date/note, and **Today / This month personal spending**. Shared spending means your own share, rather than the whole bill. Loans and repayments are excluded from spending.

- **Edit** → choose Amount, Description, Category, Date or Note → send `/value NEW VALUE` → inspect Before/After → **Save** or **Cancel**. Amounts entered with `/value` are rupees; dates use `YYYY-MM-DD`. `/clear` only clears a requested note.
- **Undo** asks for confirmation and retains a void revision. It does not erase history. Each batch entry has its own controls.
- `/cancel` closes an active input/choice without financial writes. Unrelated plain messages are not silently used as field values; use `/value` explicitly. Controls expire after 30 minutes; use `/last` for fresh controls if an entry changed.
- `/last` shows five recent entries with actions and **Next 5**. `/last tea` searches descriptions and notes. `/last page 2` opens the next page. Shared/debt edits expose note-only correction; financial replacement and linked settlement handling remain in People & groups.
- A separate similar personal message within five minutes warns about a possible duplicate. Compare amount/date/description/category and notes, then **Save anyway** once or **Cancel**. Telegram redelivery and repeated Save are separately protected and cannot create a second financial write. A repeated purchase can be legitimate; the app never merges/deletes it automatically.

Legacy `/edit ID VERSION YYYY-MM-DD 150 lunch | Food` and `/undo ID VERSION` still work. They apply directly as before; button corrections offer the safer review flow. Omitting a note in legacy `/edit` preserves it.

### People, aliases and reusable groups

Use `/people` or `/people Rahul` to browse/search; `/people page 2` continues the list. Examples:

```text
/people add Rahul
/people alias Rahul | R
/people rename Rahul | Rahul S
/people unalias Rahul S | R
/people save Rahul S
/people archive Rahul S
/groups add Roommates | Rahul S, Karan
/groups save Roommates | Rahul S, Karan
/groups rename Roommates | Flatmates
/groups archive Flatmates
```

Each change requires review and Save. Create saved contacts before creating a group. Group members exclude Me; Me is added when splitting. `/people save NAME` turns an existing one-time contact into a saved contact. Archiving preserves history and debts; it does not forgive a balance. No unarchive control is introduced. If a feature is paused after opening a review, its old Save is blocked; Cancel remains available.

An unknown name in a financial entry offers **new saved contact**, **new one-time contact**, matching existing contacts or **Cancel**. No new contact is created until the final financial Save. Similar names are suggestions, never automatic merges. If a name could mean a saved group or contact(s), choose explicitly. A changed group/contact/debt makes the preview stale; resend and review it.

### Shared expenses

```text
900 dinner split Rahul, Karan
900 dinner split 3 with Rahul, Karan
Rahul paid 900 dinner split me, Rahul, Karan
1200 dinner split Roommates
900 dinner, me 300, Rahul 400, Karan 200
900 dinner split exact me 300, Rahul 400, Karan 200
1000 dinner split percent me 50%, Rahul 30%, Karan 20%
600 dinner split weights me 1, Rahul 2
900 dinner split Rahul, Karan: birthday
```

The first two include Me and default to Me paying. The count includes Me. Review payer, each exact share, your personal share, cash paid and who owes whom before Save. Choose unique participants including Me and the payer. Exact shares must add to the bill; percentages must total 100%; weights are positive integers. Extra paise go by the existing largest-remainder rule, with displayed order breaking ties: ₹1 among Me/A/B gives **₹0.34/₹0.33/₹0.33**. Incomplete split messages offer method buttons with supported examples; nothing is saved by choosing an example. Multiple payers are unsupported.

On the dashboard, **Replace expense** keeps the same category after a rename and shows its old recorded label. If that category was archived, explicitly choose an active category before saving; the form will not choose one for you. Existing note and exact shares stay filled in. INR is the only supported currency; foreign-currency markers in the financial part are rejected. Currency words inside an optional note remain literal text.

### Loans, repayments and explicit settlements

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

All debt mutations require Save. **Lent / Rahul borrowed** means Rahul owes you. **Borrowed from Rahul** means you owe Rahul. **Returned / paid me** reduces a receivable; **repaid** reduces a payable. If there is one eligible debt, review the allocation. With several, the bot lists numbered references with dates, direction and remaining amount. Send `/value 1=100;2=50` to allocate exactly ₹100 to item 1 and ₹50 to item 2. The sum must match the requested repayment. References belong only to that active review; never reuse numbers from an old message.

`settle Rahul` lets you choose Receive repayment, Pay repayment or explicit netting. Enter an amount when asked, then choose allocations. Netting requires equal allocations to opposite directions for the same person. No automatic FIFO, hidden credit or silent netting occurs. Overpayment and stale allocations are rejected. Use **Add/edit note** before Save if desired, then `/value NOTE` or `/clear`; the original Save becomes unusable and a replacement review is issued. For an AI batch, change each saved note separately or cancel and send corrected entries.

Void settlements before their source loans/shared expenses. Use the dashboard for financial replacement of a linked shared expense. Archived-contact debts remain visible in balances; use the dashboard if an archived contact is unavailable to Telegram name resolution.

### Categories, reports and AI quota

`/categories` lists active/archived categories and learned exact-description rules. Examples: `/categories add Hobbies`, `/categories rename Hobbies | Leisure`, `/categories alias Leisure | hobby`, `/categories archive Leisure`, `/categories forget exact description`. Review before Save. Category names/aliases must be unique after normalization; referenced categories are archived rather than deleted. Keep Other available for unmatched input, or specify an active category explicitly.

The defaults are Food, Transport, Groceries, Utilities, Shopping, Health, Other, Rent & Housing, Entertainment, Subscriptions, Education, Personal Care and Travel. Subscriptions is a label, not automatic recurring billing.

`/start` gives a menu; `/help` lists examples. `/today`, `/yesterday`, `/week` (Monday–Sunday), `/month`, `/balance`, `/people`, `/groups`, `/categories`, `/last` and `/quota` use database queries, **not AI**. Reports separate personal spending, cash paid and received, show categories and previous-period totals. Daily average divides by elapsed calendar days for the current period and all days for a completed period. `/balance` lists gross amounts; `/balance page 2` continues contacts. Directory pages show ten entries.

Only explicit `/ai TEXT` uses Gemini. It always needs review; it cannot save model output directly. **10 accepted requests/day**, at least **15 seconds apart**, with day reset at midnight Los Angeles time, shown in IST. Failure/cancellation still uses an accepted request; Save/manual/report/edit uses none. When exhausted or unavailable, use `150 lunch` or `/add 150 lunch | Food` immediately; no model or billing fallback occurs. Explicit notes/custom category labels stay local, but amounts/dates/common expense text still reach the unpaid provider. Keep sensitive details manual.

### Dashboard and private downloads

Use the existing pages as described earlier: category choices include active custom categories, forms show optional notes, personal revisions retain old/new notes, People history offers **Edit note**, and the main Search matches descriptions **or notes**. Financial totals and layout stay the same. Shared/debt note history is included in JSON recovery data; the dashboard does not add a new note-revision timeline or unified-history page.

While signed in as owner, open these paths on the dashboard's own domain:

- `/api/phase25/export` — complete versioned logical recovery JSON, with counts/checksum. It includes historical and voided records; it is sensitive.
- `/api/phase25/export?format=csv&scope=personal` — personal revision CSV. Other scopes: `shared`, `allocations`, `loans`, `repayments`, `settlements`, `contacts`, `aliases`, `groups`, `members`, `obligations`, `notes`, `categories`. Status distinguishes historical/active/voided/archived rows. IDs link related files; integer paise and readable rupees are separate columns. Formula-like text gets a protective apostrophe.
- `/api/phase25/history?q=tea&limit=5&offset=0` — bounded unified description/note search. Optional `start=YYYY-MM-DD`, exclusive `end`, `person=UUID`, `kind`, `voids=true`; IDs are an advanced backend interface, not ordinary Telegram inputs.
- `/api/phase25/report?start=2026-11-01&end=2026-12-01` — deterministic report; optional `previous_start`/`previous_end` for comparison. `/api/phase25/quota` gives quota state.

Downloads require the owner session, never a public URL or Telegram backup attachment. The `notes` CSV contains shared/debt note revisions; personal note revisions are in `personal`. JSON export is logical application recovery, not a complete Supabase backup. Follow [the encrypted backup runbook](PHASE_2_5_BACKUP.md); do not edit/import financial CSV files into the app (CSV import is unsupported). HTTP downloads have a 4 MB budget; larger backups use the agreed PostgreSQL procedure. Telegram debt menus handle at most 20 obligations; use the existing dashboard for larger bounded selections. Long results ask for a narrower query instead of silently cutting financial text.

### Safe personal tests you can try now

1. Record starting totals. Send `0.05 Phase25Test tea: original`. Expect one ₹0.05 expense and visible note. Send the same text as a **new** message: expect a duplicate warning. Cancel; verify no second expense. A real delivery replay must also create nothing extra.
2. `/last Phase25Test` → Edit → Amount → `/value 0.07` → Save. Expect version 2, ₹0.07 and old history. Edit Note → `/clear` → Save. Expect unchanged amount, cleared active note and preserved earlier note. Search a replacement note on the dashboard. Undo → confirm; active total returns to its starting value.
3. `lent Phase25Test A 5` → choose a new saved contact → Cancel. Expect no contact/loan. Repeat and Save. Expect receivable ₹5. `Phase25Test A returned 2` → Save; expect ₹3, no spending. `borrowed 4 from Phase25Test A` and `repaid Phase25Test A 1`, each saved, produce payable ₹3. Use `settle Phase25Test A` only for explicit allocations/netting; check every direction and amount.
4. Create saved test A/B contacts and a test group. Send `1 Phase25Test dinner split Phase25Test A, Phase25Test B`. Expect Me ₹0.34, others ₹0.33, total ₹1. Cancel once, then repeat/Save and check balances. Test exact/percent/weights examples with synthetic contacts and review conservation.
5. If AI is enabled, `/ai I spent 0.05 on tea today: Phase25Test AI` → Cancel → old Save. Expect no expense and one accepted request used. Do not exhaust real quota; cap tests are automated with mocks. Verify `/quota` reset text.
6. Download JSON/CSV privately and follow the encrypted backup runbook. Hosted acceptance has passed as recorded in [the production report](../PHASE_2_5_PRODUCTION_ACCEPTANCE.md); you can optionally repeat a small test on your own phone. The automatic release tests already cleaned up their synthetic entries and retained audit history.

Clean up only the identified synthetic entries: void repayments/netting first, then loans/shared sources, then personal expenses. Check zero test balances and reconciliation, then archive test people/groups/categories. Keep all audit history; never delete real data or restore over production for cleanup.

Still unavailable: receipt/voice processing, natural-language AI reports, reminders, dashboard redesign, charts/dark mode/settings overhaul, multiple payers, bank integration, collaboration, currency conversion, recurring automation, refunds/negative purchases, CSV import, unarchive/unvoid and offline financial writes. Phase 3 remains planned.

## Implementation references (continued)

This guide follows the actual [dashboard](../src/app/page.tsx), [personal actions](../src/app/actions.ts), [People & groups page](../src/app/people/page.tsx), [split controls](../src/app/people/split-form.tsx), [shared/debt actions](../src/app/people/actions.ts), [Telegram handler](../src/server/telegram/bot.ts), [personal parser](../src/domain/telegram-text.ts), [Phase 2 parser](../src/domain/phase2-text.ts), [Phase 2 draft logic](../src/server/telegram/phase2.ts), [Gemini handling](../src/server/ai/gemini.ts), quota/draft migrations and [offline worker](../public/sw.js). The [release record](PHASE2_RELEASE.md) distinguishes production HTTP/RPC evidence from the manual client checks above.

## 16. Stash Phase 2.6 — current production

The December 1 refinement adds organic proportional glass circles, semantic category colours, two-letter contact initials, centred desktop entry dialogs and sticky form actions. Tiny circles remain visual only when they would be smaller than a44px touch target; use the full-size ranked category links below them. The chart shows the largest categories, with the exact complete breakdown retained. Search all active categories from the entry form; optional notes expand when needed. Light/Dark/System and privacy affect the same data, never the stored calculations.

For the dedicated realistic preview, start the existing local fixture with `--visual-fixtures` instead of `--phase26-fixtures`. Visual data and technical regression records are seeded into separate disposable database instances. The visual session opens the last completed month automatically so that varied-date charts remain meaningful even on the first day of a new month. Reopening/restarting this fixture discards only local synthetic records.

This section describes deployed Stash. Owner approved design/release. Existing account/real ledger/bot/security/Gemini configuration preserved. The loopback preview below remains optional and isolated.

Open **http://127.0.0.1:3101/session** while the local fixture is running. It opens Stash on **http://127.0.0.1:3100/** with clearly synthetic records. Do not enter your production password. See [restart instructions and release safeguards](../PHASE_2_6_RELEASE.md).

### Find your way around

On a phone, the floating bar opens Home, Insights, Add (+), People and Profile. Profile is Settings. Other pages are linked in Settings and Help. On desktop, the collapsible sidebar contains every destination. The top search finds descriptions, notes, contacts and groups without AI. Use the eye button to hide/show amounts and the calendar button to open Insights’ calendar.

| Page | What to do |
|---|---|
| Home | Change month with arrows or the month picker. Personal spending includes only your share of shared bills. Cash paid/received includes loans and repayments; it is not a bank balance or income. Use quick actions, recent rows and People/Insights links. Desktop also shows category bubbles and daily spending. Refresh after a Telegram entry; there is no live polling feed. |
| Transactions | Set Day, Monday-based Week, Month, Year or an inclusive Custom range. Filter by type, category, person, group, status, or search descriptions/notes. Find more contacts/groups with the searchable selectors. Unassigned allocations require clearing Group. Select a row for details; your filters stay. Pagination restarts with an explanation if the ledger changes between pages. |
| Transaction details | Read type, version, date, current/recorded category, payer/group, historical participant shares, obligations and explicit allocations. Expand revision history and source identity. Personal corrections have a before/after review. Shared financial corrections use a linked replacement; notes use version checks. Void reverses financial effect while retaining history. Reverse linked repayments before their source. |
| Add (+) | Choose personal expense, split, lend, borrow or settlement. Amounts allow at most two decimal places, INR only. Use Today/Yesterday or a date; notes allow 500 characters. Coverage is a label, not a scheduled payment. Every website financial type requires Review then explicit Confirm; Review creates no financial entry. Cancel creates no staged contact or transaction. |
| People | Switch Groups, Contacts and Activity. Search names/aliases; show settled/archived records as needed. Owed and owe are separate gross balances; net is display only. Contact detail lists all-date open obligations separately from filtered activity. Create/manage contacts and reusable groups, aliases, saved/one-time status and curated group appearance. Archived contacts with debts remain visible and settleable. |
| Insights | Choose date/filter scope. Switch category Bubbles/Donut/Bars, select a category or day, inspect cumulative spending, compare equal elapsed periods, browse year/month/category trends, largest personal shares and group full-bill/Me totals. Calendar weeks start Monday; arrows fetch another month. Future hatching means future date, not predicted spending. Exact lists/tables accompany charts. |
| Reports | Review exact filtered daily/category totals and download the matching summary CSV. These summaries do not replace the complete recovery export. |
| Categories | Keep all13 default identities, including the existing Flat rename. Add a custom category, rename/add aliases, choose a curated icon/colour, archive or inspect learning/history. Renames keep old labels. Other stays available. Forgetting a learned rule does not change old transactions. |
| Settings / Profile | Change Light, Dark or System; preferences remain on this device. View actual accepted AI usage, reset time in IST, 15-second spacing and paused/manual fallback status. Open categories, export, Telegram guide, Help, installation guidance and Sign out. There are no billing/model controls. |
| Export | Download the full private recovery JSON or one of the complete CSV scopes, including relevant history. Files reveal real amounts even with screen privacy enabled; downloads are not automatically encrypted. Store privately. Follow the encrypted-backup/isolated-restore instructions before relying on a recovery file. |
| Telegram guide / Help | Search the implemented command/example catalogue and read correction, privacy, backup and installation guidance. The existing bot username/link remains in section2; no bot credential is exposed. |

### Record each type

- **Personal:** Add → Expense; enter `250`, `Lunch`, Food, today and optional note; Tap Review transaction (nothing is saved yet), inspect the details, then Confirm transaction. Your spending and cash paid each rise by ₹250. A distinct identical purchase within the recent duplicate window asks whether to Save anyway or Cancel; retrying the same saved request does not create a second entry.
- **Equal split:** Add → Split expense; choose Me and two contacts, Paid by Me, amount `1`, Equal. In displayed participant order, shares are ₹0.34, ₹0.33, ₹0.33. Review the full bill, personal share, cash paid and each owner-related debt. Confirm saves once.
- **Unequal split:** Choose Exact rupee amounts (shares must equal the bill), Percentages (must total100%) or Positive integer weights. For a ₹100 two-person bill, Exact `30`/`70`, Percent `30`/`70`, or Weights `3`/`7` each gives ₹30/₹70. Extra paise follow largest remainder, then displayed order. Me may have a zero share; total bill must be positive.
- **Someone else pays:** Choose that participant under Paid by. Your spending is still your share; your cash paid is zero and you owe the payer your share. Stash tracks owner-related obligations, not every third party’s debts to each other.
- **Reusable group:** People → Add group; name it and choose saved active contacts. Me is included automatically. Save, then start a group split. Membership changes affect future selection; historical shares and debts remain unchanged.
- **One-time person:** In a split, add a One-time participant. They are created only when the reviewed transaction saves. Later promote/save them in People to reuse them in groups.
- **Lending / borrowing:** Pick Lend or Borrow, contact, amount, date and description. Review separate balances before/after. Lending creates cash paid and a receivable; borrowing creates cash received and a payable. Neither is personal spending.
- **Repayment:** Open a contact → Settle up. Choose Receive or Pay and enter amounts against the eligible source obligations explicitly. You can load further obligation pages. Partial amounts are supported; overpayment and stale balances are rejected. Stash records the settlement; it does not transfer money.
- **Net:** Choose Net only when deliberately offsetting this contact’s opposite balances. Select both directions with equal total allocations. No cash moves and no spending is added. There is no automatic netting or FIFO allocation.

### Corrections and input safety

Open a personal detail → Edit personal expense → Edit personal expense (or Reveal editing fields with privacy on). Change fields, Review correction, inspect Before & after, then Confirm correction. Keep editing returns to the correction draft. New transactions use Edit details to return from review with all fields preserved. Connection errors retain fields and request identity. A committed response that was lost can be retried without another revision. If another session changed the source, use the explicit Load current version control after accepting that the old draft will be replaced.

For a shared bill, Review replacement expense opens the original with its loaded version. Correct the bill and review its reversal/replacement. A concurrent note or financial edit requires reloading; old fields cannot silently overwrite the current source. A loan/repayment financial correction uses a reversal and new record; notes can be corrected separately.

Dirty forms ask before leaving by link, Back/Forward, closing or reloading. Cancel/Discard is deliberate. Recoverable metadata errors keep fields inline; successful metadata forms are disabled until **Reload for another change**, preventing an accidental second creation. Closing/refreshing after accepting discard loses the unsaved draft; private financial drafts are not stored in browser storage.

### Manual preview checklist

Use a fresh synthetic fixture for these tests. Starting/restarting the fixture never restores over production.

1. Open Home at phone and desktop widths. Change month twice and return; the input and heading must agree. Toggle Dark, reload, choose System and change the OS preference; colours should follow. Toggle privacy; amount cells show `••••` and financial charts hide.
2. Save `250` / `Preview lunch` / Food. Search `Preview lunch`, inspect detail and version1. Save the same details as a new entry; Cancel the duplicate review and check there is still one active expense. Deliberately Save anyway only if testing a second real purchase.
3. Correct the first amount to `275` and note to `Preview correction`. Review before/after, Confirm; expect version2, one current expense and both revisions. Void it; expect zero spending from that record and retained void/revision history.
4. Create two saved contacts `Preview Alex` and `Preview Sam`, then `Preview Flatmates` with both. Split `1` / `Preview equal` paid by Me. Expect shares34/33/33 paise and exact total100. Repeat using Exact/Percent/Weights with the supported examples above, including payer Alex. Check spending versus full bill versus cash.
5. Add a one-time participant `Preview cancelled`, prepare a split, then Cancel. Search People and Transactions; this participant and expense must not exist.
6. Lend Alex `100`, then Borrow Alex `40`. Expect Owes you₹100 and You owe₹40 separately; personal spending unchanged. Receive `25` explicitly against the loan: receivable₹75. Try `100` against its remaining₹75; no save. Net₹40 in each direction: receivable₹35, payable₹0, no netting cash movement. Reverse in dependency order if undoing this sequence.
7. In Transactions, combine a custom range, person/type/category filters and note search. Open/close details and page results; filters must remain. Reports/CSV and matching chart drilldowns must reconcile to that scope. Group repayments show only their linked group allocations; unrelated loan portions remain unassigned.
8. Calendar → Previous month → select a recorded day → View day. Expect the actual fetched month/day and matching rows, not fabricated zero amounts. Try a leap day and empty month. Read every chart’s exact-value fallback.
9. Rename a synthetic category/add alias and curated appearance. Historical recorded labels stay visible. Try a duplicate category name; expect an inline error with your input retained. Inspect learning and forget only a synthetic rule. Other cannot be archived.
10. Open every page via mobile Settings links and desktop sidebar. Tab through controls, test focus visibility and native modal focus/Escape. Go offline: only the public offline screen should load; no balances or financial writes are cached/queued. Reconnect; Sign out, then Back: private data must not reappear. Production owner login/logout/Back/private denial passed; installed-device behavior remains separately unverified.
11. Local AI is paused and no provider is called. Verify Settings explains the production policy: **Gemini3.5 Flash-Lite, Free-only, exactly10 accepted requests/day, at least15seconds apart**. At cap/spacing/provider error, manual entry remains available. Failed/cancelled accepted requests are not refunded. The quota resets at Los Angeles midnight, displayed in IST with daylight-saving changes, not IST midnight.

### Telegram and limitations

All Phase2.5 commands, natural-language financial formats, quoted notes/batches, current edit/note/undo controls and `/ai` confirmation remain supported; see section15 and the searchable local Telegram guide for the complete syntax. New deterministic category shorthand is `300 internet | Flat` or `250 cafe | Food`: the exact active category name/alias wins over an old learned description rule. Explicit category syntax and recognized debt/split routing remain authoritative. Ambiguous or archived category labels require selection. Ordinary messages do not invoke Gemini; only `/ai` does.

Stash is INR-only and owner-only. It does not connect to banks, move money, infer income/bank balances, automatically settle debts, infer historical group membership, auto-sync in the background, or queue writes offline. Privacy masks numerical UI labels/charts; free text, input editing, Telegram and downloaded files can still reveal private details. Full logical exports exclude unsaved interaction tokens and managed Supabase platform/Auth secrets. No public reset control exists.

Receipt OCR, voice/media intake, AI report tools, recurring/reminder delivery and Phase3 work are **not implemented in this release**. Deterministic charts are deployed and consume no AI quota. Migration/deployment/owner approval/login/logout/scheduled recovery verified. Genuine current-release Telegram/AI taps and final manual net confirmation explicitly deferred, not passed or inferred from simulations.

### Clean up preview data

The easiest safe cleanup is to stop/restart the isolated fixture: only its disposable synthetic database is recreated. If practicing normal ledger cleanup, reverse synthetic settlements before their source loans/shared bills, void synthetic personal expenses, then archive only zero-balance synthetic contacts/groups/categories and forget their synthetic learning. Audit/replay history remains by design. Never run the historical clean-start reset again, hard-delete real records, clear quota or restore a backup over production to tidy test data.

### Mobile-first refinement preview

Desktop design is retained. Mobile Add opens from the bottom and hides underlying navigation; long forms scroll inside the sheet. Every new transaction follows **Enter details > Review transaction > Confirm transaction > server-confirmed success**. Edit details keeps your inputs. The status above the primary action explains missing/invalid fields; individual errors appear after you leave a field. Optional category browsing, participants, notes and coverage use disclosure. Required fields remain required.

In Settle up choose **They pay me**, **I pay them** or **Net balances**. Select the contact to see outstanding amounts. With one debt, typing a payment fills that visible debt allocation; partial payments are allowed. With multiple debts, enter allocations that add up to the amount, or explicitly choose **Use full outstanding** after loading all debts (at most20 allocations per transaction). This shortcut displays every allocation; it is not FIFO or silent netting. Net balances requires equal positive allocations in both directions and moves no cash. An overpayment explains its per-debt limit. If the balance changed, start a fresh review: current debts reload and your description/note/entered values remain available for correction.

After server success, Done closes, View transaction opens its history, and Undo opens the existing reversal confirmation. It does not erase the record. Reverse dependent settlements first. A matching personal expense added while another draft was being reviewed triggers a fresh duplicate warning; Save anyway acknowledges that current warning explicitly.

Mobile Profile groups appearance/privacy, categories/learning, Telegram/AI, data/recovery and application/account. The privacy switch masks amounts; detailed AI policy/quota and security explanations remain available when expanded. Insights keeps the main category view prominent; open the named summaries for Calendar and secondary reports. Contact/group and transaction details focus on the selected record; use All contacts/groups or Close to return.

Actual before/after gallery and final mobile evidence: private/phase26/mobile-refinement/. Gallery records are local/synthetic; approved application is deployed. Physical installed Android/real keyboard/TalkBack behavior requires the separate device checklist in PHASE_2_6_RELEASE.md. Production and Gemini settings are unchanged.


## 17. Phase 2.6.1 — current production

Released December3 at the same website and @AIExpenseTeackerBot. No new login or configuration is needed. Earlier sections describing UX001–004 as planned are superseded by this section. Push notifications/preferences and Phase3 features are still not available.

**People now starts with Contacts**, followed by Groups and Activity. Existing direct links, search, Show settled, Include archived and balances still work. All groups and group-form Cancel return to Groups. Month and tab changes acknowledge your choice while loading; old totals hide until the new period arrives. Refresh/return/reconnect checks current server data; offline financial saves are not supported.

**Give a shared category explicitly** using your saved people/groups and active category names/aliases:

- `80 vim+scrubber split W103, flat`
- `80 vim+scrubber, flat split W103`
- `900 dinner split Rahul, Karan | Food`
- `900 dinner, Food split exact me 300, Rahul 400, Karan 200`
- `1000 dinner split percent me 50%, Rahul 30%, Karan 20% | Food`
- `600 dinner split weights me 1, Rahul 2 | Food`

Names are examples: W103 must be your actual saved group; Flat must be an active category/name alias. If a trailing word could be both a category and a person/group, the bot asks for clarification and saves nothing. Put the category before split or after `|`. Explicit categories beat learning; renamed categories use their current saved labels. Old transactions are not automatically recategorized. These commands never call Gemini.

**Manage a shared bill:** tap its Shared row or source link from Home, People, Search or a category report. Lists show your share; detail shows the full bill, shares, payer, group, outstanding obligations and status. Open Edit shared expense details for description/category/date/note/coverage. Save updates the same record/version and revision history; financial allocations and repayments remain unchanged. Changing date moves the reporting period. For amount/payer/participants/group/method, choose Review financial changes and compare old/new impacts. It creates a linked replacement only after confirmation. Active linked repayments block this financial correction: review and reverse them first. Never silently reallocate or remove payments.

**Repayment buttons:** send `Yash paid me 300` or `I paid 259 to Prisha` using saved names/aliases. When debts need allocation, select descriptive obligations, then Full, Allocate remaining or Enter partial amount. Select several if necessary until remaining-to-allocate is zero. Review repayment shows exact allocations, before/after balances, cash movement and zero personal spending. Save is required. Edit allocations closes the earlier Save button. Cancel saves nothing; saved Undo is a guarded reversal. Advanced `/value 1=100;2=50` still works with the shown global numbers.

**Settle a contact:** `settle Yash` offers only relevant positive directions. One-sided debt offers Full or Custom; both directions remain separate and show Explicitly net opposite debts as a separate choice. Full displays all proposed allocations before Save; no FIFO/netting is guessed. Custom opens a prompt accepting `100` or `/value 100`; plain numbers work only in an active amount prompt. Zero balances and overpayments are blocked. Use `I paid Prisha 259` or the clearer `I paid 259 to Prisha` for repayment; explicit amount-to wording preserves numeric-ending/complex saved names. Unclear wording asks for clarification.

Telegram is limited to20 outstanding obligations and the existing maximum payment; use the dashboard beyond that. Long source names are complete on selection/proposal pages and may be marked abbreviated in final summaries; money is unchanged. Drafts expire after30minutes. Changed source metadata/group/balances invalidate stale reviews. Gemini remains explicit `/ai` only, gemini-3.5-flash-lite Free-only10/day/15seconds with the existing Los Angeles reset; at the cap use manual deterministic entry. No automatic model or paid fallback exists.

For ordinary first use, try Contacts/group navigation, a month change and reading a Shared detail. Record only your own genuine next expense when ready; no extra production test expenses are required. Optional manual financial Telegram/device acceptance remains DEFERRED, not certified by API/native tests. Never rerun the historical clean-start reset or migration cleanup. If practicing with synthetic finances later, label them clearly, reverse payments before sources, void rather than erase, and archive only zero-balance test metadata. This release created no synthetic finances to clean up.
