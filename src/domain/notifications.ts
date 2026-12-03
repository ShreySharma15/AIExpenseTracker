import { z } from "zod";
import { shiftCalendarDay } from "./reporting.ts";

const time = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/u);
const channel = z.enum(["inherit", "pwa", "telegram", "both", "off"]);
export const notificationPreferences = z
  .object({
    enabled: z.boolean().default(false),
    pwa: z.boolean().default(true),
    telegram: z.boolean().default(false),
    daily: z.boolean().default(true),
    daily_time: time.default("22:00"),
    daily_channel: channel.default("inherit"),
    weekly: z.boolean().default(true),
    weekly_day: z.number().int().min(0).max(6).default(0),
    weekly_time: time.default("22:00"),
    weekly_channel: channel.default("inherit"),
    abnormal: z.boolean().default(true),
    abnormal_channel: channel.default("inherit"),
    multiplier_tenths: z.number().int().min(10).max(100).default(25),
    minimum_paise: z
      .string()
      .regex(/^\d{1,12}$/u)
      .default("30000"),
    baseline_days: z.number().int().min(14).max(90).default(30),
    minimum_days: z.number().int().min(7).max(90).default(14),
    cold_start: z.boolean().default(false),
    cold_start_paise: z
      .string()
      .regex(/^\d{1,12}$/u)
      .default("100000"),
    personality: z
      .enum(["normal", "funny", "savage", "mixed"])
      .default("mixed"),
    images: z.boolean().default(true),
    image_percent: z.number().int().min(0).max(25).default(20),
    quiet: z.boolean().default(true),
    quiet_start: time.default("22:00"),
    quiet_end: time.default("08:00"),
    financial_details: z.boolean().default(false),
  })
  .strict()
  .refine(
    (p) => p.minimum_days <= p.baseline_days,
    "Minimum days must fit the baseline window",
  );
export type NotificationPreferences = z.infer<typeof notificationPreferences>;
export type NotificationType = "daily" | "weekly" | "abnormal" | "test";
export type NotificationChannel = "pwa" | "telegram";
export type SpendingDay = { day: string; paise: string; entries: number };
export type SpendingContext = {
  today: string;
  first: string | null;
  days: SpendingDay[];
  categories: { name: string; paise: string }[];
  digest: string;
};

