# Phase 2.6.1 implementation plan

Baseline: verified latest main9da198c119861ab0fdb2277afde4c3a50a40d6d2, branch codex/phase-2-6-1. Development only; no push/merge/deploy/production migrations or financial writes. Existing owner/paise/IST/personal-vs-cash/explicit allocation/audit/replay/RLS/Gemini Free-only10/day15seconds/LA reset preserved. UX005 notifications and Phase3 excluded.

## Execution and gates

1. Measure isolated actual route/RPC/auth/hydration/pending behavior and public hosted metadata; instrument only disposable fixture first. Compare local and injected slow-network timings; hosted private/device measurements unavailable are pending, never inferred. Then improve pending navigation/month/tab state and freshness, reduce proven redundant work, preserve server-confirmed mutations. Commit only after relevant regression/mobile/desktop checks.
2. Deterministic category resolution around split expressions, exact category aliases/renames/ambiguity/personal colon/batches/notes/legacy; no Gemini. Gate parser/actual routing/DB/browser regression, then commit.
3. Shared metadata editing with audited atomic revisions independent of obligations; safe financially significant replacement only where dependency model permits, authoritative review/concurrency and explicit restrictions. Any additive schema must pass isolated native restored-copy testing and independent review; never production. Commit after mandatory tests.
4. Compact shared visibility, same-record links/details/outstanding/status/category/personal-share/report reconciliation; preserve filters/no duplicate ledger rows. Commit verified stage.
5. Durable opaque Telegram obligation-selection/partial/multi allocation buttons with descriptive source/date/group, remaining allocation and final financial review; preserve /value and authorization/replay/stale safeguards. Commit verified stage.
6. Direction-aware full/custom settlement shortcuts, explicit displayed allocation proposals, zero-balance and net/cancel/Undo behavior, reuse5; commit verified stage.
7. Contacts-first default/order, preserve explicit Groups/Activity links/filter/archive; mobile/desktop and performance checks; commit.

Each stage records root cause, measured evidence, smallest solution, files/tests/bugs/next steps in progress/matrix before moving on. Final full regression/native PostgreSQL/build/lint/types/dependency/source-history-client audits, all four split/edit/allocation/auth/financial reconciliation/mobile/desktop/themes/accessibility/performance, available independent review/remediation; working isolated preview/screenshots and PHASE_2_6_1_RELEASE.md. Stop at local owner acceptance; no production release authority.

## Original authorized requirements (verbatim)

# STASH PHASE 2.6.1 — PERFORMANCE, SHARED EXPENSES AND SETTLEMENT UX

## 1. Project context

Phase 2.6 has been released successfully with accepted manual testing deferrals.

Last reported production commit: 9da198c.

Stash is now being actively used for real financial records.

The primary usage pattern is:

- Telegram for everyday expense entry.
- Android installed PWA for financial management, shared expenses, settlements, reports and analytics.
- Desktop as a secondary interface.

The existing premium blue-and-white design is approved. This phase is about functionality, responsiveness and ease of use, not another visual redesign.

## 2. Development rules

Create a new development branch named codex/phase-2-6-1 from the verified latest main.

Before implementation:

- Verify current repository and production state.
- Read existing implementation, release, acceptance and UX backlog documents.
- Inspect existing architecture and financial invariants.
- Establish a baseline using isolated synthetic fixtures.
- Create PHASE_2_6_1_PROGRESS.md.
- Create PHASE_2_6_1_REQUIREMENTS_MATRIX.md.
- Create PHASE_2_6_1_IMPLEMENTATION_PLAN.md.

Implement the seven stages below sequentially.

For every stage:

1. Investigate the existing implementation and root cause.
2. Document the proposed solution.
3. Implement the smallest robust solution.
4. Add appropriate automated regression tests.
5. Verify existing functionality remains intact.
6. Perform relevant mobile and desktop browser checks.
7. Update progress and requirements documentation.
8. Create a separate checkpoint commit.
9. Continue to the next stage only after the current stage passes its mandatory checks.

