# Changelog

User-facing changes only. Detailed plans, audits and acceptance evidence are retained privately. Deferred checks are not reported as passed.

## 2.6.2 notification hotfix — 2026-12-08

- Preserve unsaved notification choices when registering/removing a device or refreshing history. Registration never enables the master switch or Telegram automatically.
- Enable explicit tests only after settings are saved and an opted-in delivery destination exists; explain missing prerequisites.
- Keep strict canonical-origin/JSON mutation protection and also verify the request authority. Normalize valid JSON media-type casing/parameters without accepting missing or foreign origins.
- Corrected Production's canonical HTTPS `NEXT_PUBLIC_APP_URL` and deployed the hotfix with strict same-origin checks intact. Local browser coverage verifies saving, registration, renewal, consent and test readiness using synthetic permission/subscriptions and mocked providers. Production authentication, notification readiness UI, recovery and financial preservation passed; actual Android registration and receipt remain owner device checks. No database migration, automatic opt-in or test notification was performed.

## 2.6.2 — 2026-12-04

Released to production with notification delivery awaiting explicit owner opt-in:

- Consent-gated PWA/Web Push and optional Telegram notification foundation, daily/weekly/abnormal spending checks, privacy/settings/history/devices and deterministic message personalities.
- All-time Insights, destination loading shells, checkbox repayment/explicit netting drafts, consistent metadata alignment and financial semantic colours.
- Professional project documentation, curated fictional screenshots and permanent Git hygiene rules.

Automated, native PostgreSQL, browser and independent checks passed. Production migrations, owner access, financial preservation, recovery and notification configuration were verified. Android receipt remains pending one explicit test after the owner enables notifications. Further physical-device lifecycle/OS checks and previously recorded financial/Telegram acceptance deferrals remain deferred, not passed. No production financial test records, automatic real notification, billing change or Gemini generation request were created during release.

## 2.6.1 — 2026-12-03

- Contacts-first People navigation, reduced read waterfalls and immediate pending feedback with freshness checks.
- Shared-expense detail/status visibility and audited same-record description/category/date/note/coverage corrections.
- Improved Telegram category resolution, repayment allocation and explicit settlement workflows.
- Migrations 018–019; recovery schema 15 and compatibility safeguards.

Operational production release completed. Additional financial Telegram/settlement taps and physical-device coverage were owner-deferred, not passed. Previous deferred netting, genuine current-release Telegram/AI cancellation taps, physical Android/IME, actual assistive technology and naturally elapsed hosted sessions remain accurately scoped; prior release evidence does not close them automatically.

## 2.6 — 2026-12-02

- Stash branding, responsive mobile/desktop dashboard, PWA assets and Light/Dark/System themes.
- Reviewed web financial entry, Insights/charts, People/groups, category controls and privacy masking.
- Additive migrations 014–017; canonical financial and authentication safeguards retained.

Manual production netting/Telegram and optional device/assistive-technology checks were explicitly deferred. Local automation is not equivalent to those checks.

## 2.5 — 2026-11-30

- Deterministic conversational entry, notes, custom categories/learning, durable Telegram interactions and management controls.
- Reports, exports, encrypted recovery tooling and additional auditing/replay safeguards.
- Additive migrations 010–013; preceding personal/shared/debt functionality retained.

Production acceptance completed within its recorded scope; backup platform exclusions remain documented in Recovery. Historical one-time clean start is not a reusable reset feature.