export function istClock(now: Date) {
  const s = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (key: string) => s.find((p) => p.type === key)!.value;
  const day = `${get("year")}-${get("month")}-${get("day")}`;
  return {
    day,
    time: `${get("hour")}:${get("minute")}`,
    weekday: new Date(day + "T00:00:00Z").getUTCDay(),
  };
}
export function inQuiet(p: NotificationPreferences, time: string) {
  if (!p.quiet || p.quiet_start === p.quiet_end) return false;
  return p.quiet_start < p.quiet_end
    ? time >= p.quiet_start && time < p.quiet_end
    : time >= p.quiet_start || time < p.quiet_end;
}
export function channelsFor(
  p: NotificationPreferences,
  type: NotificationType,
): NotificationChannel[] {
  if (!p.enabled) return [];
  const choice = type === "test" ? "inherit" : p[`${type}_channel`];
  return (["pwa", "telegram"] as const).filter(
    (c) => p[c] && (choice === "inherit" || choice === "both" || choice === c),
  );
}
export function spendingFacts(c: SpendingContext, p: NotificationPreferences) {
  const today = c.days.find((d) => d.day === c.today) ?? {
    day: c.today,
    paise: "0",
    entries: 0,
  };
  const weekStart = shiftCalendarDay(
    c.today,
    -((new Date(c.today + "T00:00:00Z").getUTCDay() + 6) % 7),
  );
  const sum = (from: string, to: string) =>
    c.days
      .filter((d) => d.day >= from && d.day < to)
      .reduce((a, d) => a + BigInt(d.paise), 0n);
  const count = (from: string, to: string) =>
    c.days
      .filter((d) => d.day >= from && d.day < to)
      .reduce((a, d) => a + d.entries, 0);
  const comparable = sum(weekStart, c.today),
    prior = sum(shiftCalendarDay(weekStart, -7), shiftCalendarDay(c.today, -7));
  const baselineStart = [
    shiftCalendarDay(c.today, -p.baseline_days),
    c.first ?? c.today,
  ]
    .sort()
    .at(-1)!;
  const baselineDays = Math.max(
    0,
    Math.round((Date.parse(c.today) - Date.parse(baselineStart)) / 86400000),
  );
  const baseline = sum(baselineStart, c.today),
    current = BigInt(today.paise);
  const enough = baselineDays >= p.minimum_days;
  const abnormal =
    current >= BigInt(p.minimum_paise) &&
    (enough
      ? current > 0n &&
        current * BigInt(baselineDays) * 10n >=
          baseline * BigInt(p.multiplier_tenths)
      : p.cold_start && current >= BigInt(p.cold_start_paise));
  return {
    today,
    weekStart,
    week: sum(weekStart, shiftCalendarDay(c.today, 1)),
    weekEntries: count(weekStart, shiftCalendarDay(c.today, 1)),
    comparable,
    prior,
    change:
      prior > 0n && weekStart < c.today
        ? (((comparable - prior) * 100n) / prior).toString()
        : null,
    baselineDays,
    baseline,
    baselineStart,
    enough,
    abnormal,
    largest: c.categories[0]?.name ?? null,
  };
}
export type NotificationPlan = {
  key: string;
  types: NotificationType[];
  expires: string;
  due: string;
};
export function notificationPlans(
  p: NotificationPreferences,
  c: SpendingContext,
  now: Date,
  enabledAt: string,
) {
  if (!p.enabled) return [];
  const clock = istClock(now),
    plans: NotificationPlan[] = [];
  if (c.today !== clock.day) return plans;
  const scheduled = (["daily", "weekly"] as const).filter(
    (t) => p[t] && (t !== "weekly" || clock.weekday === p.weekly_day),
  );
  for (const slot of new Set(scheduled.map((t) => p[`${t}_time`]))) {
    const due = new Date(`${clock.day}T${slot}:00+05:30`),
      age = now.getTime() - due.getTime();
    if (age < 0 || age >= 20 * 60000 || due.getTime() < Date.parse(enabledAt))
      continue;
    plans.push({
      key: `scheduled:${clock.day}:${slot}`,
      types: scheduled.filter((t) => p[`${t}_time`] === slot),
      due: due.toISOString(),
      expires: new Date(
        Math.min(
          due.getTime() + 20 * 60000,
          Date.parse(shiftCalendarDay(clock.day, 1) + "T00:00:00+05:30"),
        ),
      ).toISOString(),
    });
  }
  if (p.abnormal && spendingFacts(c, p).abnormal && !inQuiet(p, clock.time))
    plans.push({
      key: `abnormal:${clock.day}`,
      types: ["abnormal"],
      due: now.toISOString(),
      expires: new Date(
        Math.min(
          now.getTime() + 20 * 60000,
          Date.parse(shiftCalendarDay(clock.day, 1) + "T00:00:00+05:30"),
        ),
      ).toISOString(),
    });
  return plans;
}
export function payloadLink(types: NotificationType[], day: string) {
  return types.includes("weekly")
    ? "/insights?period=week&day=" + day
    : types.includes("abnormal")
      ? "/insights?period=day&day=" + day
      : "/add?tab=expense";
}
export function genericNotification(types: NotificationType[], day: string) {
  return {
    title: "Stash",
    body: types.includes("test")
      ? "Your Stash test notification is ready."
      : types.includes("weekly")
        ? "Your weekly check-in is ready. Open Stash when convenient."
        : types.includes("abnormal")
          ? "A spending check-in is ready in Stash."
          : "Time for your daily Stash check-in. Logged everything?",
    url: payloadLink(types, day),
  };
}
