import { isCalendarDate, localDate, monthRange } from "./dates.ts";

export type ReportPeriod = "today" | "yesterday" | "week" | "month";
export type ReportWindow = { start: string; end: string; previousStart: string; previousEnd: string; label: string };

export function shiftCalendarDay(date: string, days: number) {
  if (!isCalendarDate(date) || !Number.isInteger(days)) throw new Error("Invalid calendar day.");
  const value = new Date(date + "T00:00:00Z");
  value.setUTCDate(value.getUTCDate() + days);
  const result = value.toISOString().slice(0, 10);
  if (!isCalendarDate(result)) throw new Error("Reporting date is out of range.");
  return result;
}

export function reportWindow(period: ReportPeriod, instant = new Date()): ReportWindow {
  const today = localDate(instant);
  if (period === "month") {
    const [start, end] = monthRange(today.slice(0, 7));
    const previousStart = shiftCalendarDay(start, -1).slice(0, 7) + "-01";
    return { start, end, previousStart, previousEnd: start, label: "This calendar month" };
  }
  if (period === "week") {
    const weekday = new Date(today + "T00:00:00Z").getUTCDay();
    const start = shiftCalendarDay(today, -((weekday + 6) % 7));
    return { start, end: shiftCalendarDay(start, 7), previousStart: shiftCalendarDay(start, -7), previousEnd: start, label: "This week (Monday–Sunday)" };
  }
  const start = period === "yesterday" ? shiftCalendarDay(today, -1) : today;
  return { start, end: shiftCalendarDay(start, 1), previousStart: shiftCalendarDay(start, -1), previousEnd: start, label: period === "yesterday" ? "Yesterday" : "Today" };
}

export function formatISTInstant(value: string) {
  const date = new Date(value);
  if (!Number.isFinite(date.valueOf())) throw new Error("Invalid reset time.");
  return new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true }).format(date) + " IST";
}

export function quotaText(quota: { used: number; remaining: number; reset_at: string }) {
  return `Gemini: ${quota.used}/10 used · ${quota.remaining} remaining\nResets ${formatISTInstant(quota.reset_at)}\nWait at least 15 seconds between accepted requests. Manual entry uses no AI quota.`;
}
