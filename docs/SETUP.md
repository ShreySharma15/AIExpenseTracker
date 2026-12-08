# Setup and operation

Current released baseline: **2.6.2 with the December 8 notification hotfix**, with migrations 001–021 applied to the existing production project. The canonical Production URL and notification readiness UI are verified; owner consent remains off and actual Android registration/receipt are deferred to the owner device check. The hotfix required no database migration. **Do not reapply installed migrations or infer their state solely from CLI history.** See [CHANGELOG](../CHANGELOG.md), [Security](SECURITY.md), [Recovery](RECOVERY.md).

## Isolated preview — no hosted account needed

Use Node 22+ and npm, then:

```sh
npm ci
node --conditions=react-server --disable-warning=ExperimentalWarning --experimental-strip-types scripts/local-smoke.mjs --serve --visual-fixtures --phase262-fixtures
```

Wait for Visual preview ready. Open `http://127.0.0.1:3101/session`; it creates a synthetic authenticated browser session and redirects to the app on `http://127.0.0.1:3100/`. No email/password. Never enter real credentials or expose these loopback ports. Hosted environment values are blanked in the child process, Gemini is paused, data is disposable and providers are mocked. The fixture does not modify .env.local. Ctrl+C stops it; restarting recreates fictional records. --skip-build is allowed only when the harness verifies the exact source/schema/BUILD_ID of an isolated build.

The fixture includes realistic dashboard data, fictional contacts/groups, multi-year history, and Avery Quinn's explicit netting example (₹20+₹25 owed to you, ₹80+₹1,310 you owe). Notifications have a prominent simulation label. Do not confuse mock acceptance with actual Android push or Telegram delivery.

## Connected isolated installation

1. Copy `.env.example` to ignored `.env.local` once. Put secrets directly in your editor/password manager, never chat or a command argument. Keep public/server variable boundaries intact.
2. Create a free Supabase project and a manually provisioned email/password owner. Disable public signup. Set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, server-only SUPABASE_SECRET_KEY and APP_OWNER_USER_ID. Set the Auth Site URL/allowed redirects for the intended origin. The database password is a separate backup/migration dependency, not an app variable.
3. In a **new isolated database**, apply every reviewed SQL migration in lexical order. Existing production currently has 001–021; inspect actual function/table markers and grants before deciding which files are pending. No implicit `supabase db push` against a manually managed project with absent CLI history.
4. Set NEXT_PUBLIC_APP_URL, APP_TIMEZONE=Asia/Kolkata, APP_CURRENCY=INR. Enable EXPENSE_PHASE_2_ENABLED and EXPENSE_PHASE_2_5_ENABLED only after their migrations. Keep notification gate false until its separate checklist is satisfied.
5. For connected bot testing, use a separate development bot/private chat. Set TELEGRAM_BOT_TOKEN, TELEGRAM_ALLOWED_USER_ID, TELEGRAM_ALLOWED_CHAT_ID and TELEGRAM_WEBHOOK_SECRET privately. Never repoint the production webhook for development. Polling and an active webhook cannot share the same bot. Discovery helpers refuse an active webhook; do not reset it as a workaround.
6. Preserve AI_PROVIDER=gemini, AI_FREE_TIER_ONLY=true, GEMINI_TEXT_MODEL=gemini-3.5-flash-lite. Keep an existing unbilled project; never add billing or switch models. Use GEMINI_DAILY_REQUEST_LIMIT=0 during ordinary development; 10 only in an authorized verified environment. The 15-second spacing and Los Angeles quota dates remain unchanged. Manual entry works without AI. The free flag does not verify Google-side billing or guarantee confidential processing.
7. Run `npm run dev`. `npm run verify:setup` is a connected check, not an offline test: it reads local credentials and can generate missing webhook/Cron secrets. Review its flags and authorization before running; no live Gemini test is needed for deterministic changes.

## Recovery scheduler and read-only checks

For a separately authorized hosted setup, enable pg_cron and pg_net. Privately provision Vault `expense_tracker_recovery_url` with the complete HTTPS `/api/internal/recovery` URL and `expense_tracker_cron_secret` matching server-only CRON_SECRET. Review [scheduler SQL](../supabase/ops/schedule-telegram-recovery.sql) before executing it. It runs every minute without the laptop. Never put Vault values in committed SQL or logs.

Safe read-only status queries:

