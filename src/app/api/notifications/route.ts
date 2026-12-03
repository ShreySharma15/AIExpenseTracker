import { z } from "zod";
import { randomUUID, createECDH, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { sessionClient, botClient } from "@/lib/supabase/server";
import { processNotifications } from "@/server/notifications/worker";
import { notificationContent } from "@/domain/notification-content";
import type { SpendingContext, NotificationType } from "@/domain/notifications";
import { notificationPreferences } from "@/domain/notifications";
import { notificationConfig } from "@/server/notifications/config";
import { validateSubscription } from "@/server/notifications/transport";

export const runtime = "nodejs";
const response = (body: object, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
async function session() {
  const db = await sessionClient(),
    r = await db.auth.getUser();
  return !r.error && r.data.user?.id === process.env.APP_OWNER_USER_ID
    ? { db, owner: r.data.user.id }
    : null;
}
async function read() {
  const config = notificationConfig();
  if (!config.enabled)
    return response(
      { error: "Notifications are not enabled in this environment." },
      503,
    );
  const s = await session();
  if (!s) return response({ error: "Sign in as owner." }, 401);
  const r = await s.db.rpc("notification_control", {
    p_owner: s.owner,
    p_action: "get",
    p_value: {
      device:
        z.uuid().safeParse((await cookies()).get("stash-push-device")?.value)
          .data ?? null,
    },
  });
  if (r.error)
    return response(
      { error: "Notification settings unavailable. Check migration 020." },
      503,
    );
  let previews: object[] = [];
  if (config.mock) {
    const context = await botClient().rpc("notification_worker", {
      p_owner: s.owner,
      p_action: "context",
    });
    if (!context.error) {
      const p = notificationPreferences.parse(r.data.preferences);
      previews = (["daily", "weekly", "abnormal"] as NotificationType[]).map(
        (type) => ({
          type,
          ...notificationContent(
            { ...p, financial_details: true },
            context.data as SpendingContext,
            [type],
            "preview:" + type,
          ),
        }),
      );
    }
  }
  return response({
    ...r.data,
    publicKey: config.publicKey,
    pushReady: config.pushReady || config.mock,
    mock: config.mock,
    previews,
  });
}
export async function GET() {
  return read();
}
export async function POST(request: Request) {
  const config = notificationConfig();
  if (!config.enabled)
    return response(
      { error: "Notifications are not enabled in this environment." },
      503,
    );
  let origin: string;
  try {
    origin = new URL(process.env.NEXT_PUBLIC_APP_URL!).origin;
  } catch {
    return response({ error: "Application origin unavailable." }, 503);
  }
  if (
    request.headers.get("origin") !== origin ||
    request.headers.get("content-type")?.split(";")[0] !== "application/json"
  )
    return response({ error: "Same-origin JSON request required." }, 403);
  const s = await session();
  if (!s) return response({ error: "Sign in as owner." }, 401);
  try {
    let size = 0,
      raw = "";
    const decoder = new TextDecoder();
    const reader = request.body?.getReader();
    if (!reader) throw Error("invalid_request");
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > 8192) throw Error("invalid_request");
        raw += decoder.decode(value, { stream: true });
      }
    } finally {
      reader.releaseLock();
    }
    raw += decoder.decode();
    const body = JSON.parse(raw),
      jar = await cookies();
    let value: object = {},
      action = body.action;
    if (action === "preferences")
      value = notificationPreferences.parse(body.value);
    else if (
      action === "register" ||
      (action === "simulate-device" && config.mock)
    ) {
      let subscription = body.subscription;
      if (action === "simulate-device") {
        const pair = createECDH("prime256v1");
        pair.generateKeys();
        subscription = {
          endpoint:
            "https://fcm.googleapis.com/fcm/send/SIMULATED-" + randomUUID(),
          keys: {
            p256dh: pair.getPublicKey().toString("base64url"),
            auth: randomBytes(16).toString("base64url"),
          },
        };
      }
      if (!config.pushReady && !config.mock)
        return response({ error: "Web Push is not configured." }, 503);
      const sub = validateSubscription(subscription),
        existing = jar.get("stash-push-device")?.value;
      const device = z.uuid().safeParse(existing).data ?? randomUUID();
      const label =
        typeof body.label === "string"
          ? body.label.trim().slice(0, 60)
          : "This browser";
      if (!label) throw Error("invalid_request");
      value = { ...sub, device, label, key_version: config.keyVersion };
      action = "register";
      jar.set("stash-push-device", device, {
        httpOnly: true,
        secure: origin.startsWith("https:"),
        sameSite: "strict",
        path: "/",
        maxAge: 31536000,
      });
    } else if (action === "revoke")
      value = body.id
        ? { id: body.id }
        : { device: jar.get("stash-push-device")?.value ?? null };
    else if (action === "simulate-event" && config.mock) {
      const types: NotificationType[] =
        body.type === "combined" ? ["daily", "weekly"] : [body.type];
      if (types.some((t) => !["daily", "weekly", "abnormal"].includes(t)))
        throw Error("invalid_request");
      const db = botClient(),
        state = await db.rpc("notification_worker", {
          p_owner: s.owner,
          p_action: "state",
        });
      if (state.error || !state.data.preferences?.enabled)
        throw Error("enable_first");
      const prefs = notificationPreferences.parse(state.data.preferences),
        destinations = [
          ...(prefs.telegram ? ["telegram"] : []),
          ...(prefs.pwa
            ? state.data.devices.map((d: { id: string }) => d.id)
            : []),
        ];
      const result = await db.rpc("notification_worker", {
        p_owner: s.owner,
        p_action: "enqueue",
        p_value: {
          key: "simulated:" + body.type,
          types,
          revision: state.data.revision,
          due: new Date().toISOString(),
          expires: new Date(Date.now() + 1200000).toISOString(),
          destinations,
          destination_types: Object.fromEntries(
            destinations.map((id: string) => [id, types]),
          ),
        },
      });
      if (result.error) throw Error("simulation_failed");
      await processNotifications();
      return response({ ok: true, simulated: true });
    } else if (action !== "test") throw Error("invalid_request");
    const r = await s.db.rpc("notification_control", {
      p_owner: s.owner,
      p_action: action,
      p_value: value,
    });
    if (r.error)
      return response(
        {
          error:
            r.error.code === "P0001"
              ? "Test limit reached. Wait at least one minute; maximum 3/hour and 5/24 hours."
              : "Could not save. Check your settings or remove a device and retry.",
        },
        r.error.code === "P0001" ? 429 : 400,
      );
    if (config.mock && action === "test") await processNotifications();
    return response({ ok: true });
  } catch {
    return response({ error: "Invalid notification request." }, 400);
  }
}