Do not implement all seven stages as one large unreviewable change.

Do not stop for routine implementation approvals. Stop only for genuine blockers, unresolved financial semantics, security concerns or essential owner decisions.

Do not push, merge, deploy, apply production migrations or modify production financial records without separate release authorization.

---

# STAGE 1 — APP PERFORMANCE AND RESPONSIVENESS

Backlog: UX-008

Priority: Critical.

## Reported real-world issues

On the installed Android PWA:

- Pressing the previous or next month arrow on the Home summary card takes approximately 2–3 seconds.
- There is insufficient immediate feedback, causing repeated taps.
- Switching between Groups and Contacts also takes approximately 2–3 seconds.
- Navigating from Home to Insights takes approximately 2–3 seconds, but the existing loading screen makes the delay more tolerable.
- Similar responsiveness problems may exist elsewhere.

## Investigation

Measure actual performance before changing the architecture.

Investigate:

- Next.js navigation and server rendering.
- Server action latency.
- Supabase query latency.
- Sequential requests and request waterfalls.
- Redundant authentication checks and data retrieval.
- Database query efficiency and indexes.
- Vercel execution and database region latency.
- Client bundle size and hydration.
- Existing caching and prefetching behavior.
- Service worker behavior.
- Unnecessary component rerenders.

Do not assume the root cause before measuring.

## Implementation requirements

Provide immediate visual acknowledgement for all meaningful interactions.

Optimize:

- Previous and next month navigation.
- Month selection.
- Home, Insights, People and Profile navigation.
- Contacts, Groups and Activity tabs.
- Search and filters.
- Transaction detail opening.
- Add, edit and settlement forms.
- Reports and analytics.

Use appropriate combinations of:

- Client-side navigation.
- Route and data prefetching.
- Safe owner-scoped caching.
- Parallel independent requests.
- Reduced redundant queries.
- Targeted component updates.
- Background revalidation.
- Appropriate skeleton loading states.
- Localized pending indicators.
- Immediate pressed and selected states.

Do not introduce unnecessary dependencies or rewrite the application architecture without evidence.

When switching months:

- Immediately acknowledge the requested month.
- Clearly indicate that new data is loading.
- Never display previous-month totals as if they belong to the newly selected month.
- Prefetch adjacent months where practical.
- Prevent outdated responses from overwriting newer selections.
- Handle rapid repeated taps predictably.

When switching People tabs:

- Update the selected tab immediately.
- Display cached content when valid.
- Otherwise show a localized skeleton or loading indicator.
- Avoid reloading the entire People page unnecessarily.

For financial mutations:

- Prevent duplicate submissions.
- Display clear saving and processing states.
- Never show a financial mutation as successful before server confirmation.
- Preserve idempotency and financial transaction boundaries.

## Financial data freshness

Telegram can modify the same ledger independently of the PWA.

Ensure appropriate revalidation:

- When returning to the application.
- On reconnect.
- After financial mutations.
- When revisiting relevant pages.
- On explicit refresh.

Do not use persistent caching that exposes private financial data across authentication sessions.

Do not introduce offline financial writes.

## Performance targets

Aim for:

- Visible interaction acknowledgement within 100 milliseconds.
- Cached navigation within approximately 300 milliseconds.
- Fresh data navigation within approximately one second under favorable network conditions.

These are optimization targets, not guaranteed production timings.

Measure and report actual before/after timings.

Distinguish local, throttled-network and hosted measurements.

Test slow connections, failed requests, rapid navigation, stale responses and authentication changes.

Preserve existing design and reduced-motion support.

Complete and commit Stage 1 before continuing.

---

# STAGE 2 — TELEGRAM SHARED EXPENSE CATEGORY RECOGNITION

Backlog: UX-001.

Priority: High.

## Reported issue

The user entered:

80 vim+scrubber split W103, flat

The shared expense was categorized as Other rather than Flat.

