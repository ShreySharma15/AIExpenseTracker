# Phase 2.6.1 Telegram changes (local development only)

These changes are not deployed. Existing production commands remain unchanged until a separately approved release.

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
