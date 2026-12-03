import "server-only";
import { lookup } from "node:dns/promises";
import { BlockList, isIP, type LookupFunction } from "node:net";
import { request } from "node:https";
import { ECDH } from "node:crypto";
import * as webPush from "web-push";

export type Outcome = {
  state: "accepted" | "uncertain" | "failed" | "retry";
  error?: string;
  retrySeconds?: number;
};
export function retryDelay(value: unknown, now = Date.now()) {
  const seconds =
    typeof value === "number"
      ? value
      : typeof value === "string" && /^\d{1,9}$/u.test(value.trim())
        ? Number(value)
        : typeof value === "string"
          ? (Date.parse(value) - now) / 1000
          : NaN;
  return Number.isFinite(seconds)
    ? Math.max(1, Math.min(86400, Math.ceil(seconds)))
    : 60;
}
export function telegramRetry(body: string, header?: string): Outcome {
  let value: unknown;
  try {
    value = (JSON.parse(body) as { parameters?: { retry_after?: unknown } })
      .parameters?.retry_after;
  } catch {
    /* Definitive429 remains a safe retry even when its body is malformed. */
  }
  return {
    state: "retry",
    error: "provider_rate_limit",
    retrySeconds: retryDelay(value ?? header),
  };
}
const blocked = new BlockList();
for (const [address, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.88.99.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
] as const)
  blocked.addSubnet(address, prefix, "ipv4");
for (const [address, prefix] of [
  ["2001::", 23],
  ["2001:db8::", 32],
  ["2002::", 16],
  ["3fff::", 20],
] as const)
  blocked.addSubnet(address, prefix, "ipv6");
export function publicAddress(address: string) {
  const family = isIP(address);
  return family === 4
    ? !blocked.check(address, "ipv4")
    : family === 6 &&
        /^[23][0-9a-f]{3}:/iu.test(address) &&
        !blocked.check(address, "ipv6");
}
export function pinnedLookup(
  addresses: { address: string; family: number }[],
): LookupFunction {
  if (!addresses.length || addresses.some((a) => !publicAddress(a.address)))
    throw Error("destination_dns_rejected");
  return (_host, options, callback) =>
    options.all
      ? callback(null, addresses)
      : callback(null, addresses[0].address, addresses[0].family);
}
export function pushEndpoint(endpoint: string) {
  const url = new URL(endpoint);
  if (
    endpoint.length > 2048 ||
    url.protocol !== "https:" ||
    (url.port && url.port !== "443") ||
    url.username ||
    url.password ||
    url.hash ||
    url.search ||
    isIP(url.hostname)
  )
    throw Error("unsupported_push_endpoint");
  if (
    !(
      url.hostname === "fcm.googleapis.com" &&
      /^\/fcm\/send\/[A-Za-z0-9_:.=-]+$/u.test(url.pathname)
    ) &&
    !(
      url.hostname === "updates.push.services.mozilla.com" &&
      /^\/wpush\/v[12]\/[A-Za-z0-9_:.=-]+$/u.test(url.pathname)
    )
  )
    throw Error("unsupported_push_endpoint");
  return url;
}
export function validateSubscription(value: unknown) {
  if (!value || typeof value !== "object") throw Error("invalid_subscription");
  const v = value as {
    endpoint?: unknown;
    keys?: { p256dh?: unknown; auth?: unknown };
  };
  if (
    typeof v.endpoint !== "string" ||
    typeof v.keys?.p256dh !== "string" ||
    typeof v.keys.auth !== "string"
  )
    throw Error("invalid_subscription");
  pushEndpoint(v.endpoint);
  for (const s of [v.keys.p256dh, v.keys.auth])
    if (!/^[A-Za-z0-9_-]+={0,2}$/u.test(s)) throw Error("invalid_subscription");
  const pub = Buffer.from(v.keys.p256dh, "base64url"),
    auth = Buffer.from(v.keys.auth, "base64url");
  if (pub.length !== 65 || pub[0] !== 4 || auth.length !== 16)
    throw Error("invalid_subscription");
  ECDH.convertKey(pub, "prime256v1");
  return { endpoint: v.endpoint, p256dh: v.keys.p256dh, auth: v.keys.auth };
}

/** No ambient proxy or redirect support. DNS validation is pinned into socket lookup.
 * Absolute timer includes DNS, TLS, request and the complete bounded response. */