A category placed before the split expression was also incorrectly retained in the description.

## Required behavior

Support intuitive deterministic syntax such as:

80 vim+scrubber split W103, flat

Expected interpretation for a five-member equal split including Me:

- Total expense: ₹80.
- Description: vim+scrubber.
- Group: W103.
- Category: Flat.
- Payer: Me, when the existing default applies.
- Personal share: ₹16.
- Cash paid: ₹80.
- Total receivable from other participants: ₹64.

Do not hardcode these financial values or group membership.

Derive them from actual saved group configuration.

Support:

- Existing categories.
- Renamed categories.
- Custom categories.
- Case-insensitive category recognition.
- Category placement before or after split expressions where unambiguous.
- Existing supported legacy syntax.
- Optional notes.
- Existing payer and split-method syntax.

Examples to support or explicitly disambiguate:

80 vim+scrubber split W103, flat

80 vim+scrubber, flat split W103

900 dinner split Rahul, Karan, food

900 dinner split Rahul, Karan, food: birthday dinner

Do not silently interpret a participant name as a category when the input is ambiguous.

Preserve existing group and contact disambiguation.

Explicit category selection must take precedence over learned mappings and keyword inference.

Do not invoke Gemini.

Include the earlier deterministic exact-category issue involving:

10 food: biscuit

When Food is a valid category and the interpretation is unambiguous, it should not incorrectly fall into Other.

Do not automatically recategorize historical production records.

Add comprehensive parser regression tests covering personal expenses, shared expenses, notes, renamed categories, ambiguous names, batch inputs and legacy syntax.

Complete and commit Stage 2 before continuing.

---

# STAGE 3 — EDIT EXISTING SHARED EXPENSES

Backlog: UX-002 and UX-003.

Priority: High.

## Reported issue

A saved shared expense categorized as Other could not be easily changed to Flat.

The available editing functionality appeared limited to adding or editing notes.

## Required editing functionality

Provide an accessible Edit action from shared-expense details.

Support safe editing of:

- Description.
- Category.
- Date.
- Notes.
- Applicable coverage fields.

Category-only and note-only changes must not alter financial obligations, repayments, personal share or cash flow.

Ensure updated metadata is reflected consistently across:

- Home.
- Transactions.
- Group activity.
- Contact activity.
- Insights.
- Category reports.
- Exports.

## Financially significant edits

Investigate and implement safe editing of:

- Total amount.
- Payer.
- Participants.
- Group association.
- Split method.
- Individual allocations.

Preserve all existing financial invariants.

Support all existing split methods where safely applicable.

For expenses with linked repayments or settlements:

- Identify the dependencies.
- Prevent inconsistent financial edits.
- Never silently remove or rewrite completed repayments.
- Clearly explain restricted edits.
- Offer safe correction workflows where supported.

If a financially significant edit cannot be safely supported under the existing settlement model, explicitly document the restriction rather than implementing an unsafe workaround.

## Review and confirmation

Before saving financially significant changes, show:

- Original values.
- Proposed values.
- Personal share changes.
- Cash-flow changes.
- Affected participants.
- Outstanding balance changes.

Require explicit confirmation.

Preserve audit and revision history.

Use atomic database transactions and appropriate concurrency protection.

Provide clear validation errors.

Never hard-delete the original financial history.

Add tests for metadata-only changes, all supported financial edits, settled expenses, concurrent edits, stale drafts, authorization and rollback behavior.

Complete and commit Stage 3 before continuing.

---

# STAGE 4 — SHARED EXPENSE VISIBILITY AND MANAGEMENT

Backlog: UX-004.

Priority: High.

Shared expenses should be easy to find and edit without cluttering the personal transaction list.

## Home and transactions

Show shared expenses with:

- Original description.
- Category icon.
- Personal share as the primary spending amount.
- A compact shared-expense indicator.
- Group name where applicable.

Do not count the full group expense as personal spending.

Do not create duplicate transaction records to achieve visibility.

Provide appropriate filters for:

