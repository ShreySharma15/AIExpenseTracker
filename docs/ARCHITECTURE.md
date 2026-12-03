# Architecture

Stash is a single-owner Next.js App Router application and installable PWA. The released baseline is 2.6.2. Notification infrastructure is deployed; actual delivery requires explicit owner consent, with physical-device receipt still pending. See [changelog](../CHANGELOG.md) and [setup](SETUP.md).

## Request and data flow

Supabase Auth supplies the owner's session. Server renders/actions/APIs verify the user against the configured owner UUID. React request-local memoization may share an authentication/read result inside one render; private results are not persisted across users or sessions. Database RPCs check owner identity independently; public tables use RLS and scoped grants.

Telegram's secret-checked webhook validates the authorized private sender/chat before deterministic parsing or explicit AI. Durable update identities, inbox jobs, leases and bounded outbound recovery survive retries. The cloud Supabase minute Cron calls the protected recovery route through pg_net/Vault; success must be checked in the HTTP response as well as the Cron run. An external message accepted with a lost acknowledgement cannot honestly be described as exactly-once delivery.

## Canonical financial model

- Personal expenses have stable identities and append-only revisions; edits create a new version, voids preserve history.
- Shared bills/debt movements are immutable phase2 events with exact shares, obligations, settlement allocations and explicit void records. Audited metadata corrections are separately versioned.
- All monetary calculations use integer paise / bigint or PostgreSQL numeric integers. JSON exposes large amounts as decimal strings. Floating ratios are permitted only for chart geometry.
- Largest-remainder allocation makes equal/percentage/weight shares sum exactly to the bill, using displayed order to break ties. Splits include the owner and payer; multiple payers are not supported.
- Personal spending = personal purchases + owner's shared share. Other shares, loans, borrowings, repayments and netting are not personal spending. Cash paid/received remain separate. Netting allocates equal positive amounts in opposite directions for one contact, with zero cash and spending.
- A repayment explicitly selects obligations; no hidden FIFO, implicit credit or silent netting. Overpayment, wrong owner/person/direction, stale balances and reused identities are rejected. Reverse dependent settlements before voiding a source.
- Website Review creates an expiring durable draft, then Confirm rechecks versions, dependencies, balance guards and duplicate acknowledgement under database locks. Contacts created for a proposed transaction are not committed by cancellation.
- Source identities prevent replay duplicates. Similar text in a new message is a warning because repeat purchases can be legitimate. Ledger dates use Asia/Kolkata; audit timestamps preserve when corrections were recorded.

## Reads, navigation and exports

Owner-scoped RPCs return bounded pages plus aggregate totals/category/day/month series; pagination never recalculates totals from just the visible rows. All-time reads derive the earliest eligible nonfuture ledger date and current IST day, independent of the selected month. Default void/future exclusion and filters apply. Daily averages count elapsed calendar days including zeros; monthly averages explicitly count calendar months touched, including partial first/current months.

Navigation uses real framework loading boundaries, keyed Suspense for query destinations, and a pending destination shell without invented financial values. Financial forms keep dirty-navigation and authoritative confirmation guards. No persistent private API cache or offline financial writes. The service worker caches only public offline assets; installed devices still need a connection for records.

Financial CSV and schema-15 recovery JSON intentionally exclude operational delivery credentials. Schema13/14 imports permit only defined missing nullable metadata; arbitrary populated fields are rejected. Native public-schema archives cover a different and broader scope; see [Recovery](RECOVERY.md).

## Optional integrations

Gemini is invoked only by explicit `/ai`, for allowed personal expense text, using the pinned Free-tier model/cap/spacing. Deterministic financial processing, category learning, reports and notifications use no AI. Authentication cannot change the upstream unpaid-service data-use policy; sensitive input should use manual entry.

The smart-notification subsystem adds private subscriptions, consent preferences, logged events/deliveries/attempts, fenced leases, finite retries/expiry and scheduled canonical spending reconciliation. Master/server gates default off. No external sends in financial transactions; notification failures cannot roll back an expense. Existing Cron infrastructure is reused, not a paid scheduler. See [notification architecture](NOTIFICATIONS.md) for consent, privacy, DNS pinning, timing, costs and uncertain acceptance.

## Scope boundaries

No bank integration, payment initiation, multi-owner/group collaboration, receipt OCR, voice transcription or offline write queue. No public reset endpoint. Production migrations, webhook changes, deployment, destructive operations and real-device notification tests require explicit release authorization.
