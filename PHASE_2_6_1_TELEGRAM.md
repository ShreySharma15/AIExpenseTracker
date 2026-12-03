# Phase 2.6.1 Telegram changes — released production

Released December3 under owner authorization. Existing commands remain supported. Verification combines local actual-RPC/native tests, byte-identical production definitions/deployed source and one real nonfinancial quota/duplicate-delivery probe; additional manual financial Telegram taps are DEFERRED — NOT PASSED. See PHASE_2_6_1_PRODUCTION_ACCEPTANCE.md.

## Explicit shared categories

Use a currently active saved category name or alias (case does not matter):

- `80 vim+scrubber split W103, flat`
- `80 vim+scrubber, flat split W103`
- `900 dinner split Rahul, Karan, food: birthday dinner`
- `900 dinner split Rahul, Karan | Food`
- `900 dinner, Flat split exact me 300, Rahul 400, Karan 200`
- `1000 dinner split percent me 50%, Rahul 30%, Karan 20% | Food`
- `600 dinner split weights me 1, Rahul 2 | Food`

W103 must be your saved group; select the offered group explicitly. Its actual current members determine shares. No membership or amounts are hardcoded. Personal entry `10 food: biscuit` uses Food and retains biscuit as the note.

A trailing category that also matches a saved contact/group needs clarification: nothing is saved. Put the category before split, or use `| Category` after the complete participant list. For example, `900 dinner split Rahul, Food | Flat` keeps Food as a participant and uses Flat as category. A saved name resembling a category (Rene/Foods) remains usable; unknown category-like names ask clarification. Renaming/archiving a category after review invalidates Save; start a fresh review.

Explicit categories override learned or keyword categories. Shared entries still require final Save; Cancel writes nothing. Neither these entries nor their clarifications use Gemini or change old records. Existing paise rounding, replay protection, payer prefix, notes and legacy syntax remain.

## Repayment allocation buttons

For `Yash paid me 300` with several outstanding debts, choose the obligation buttons. Each page shows full original description, source type, date, group and outstanding amount. Exact matches are suggestions, never automatic allocations. Choose Full, Allocate remaining, or Enter partial amount and reply `/value 100`. Select several obligations until remaining-to-allocate is zero, then Review repayment and Save.

Select a previously allocated obligation to change/remove it. Edit allocations on final review permanently closes the previous Save button before opening the editor. Cancel saves nothing. A final review shows allocation amounts, before/after debts, contact balances, cash movement and zero personal spending. Saved repayment Undo uses the existing guarded reversal.

Advanced `/value 1=100;2=50` still uses the global numbers shown on the obligation pages. Internal database IDs are hidden. Maximum20 outstanding obligations in Telegram; use the dashboard beyond that limit. Long original descriptions are shown on selection pages; final review uses marked abbreviated labels with unchanged exact money. Drafts expire after30minutes. Changed balances/source metadata/group labels invalidate stale reviews; resend and review current values. No AI is used.

Migration019 enriches the existing read RPC and uses small durable action pointers for interaction state, keeping existing size limits and bot-only authorization. Old returned state and RPC signatures remain compatible; no financial tables/rows or recovery inventory are changed.

## Settlement shortcuts

Send `settle Yash` using a saved name or alias. If Yash owes you416 and you owe nothing, the menu offers Receive full416, Receive custom amount and Cancel. If you owe money instead, it offers the corresponding Pay choices. Both directions stay separate; only when both exist is Explicitly net opposite debts offered.

Full shows every affected obligation and its exact proposed allocation, then requires final Save. No FIFO guess or automatic netting occurs. A lost-response retry recovers the same complete proposal before showing Save. Custom opens an amount prompt: enter `100` or `/value 100`, choose its obligations and review. Plain numbers are accepted only in explicitly selected custom/partial amount prompts. Overpayment and zero-balance contacts cannot create hidden credit.

Natural repayment inputs include `Shubhang paid me 300`, `I paid Prisha 259`, `I paid 259 to Prisha`, and `yesterday I paid 100 to Room 103: cash`. Explicit amount-to-person syntax preserves numeric-ending contact names and aliases. A note may contain literal financial words; it is not another transaction.

Use Cancel on the current review; `/cancel` closes an active input interaction. Saved repayment Undo uses the existing guarded reversal and restores the affected debts. Full shortcuts are limited to20 outstanding obligations and the existing maximum single-payment amount; use a custom payment or dashboard for larger totals. No Gemini request is made.

Use explicit amount/preposition wording when a recipient name could also describe a purchase: `I paid 100 to NAME`, `I lent 100 to NAME`, or `borrowed 100 from NAME`. Conflicting interpretations ask for clarification and save nothing. A numeric-leading payer/name ambiguity also asks for clarification; use Me paid or a saved non-numeric payer alias. Financial words inside valid split participant names remain participant names.