- All transactions.
- Personal expenses.
- Shared expenses.
- Loans and borrowings.
- Repayments and settlements.

Preserve existing filters and search functionality.

## Shared expense detail

Tapping a shared expense should open its complete detail view.

Show:

- Total expense.
- Personal share.
- Payer.
- Participants and allocations.
- Group.
- Category.
- Date and notes.
- Cash paid or received where applicable.
- Linked outstanding obligations.
- Settlement status.
- Edit action.
- Revision history when requested.

## Group and contact views

Allow the same underlying shared expense to be opened from:

- Group activity.
- Contact activity.
- Transaction search.
- Relevant reports.

Ensure all entry points reference the same underlying financial record.

Make the shared expense accessible even when it is outside the currently selected Home reporting period.

Avoid excessive badges, duplicate cards and visual clutter.

Test reconciliation across all entry points and reports.

Complete and commit Stage 4 before continuing.

---

# STAGE 5 — SIMPLIFIED TELEGRAM REPAYMENT ALLOCATION

Backlog: UX-006.

Priority: High.

## Reported issue

When the user enters:

Yash paid me 300

And Yash has multiple outstanding receivables, the bot currently displays numbered technical references and requires commands such as:

/value 1=300

This is financially explicit but unnecessarily technical.

## Required experience

Display outstanding obligations with:

- Original transaction description.
- Date.
- Outstanding amount.
- Source type, such as loan or shared expense.
- Group name where relevant.

Keep internal reference IDs hidden from ordinary users.

Provide interactive Telegram buttons to select obligations.

Support:

- Full repayment of a selected obligation.
- Partial repayment.
- Allocation across multiple obligations.
- Editing allocations before confirmation.
- Cancellation.
- Remaining amount to allocate.

For example:

Yash paid me ₹300.

Choose what this repayment settles:

Loan — 30 Nov — ₹300 outstanding

Shared expense — 1 Dec — ₹16 outstanding

The user should be able to select the ₹300 obligation without manually entering its numbered reference.

## Financial safeguards

Never silently allocate based on FIFO.

Never automatically net opposite debts.

When multiple obligations exist, require explicit allocation selection or explicit approval of a fully displayed allocation proposal.

If the payment amount exactly matches one obligation, offer it as a convenient selection, but do not silently assume it is the intended debt.

Show a final repayment review including:

- Amount received or paid.
- Selected obligations.
- Allocation amounts.
- Remaining outstanding balances.
- Cash-flow impact.
- Personal spending impact.

Preserve existing /value syntax as a supported fallback.

Use durable opaque callback identifiers, existing authorization and stale-draft protection.

Test partial, full, multiple-debt, expired, replayed and concurrent allocation scenarios.

Do not use Gemini.

Complete and commit Stage 5 before continuing.

---

# STAGE 6 — SIMPLIFIED TELEGRAM SETTLEMENTS

Backlog: UX-007.

Priority: High.

## Reported issue

The user entered:

Settle shubhang

The bot displayed:

- Receive repayment.
- Pay repayment.
- Explicitly net opposite debts.

Even though Shubhang owed the user ₹416 and the user owed Shubhang ₹0.

The bot then required manual /value amount entry.

## Required experience

Only offer financially relevant settlement directions.

When a contact owes the user ₹416 and the user owes nothing, offer:

- Receive full ₹416.
- Receive custom amount.
- Cancel.

When the user owes the contact, provide equivalent payment options.

When both directions have outstanding balances, provide:

- Receive repayment.
- Pay repayment.
- Explicitly net opposite debts.

Do not automatically net balances.

Full outstanding shortcuts must display the proposed allocation across all affected obligations before confirmation.

Reuse Stage 5 allocation functionality.

Support direct natural-language commands where already applicable:

Shubhang paid me 300

I paid Prisha 259

Preserve existing supported command syntax and aliases.

## Confirmation

Before saving, show:

