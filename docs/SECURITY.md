# Security and privacy

## Ownership and access

Stash supports one configured owner, not a general multi-tenant product. Disable public signup, provision the owner privately, and verify server session checks, owner-scoped RLS/RPC grants and anonymous denial in the intended environment. Secret/service keys bypass RLS and stay server-only. A publishable Supabase key/URL is public by design; it grants no permission to remove ownership checks.

Only public origin, Supabase URL/publishable key and genuinely public material belong in NEXT_PUBLIC variables. Never place database passwords, owner service credentials, bot tokens, webhook/Cron secrets, Gemini keys, VAPID private keys or recovery keys there. No actual values belong in committed examples, logs, screenshots, chat or docs.

## Financial integrity

Integer paise, exact allocation, version/dependency checks, durable request identities and transactional confirmation are mandatory. Repeated delivery and repeated confirmation must not post an additional financial event. Corrections preserve audit history. Void dependent settlements before sources; archival never forgives debt. Do not test against real records or use SQL deletion as routine cleanup.

Cookie-authenticated custom mutations require same-origin validation and bounded input; Next server actions retain framework origin protections. Telegram requires the secret header and authorized private sender/chat. Recovery requires the existing Cron secret. Logs contain allowlisted event/status/source/stage/attempt and actionable next steps, never raw payloads or secrets.

## Devices and notifications

The local notification candidate defaults to disabled and generic payloads without amounts/categories/descriptions/counts. Telegram notifications require separate consent. Browser permission must be requested from an explicit action; no development messages to real devices/chat. Raw endpoints, subscription auth/p256dh and VAPID private material stay out of client props, history and financial exports. Strict provider allowlists, socket-bound public DNS validation, no redirects/proxy, hard deadlines and response caps protect outbound delivery. Owner sign-out/revocation/404410 handling fences future queued work; already accepted messages cannot be recalled. OS lockscreen behaviour is outside app control.

## AI and free-tier boundaries

Pinned gemini-3.5-flash-lite, AI_FREE_TIER_ONLY=true, exactly10 accepted requests/day maximum, minimum15seconds and existing Los Angeles quota days. Accepted failed/cancelled requests count; no automatic provider/model/key rotation or paid fallback. Keep the Google project unbilled; an application flag cannot independently prove the provider billing account state. Free-provider terms may permit product-improvement/human review of submitted text. Redaction is not a confidentiality guarantee; use deterministic entry for sensitive material.

## Operational hygiene

Use isolated synthetic databases, mocked external services and fresh browser profiles for tests. Keep local .env, browser sessions, financial exports, raw evidence and encrypted archives ignored/restricted. Keep backup keys separately, including off-device retention. Do not rotate credentials, rewrite Git history, change repository visibility or enable billing automatically. Removing tracked files does not remove historical copies. Report suspected exposure privately by path/type, without printing values, and obtain authorization for remediation. There is no published security contact email in this project.