```sql
select jobname,schedule,active from cron.job
where jobname='expense-tracker-telegram-recovery';

select exists(select 1 from vault.decrypted_secrets
 where name='expense_tracker_recovery_url'
 and decrypted_secret='https://YOUR_APPROVED_HOST/api/internal/recovery')
 as destination_matches;

select created,status_code,timed_out from net._http_response
where created>now()-interval '10 minutes'
 and content ~ '^\{"processed":[0-9]+,"failed":[0-9]+\}$'
order by created desc limit 5;
```

Substitute only the approved public host privately. Never select decrypted_secret, request headers or raw response payloads. An active Cron/successful SQL run only proves queuing; verify fresh HTTP200, no timeout, and terminal application jobs. Inspect Vercel Logs by component/event for actionable webhook/recovery/Gemini failures. Validate absence of sensitive payloads rather than publishing logs.

## Future releases and deferred device acceptance

- Finish local automated/native/browser/independent audit and owner visual review. Fix mandatory financial/security findings. Physical Android, real push permission/renewal/revocation, actual Telegram notification delivery and OS lockscreen behaviour remain separate acceptance.
- Revalidate actual hosted free-tier plan/headroom and the unchanged unbilled Gemini binding. No paid services or new scheduler. Notification feature uses the existing minute recovery invocation.
- Capture a fresh current-catalog encrypted native backup; verify exact isolated restore, migration preservation/rollback rehearsal, and separately retained off-device archive/key. Recheck live drift/pending workers under the approved maintenance window. Historical pre-upgrade capture profiles must not be forced against upgraded databases.
- Only with explicit release authorization: apply **only actually pending reviewed migrations, once** (020–021 are already applied), validate RLS/grants/reconciliation/original record/quota/replay preservation; deploy the exact reviewed commit through the existing integration. Do not force-push or merge main without that authorization.
- New environment names: STASH_NOTIFICATIONS_ENABLED (false by default), server-only VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_KEY_VERSION, VAPID_SUBJECT (approved public app URL). Public VAPID key may be returned to the authenticated registration UI; private key never uses NEXT_PUBLIC. Generate/restrict keys locally only when authorized; real provider delivery is disabled until opt-in and device checks.
- Enable server gate deliberately, then owner master/channel consent. Telegram bot access alone does not enable notifications. Register actual devices only through explicit permission. STASH_NOTIFICATIONS_MOCK is reserved for exact loopback fixture origins; never configure it in hosting.
- Verify production Auth/private access, unchanged financial/Telegram/Gemini/recovery flows, real notification scheduling/coalescing/privacy/duplicate/expiry/revocation and supported provider/device behaviour. Record deferred tests as deferred. Reopen safely after approved synthetic cleanup; preserve originals and quota/replay identities.

## Verification and rollback

### Notification registration: “Same-origin JSON request required.”

Notification writes require an authenticated owner, an exact canonical Origin matching the request authority, and `Content-Type: application/json`. Installed Android PWAs use the same relative JSON endpoint as the browser. Browser permission alone neither registers a device nor saves notification consent; the service worker does not intercept these POSTs.

Check `NEXT_PUBLIC_APP_URL` in the affected hosting environment: it must be the deployed site's exact canonical HTTPS origin, never the local example or a preview alias. Correct it only under release authorization and redeploy, since Next.js public variables are built into the application. Keep the Origin check, owner authentication and Strict device cookie; do not add wildcard/Referer/forwarded-host fallbacks or turn on channels to work around the error.

After the approved fix: open **Smart notifications**, select the desired channels and master switch, explicitly save, then choose **Enable / renew on this device**. Registration preserves unsaved choices but does not save or enable them. Save any pending changes; **Send explicit test** becomes available when saved master consent and an eligible active PWA device or separately opted-in Telegram channel exist. One explicit Android test confirms physical delivery; simulated provider acceptance is not that evidence.

Local hotfix regression (start the isolated preview above first): `node scripts/notification-hotfix-browser.mjs`. It exercises actual built owner-authenticated JSON requests and service-worker compatibility with synthetic browser permission/subscriptions and mocked delivery. Artifacts remain ignored. Never point it at production.

```sh
npm test
npm run lint
npm run typecheck
npm run build
npm audit
node scripts/audit-release.mjs
```

Use bounded Node test concurrency on smaller machines if needed, without reducing coverage. Isolated builds/fixtures never prove production performance. Native independent-connection and browser scripts are described in [Maintenance](MAINTENANCE.md). Keep all raw artifacts private.

Prefer roll-forward or compatible rollback retaining current schema 15 financial/export/bot handling. Leave additive tables/RLS/history intact; disable notifications to stop optional outbound work. No destructive down migration, quota/replay reset or restore-over-production. [Recovery details](RECOVERY.md).