- Contact.
- Settlement direction.
- Amount.
- Selected obligations.
- Previous outstanding balance.
- Remaining outstanding balance.
- Cash received or paid.
- Personal spending impact.

For explicit netting:

- Show both directions.
- Show selected obligations.
- Verify zero cash movement.
- Verify zero personal spending impact.

Require explicit confirmation.

Provide appropriate success, cancellation and Undo behavior consistent with existing safeguards.

Do not introduce duplicate financial writes.

Add regression tests for all relevant directions, full and partial repayment, multiple obligations, zero-balance contacts, explicit netting, callbacks and stale balances.

Complete and commit Stage 6 before continuing.

---

# STAGE 7 — CONTACTS-FIRST PEOPLE PAGE

Backlog: UX-009.

Priority: Medium.

Change the People page tab order from:

Groups | Contacts | Activity

To:

Contacts | Groups | Activity

Make Contacts the default selected tab when opening the People page without an explicit tab selection.

Preserve direct links to Groups and Activity.

Preserve existing tab navigation, search, filters, archive controls and financial summaries.

Ensure tab switching benefits from the performance improvements in Stage 1.

Do not redesign the entire People page.

Verify mobile and desktop layouts.

Complete and commit Stage 7.

---

# 3. Global financial and security safeguards

Throughout implementation:

- Preserve all existing production financial records.
- Use integer paise.
- Preserve Asia/Kolkata ledger date semantics.
- Preserve personal share versus cash-flow distinctions.
- Loans, repayments and netting must not become personal spending.
- Preserve explicit allocation and settlement rules.
- Preserve audit history.
- Preserve Supabase Auth, RLS and grants.
- Preserve single-owner access.
- Preserve replay and duplicate protection.
- Preserve recovery tooling.
- Use isolated synthetic test data.
- Never reset production data.

Any database changes must be additive, justified, independently reviewed and tested against an isolated restored database.

Do not apply migrations to production during this development phase.

# 4. Gemini and infrastructure

Preserve the existing Gemini Free-only configuration:

- Existing pinned model.
- 10 accepted requests per day.
- Minimum 15-second spacing.
- Existing quota reset semantics.
- No paid fallback.
- No automatic AI invocation.

All functionality in this phase should be deterministic.

Do not enable billing or introduce paid infrastructure.

# 5. Explicitly deferred functionality

UX-005 — PWA push notifications and notification preferences.

Do not implement notifications during this phase.

Do not start Phase 3.

Do not introduce receipt scanning, voice entry, bank integrations, automated reminders or unrelated features.

# 6. Final verification

After completing all seven stages:

- Run complete automated regression tests.
- Run native PostgreSQL integrity and concurrency checks.
- Run lint, typecheck and production build.
- Run dependency, secret and client-bundle audits.
- Verify authentication and authorization.
- Verify financial reconciliation.
- Verify Telegram parser and callback behavior.
- Verify all four split methods.
- Verify shared expense editing.
- Verify settlement and netting behavior.
- Verify Android-sized mobile layouts.
- Verify desktop layouts.
- Verify Light, Dark and System themes.
- Verify accessibility and reduced-motion behavior.
- Perform performance comparisons.
- Obtain independent review where available.
- Resolve mandatory findings.

Do not claim physical-device or hosted tests passed unless actually performed.

Avoid repetitive manual production testing at this stage.

# 7. Final deliverables

Provide:

- A working local preview with isolated synthetic data.
- Before/after screenshots for changed workflows.
- Performance measurements.
- A summary of each stage.
- Individual checkpoint commits.
- Updated requirements matrix.
- Updated UX backlog.
- Known limitations.
- Pending migration details.
- Independent review results.
- Release readiness and rollback plan.

Create PHASE_2_6_1_RELEASE.md.

Report the exact final branch, commit and working-tree state.

Stop at the local preview and owner acceptance gate.

Do not push, merge or deploy until I separately approve production release.

Begin with Stage 1 now. Complete the stages sequentially, verifying and committing each before moving to the next.