class TransportFailure extends Error {
  readonly outcome: Outcome;
  constructor(outcome: Outcome) {
    super(outcome.error);
    this.outcome = outcome;
  }
}
export function transportOutcome(error: unknown): Outcome {
  return error instanceof TransportFailure
    ? error.outcome
    : { state: "uncertain", error: "transport_uncertain" };
}
export async function boundedHttps(
  url: URL,
  body: Buffer,
  headers: Record<string, string | number>,
  deadlineMs = 4500,
  io = {
    resolve: (host: string) => lookup(host, { all: true, verbatim: true }),
    send: request,
  },
) {
  let dispatched = false;
  const started = Date.now(),
    abort = new AbortController(),
    timer = setTimeout(() => abort.abort(), deadlineMs);
  try {
    const addresses = await Promise.race([
      io.resolve(url.hostname),
      new Promise<never>((_, reject) =>
        abort.signal.addEventListener(
          "abort",
          () => reject(Error("deadline")),
          { once: true },
        ),
      ),
    ]);
    if (!addresses.length || addresses.some((a) => !publicAddress(a.address)))
      throw new TransportFailure({
        state: "failed",
        error: "destination_dns_rejected",
      });
    if (abort.signal.aborted || Date.now() - started >= deadlineMs)
      throw Error("deadline");
    return await new Promise<{
      status: number;
      body: string;
      retryAfter?: string;
    }>((resolve, reject) => {
      const req = io.send(
        url,
        {
          method: "POST",
          headers,
          agent: false,
          signal: abort.signal,
          family: addresses[0].family,
          lookup: pinnedLookup(addresses),
        },
        (res) => {
          let size = 0;
          const chunks: Buffer[] = [];
          res.on("data", (chunk: Buffer) => {
            size += chunk.length;
            if (size > 4096) {
              req.destroy(Error("response_too_large"));
              return;
            }
            chunks.push(chunk);
          });
          res.on("end", () =>
            resolve({
              status: res.statusCode ?? 0,
              body: Buffer.concat(chunks).toString("utf8"),
              retryAfter:
                typeof res.headers["retry-after"] === "string"
                  ? res.headers["retry-after"]
                  : undefined,
            }),
          );
          res.on("error", reject);
        },
      );
      dispatched = true;
      req.on("error", reject);
      req.end(body);
    });
  } catch (error) {
    if (error instanceof TransportFailure) throw error;
    throw new TransportFailure({
      state: dispatched ? "uncertain" : "retry",
      error: dispatched ? "transport_uncertain" : "pre_dispatch_unavailable",
    });
  } finally {
    clearTimeout(timer);
  }
}
export function pushOutcome(
  status: number,
  retryAfter?: string,
  now = Date.now(),
): Outcome {
  if (status >= 200 && status < 300) return { state: "accepted" };
  if (status === 404 || status === 410)
    return { state: "failed", error: "subscription_gone" };
  if (status === 429)
    return {
      state: "retry",
      error: "provider_rate_limit",
      retrySeconds: retryDelay(retryAfter, now),
    };
  if (status >= 400 && status < 500)
    return { state: "failed", error: "provider_rejected" };
  return { state: "uncertain", error: "provider_uncertain" };
}
export async function deliverPush(
  subscription: { endpoint: string; p256dh: string; auth_key: string },
  payload: object,
  ttl: number,
  budgetMs = 4500,
): Promise<Outcome> {
  let prepared = false;
  try {
    const url = pushEndpoint(subscription.endpoint);
    validateSubscription({
      endpoint: subscription.endpoint,
      keys: { p256dh: subscription.p256dh, auth: subscription.auth_key },
    });
    const { body, headers } = webPush.generateRequestDetails(
      {
        endpoint: url.href,
        keys: { p256dh: subscription.p256dh, auth: subscription.auth_key },
      },
      JSON.stringify(payload),
      {
        TTL: Math.max(1, Math.min(1200, ttl)),
        urgency: "normal",
        contentEncoding: "aes128gcm",
        vapidDetails: {
          subject: process.env.VAPID_SUBJECT!,
          publicKey: process.env.VAPID_PUBLIC_KEY!,
          privateKey: process.env.VAPID_PRIVATE_KEY!,
        },
      },
    );
    prepared = true;
    const result = await boundedHttps(
      url,
      body!,
      headers,
      Math.max(1, Math.min(4500, budgetMs)),
    );
    return pushOutcome(result.status, result.retryAfter);
  } catch (error) {
    return prepared
      ? transportOutcome(error)
      : { state: "failed", error: "push_configuration" };
  }
}
export async function deliverTelegram(
  text: string,
  image?: string,
  budgetMs = 4500,
): Promise<Outcome> {
  const token = process.env.TELEGRAM_BOT_TOKEN,
    chat = process.env.TELEGRAM_ALLOWED_CHAT_ID;
  if (!token || !chat)
    return { state: "failed", error: "telegram_configuration" };
  const deadline = Date.now() + Math.min(4500, budgetMs);
  const send = async (photo: boolean) => {
    if (Date.now() >= deadline) throw Error("deadline");
    return boundedHttps(
      new URL(
        `https://api.telegram.org/bot${token}/${photo ? "sendPhoto" : "sendMessage"}`,
      ),
      Buffer.from(
        JSON.stringify({
          chat_id: chat,
          ...(photo
            ? { photo: image, caption: text }
            : { text, link_preview_options: { is_disabled: true } }),
        }),
      ),
      { "Content-Type": "application/json" },
      deadline - Date.now(),
    );
  };
  try {
    let res = await send(!!image);
    if (image && res.status === 400) res = await send(false); // Definitive rejection, not ambiguous timeout.
    if (res.status === 429) return telegramRetry(res.body, res.retryAfter);
    if (res.status >= 400 && res.status < 500)
      return { state: "failed", error: "telegram_rejected" };
    const parsed = JSON.parse(res.body) as { ok?: boolean };
    return res.status === 200 && parsed.ok === true
      ? { state: "accepted" }
      : { state: "uncertain", error: "telegram_response_uncertain" };
  } catch (error) {
    return transportOutcome(error);
  }
}
