# Notifications: architecture and operations

Phase 2.6.2 infrastructure is deployed. Owner master consent and Telegram delivery remain off until explicitly enabled. Actual Android receipt awaits a device test. Development continues to use fictional records and mocked transports; development delivery to real devices/chat requires separate authorization.

## Free-tier design and capacity

The worker reuses the existing Supabase Cron → pg_net → protected recovery request, about 43,200 invocations per 30 days. It does not add a second invocation stream. Vercel Hobby Cron is daily and imprecise, so it cannot supply minute-level notification scheduling. Supabase recommends at most eight concurrent jobs and jobs under ten minutes. pg_net queues are unlogged, with a default six-hour response retention; the application therefore keeps its own durable outbox.

Primary references: [Supabase Cron](https://supabase.com/docs/guides/cron), [pg_net](https://supabase.com/docs/guides/database/extensions/pg_net), [Vercel Cron](https://vercel.com/docs/schedules/cron-jobs/usage-and-pricing), [Vercel Functions](https://vercel.com/docs/functions/usage-and-pricing), [Supabase pricing](https://supabase.com/pricing).

The planning envelope is one owner, up to five active push devices and an optional Telegram destination, three attempts per delivery, bounded explicit tests and 90-day history retention. Around 67 scheduled events per month, allowing separate weekly times and a daily abnormal alert, produce about 402 ordinary destination deliveries before retries and tests. Images are chosen about 20% of the time; small original assets keep image traffic to a few MiB per month. See [asset inventory](NOTIFICATION_ASSETS.md).

Published planning allowances include one million Vercel invocations, four active CPU hours and 360 GB-hours of memory; Supabase Free includes a 500 MiB database and 5 GB egress. These limits and actual remaining project capacity must be rechecked before release. Reusing invocations still adds CPU and database work. No billing, Gemini requests, paid Telegram broadcasts or additional paid service is part of notifications.

Delivery images are not the main database cost. A conservative envelope of five devices with endpoints up to 2 KiB plus 90 daily aggregates returns roughly 20–25 KiB per idle reconciliation tick: about 0.8–1.1 GiB per month at 43,200 ticks, before ordinary app traffic and active delivery RPCs. Shorter endpoints and sparse history reduce that amount. Measure actual payloads, CPU, latency and remaining quotas before enabling the worker; a free-tier fit is conditional, not guaranteed. Retention cleanup runs with the enabled worker; a fully paused deployment is not an autonomous deletion service.

## Consent, delivery and privacy

Server and owner master gates default to off. Production may enable the server infrastructure gate while owner master consent remains off; that alone sends nothing. Telegram has separate opt-in. Browser permission is requested only by an explicit user action. Logged logical events, per-destination identities, token-fenced leases and bounded attempts prevent duplicate work. Database locks are released before network I/O. “Accepted” means the provider accepted a request, not that the owner saw it. Ambiguous acceptance remains uncertain and is not blindly retried.

Before sending, the worker rechecks consent, privacy, channel, quiet hours, subscription generation, expiry and current financial conditions. Short lifetimes prevent stale backlogs and pre-enable reminders. Notification errors are isolated from existing recovery and Telegram processing, with a shared request deadline. Financial writes never wait for delivery; scheduled canonical reconciliation repairs missed dirty signals.

Generic payloads omit amounts, categories, descriptions and counts by default. Detailed financial content is a separate opt-in. Only approved same-origin links are allowed. Push credentials are excluded from browser properties, history, logs and financial exports. The PWA does not cache private API responses or support offline financial writes.

Only approved HTTPS provider hosts and paths are accepted: no user information, fragments, IP destinations, redirects or ambient proxies. All resolved DNS addresses must be public, and validation is pinned to the actual socket lookup. Requests have an absolute deadline and a bounded response. The maintained [web-push library](https://github.com/web-push-libs/web-push) supplies standard encryption and VAPID signing. See [SSRF guidance](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html).

## Calendar and financial rules

Ledger dates use Asia/Kolkata and calculations use integer paise. Spending includes personal purchases and only the owner's shared allocation. Loans, repayments, settlements, netting, voided/future entries and other people's shares are excluded from spending. Cash movements remain separate. A shared record with zero owner share still counts as logged activity.

The default daily reminder is 22:00 IST, including days with existing entries. The default weekly summary is Sunday at 22:00 IST, covering Monday through the current day. When daily and weekly reminders share a time and destination, they become one notification. Date-only records cannot reconstruct the previous Sunday's purchases before 22:00. Comparisons therefore label matched completed weekdays separately: for example, Monday–Saturday versus the previous Monday–Saturday. A zero prior baseline or no completed weekdays produces no percentage.

Abnormal-spending alerts compare today with the previous 30 completed observed calendar days, including zero days after the first eligible activity. They require at least 14 days of history, exclude today from the baseline, and require both 2.5 times the average and a 30,000-paise minimum. Cold-start thresholds and sensitivity are explicit preferences. One logical alert per day is revalidated after edits, voids or backdating. Quiet hours default to 22:00–08:00 and suppress abnormal alerts without a morning backlog; explicitly scheduled reminders are allowed at their chosen time.

## Backpressure and recovery

Provider 429 delays are parsed from Retry-After seconds/HTTP dates or Telegram retry_after and persisted as the next attempt. A delay beyond event expiry expires the delivery. There are at most three attempts. Telegram notifications share a durable one-in-flight owner gate and at least two seconds of post-send cooldown; pending or recent ordinary Telegram recovery has priority. Already-started sends cannot be recalled.

Encrypted native public-schema backups include notification tables and sensitive subscription credentials. The VAPID private key, managed Auth, Vault, Storage and platform configuration remain separate recovery dependencies. Financial JSON/CSV snapshots exclude notification secrets and retain existing compatibility.

Restore with the outbound gate off. Expire pending delivery work, treat possibly sent attempts as uncertain, and deliberately rearm consent or re-enrol devices instead of replaying a backlog. Key rotation requires a new subscription generation. Compatible rollback retains additive tables, RLS and history while disabling outbound work; do not drop tables or restore over production. Logout revokes the current browser device; accepted notifications cannot be recalled. See [Recovery](RECOVERY.md).

## Supported providers and local preview

The initial allowlist supports Chromium FCM and Firefox Mozilla Autopush endpoints. Windows WNS and Apple-specific endpoints fail closed and are not claimed supported. Browser API availability alone does not establish provider support. Actual Android background delivery, notification images/actions, permission lifecycle and lock-screen privacy require separately authorized physical-device acceptance.

The local simulation deliberately enables demonstration master/Telegram consent and disables quiet hours. Product defaults remain off with quiet hours enabled. A requested mock environment that is not a trusted loopback fixture fails closed. Clearing a device cookie can rebind only the same owner's endpoint identity while retaining delivery history. Editable labels never identify the current browser.
