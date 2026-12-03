import "server-only";
import { botClient } from "@/lib/supabase/server";
import {
  notificationPreferences,
  notificationPlans,
  channelsFor,
  inQuiet,
  istClock,
  spendingFacts,
  type NotificationType,
  type SpendingContext,
} from "@/domain/notifications";
import { notificationConfig } from "./config";
import { deliverPush, deliverTelegram, type Outcome } from "./transport";
import { reportEvent } from "@/server/monitoring";
import { notificationContent } from "@/domain/notification-content";

type Device = {
  id: string;
  generation: number;
  endpoint: string;
  p256dh: string;
  auth_key: string;
  key_version: string;
};
type State = {
  preferences: unknown;
  revision: number;
  enabled_at: string;
  devices: Device[];
  tests: { event_key: string; types: NotificationType[]; expires_at: string }[];
  recent_templates: string[];
};
type Delivery = {
  event_key: string;
  scheduled_at: string;
  period_day: string;
  id: string;
  lease_token: string;
  channel: "pwa" | "telegram";
  subscription_id: string | null;
  generation: number | null;
  types: NotificationType[];
  expires_at: string;
  attempts: number;
};
export async function processNotifications(deadline = Date.now() + 14000) {
  try {
    const config = notificationConfig(),
      owner = process.env.APP_OWNER_USER_ID;
    if (!config.enabled || !owner || deadline - Date.now() < 7000) return;
    const db = botClient();
    const rpc = async <T>(action: string, value: object = {}): Promise<T> => {
      const remaining = deadline - Date.now();
      if (remaining < 50) throw Error("notification_budget");
      const r = await db
        .rpc("notification_worker", {
          p_owner: owner,
          p_action: action,
          p_value: value,
        })
        .abortSignal(AbortSignal.timeout(Math.min(6000, remaining)));
      if (r.error) throw Error("notification_storage");
      return r.data as T;
    };
    try {
      let state = await rpc<State>("state"),
        p = notificationPreferences.parse(state.preferences ?? {});
      if (!p.enabled) return;
      const context = await rpc<SpendingContext>("context");
      const plans = [
        ...notificationPlans(p, context, new Date(), state.enabled_at),
        ...state.tests.map((t) => ({
          key: t.event_key,
          types: t.types,
          expires: t.expires_at,
          due: new Date().toISOString(),
        })),
      ];
      for (const plan of plans) {
        if (deadline - Date.now() < 1000) break;
        const destinationTypes: Record<string, NotificationType[]> = {};
        for (const type of plan.types)
          for (const channel of channelsFor(p, type)) {
            for (const dest of channel === "telegram"
              ? ["telegram"]
              : state.devices
                  .filter(
                    (s) =>
                      s.key_version === config.keyVersion &&
                      (config.pushReady || config.mock),
                  )
                  .map((s) => s.id))
              (destinationTypes[dest] ??= []).push(type);
          }
        await rpc("enqueue", {
          ...plan,
          revision: state.revision,
          destinations: Object.keys(destinationTypes),
          destination_types: destinationTypes,
        });
      }
      for (let i = 0; i < 2 && deadline - Date.now() > 7000; i++) {
        const d = await rpc<Delivery | null>("claim");
        if (!d) break;
        const finish = (
          outcome: Outcome | { state: "suppressed" | "expired"; error: string },
        ) => rpc("finish", { id: d.id, token: d.lease_token, ...outcome });
        state = await rpc<State>("state");
        p = notificationPreferences.parse(state.preferences ?? {});
        const scheduledClock = istClock(new Date(d.scheduled_at));
        const active = d.types.filter(
          (t) =>
            channelsFor(p, t).includes(d.channel) &&
            (t === "test" || p[t]) &&
            (!d.event_key.startsWith("scheduled:") ||
              (t !== "daily" && t !== "weekly") ||
              (p[`${t}_time`] === scheduledClock.time &&
                (t !== "weekly" || p.weekly_day === scheduledClock.weekday))),
        );
        const sub = state.devices.find(
          (s) =>
            s.id === d.subscription_id &&
            s.generation === d.generation &&
            s.key_version === config.keyVersion,
        );
        if (
          !active.length ||
          (d.channel === "pwa" && (!sub || (!config.pushReady && !config.mock)))
        ) {
          await finish({
            state: "suppressed",
            error: "consent_or_device_changed",
          });
          continue;
        }
        if (Date.parse(d.expires_at) <= Date.now()) {
          await finish({ state: "expired", error: "expired" });
          continue;
        }
        const fresh = await rpc<SpendingContext>("context");
        if (
          fresh.today !== d.period_day ||
          (active.includes("abnormal") &&
            (!spendingFacts(fresh, p).abnormal ||
              inQuiet(p, istClock(new Date()).time)))
        ) {
          await finish({ state: "suppressed", error: "condition_changed" });
          continue;
        }
        const content = notificationContent(
          p,
          fresh,
          active,
          d.id,
          state.recent_templates,
        );
        const payload = {
          title: content.title,
          body: content.body,
          url: content.url,
          image: content.image,
          tag: d.id,
        };
        if (deadline - Date.now() < 6000) break;
        const begun = await rpc<boolean>("begin", {
          id: d.id,
          token: d.lease_token,
          revision: state.revision,
          digest: fresh.digest,
          types: active,
          template: content.template,
          image: content.image?.split("/").at(-1),
        });
        if (!begun) continue;
        if (
          deadline - Date.now() < 1500 ||
          Date.parse(d.expires_at) <= Date.now()
        )
          break;
        const appOrigin = process.env.NEXT_PUBLIC_APP_URL;
        const image =
          content.image && appOrigin?.startsWith("https://")
            ? new URL(content.image, appOrigin).href
            : undefined;
        const result = config.mock
          ? { state: "accepted" as const }
          : d.channel === "pwa"
            ? await deliverPush(
                sub!,
                payload,
                Math.floor((Date.parse(d.expires_at) - Date.now()) / 1000),
                deadline - Date.now() - 1000,
              )
            : await deliverTelegram(
                payload.body + "\n" + new URL(payload.url, appOrigin!).href,
                image,
                deadline - Date.now() - 1000,
              );
        await finish(result);
        if (result.state !== "accepted")
          reportEvent("notification_delivery", {
            stage: "send",
            attempt: d.attempts + 1,
          });
      }
      if (deadline - Date.now() > 7000) await rpc("cleanup");
    } catch {
      reportEvent("notification_recovery", { stage: "process" });
    }
  } catch {
    reportEvent("notification_recovery", { stage: "process" });
  }
}
