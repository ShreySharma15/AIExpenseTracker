import { z } from "zod";
import { isCalendarDate, localDate, monthRange } from "./dates.ts";
import { shiftCalendarDay } from "./reporting.ts";

export const paiseString = z.string().regex(/^-?\d+$/u);
export const entrySchema = z.object({
  id: z.uuid(),
  kind: z.enum([
    "personal",
    "shared",
    "lend",
    "borrow",
    "receive",
    "repay",
    "net",
  ]),
  version: z.number().int(),
  occurred_on: z.string(),
  recorded_at: z.string(),
  description: z.string(),
  category: z.string().nullable(),
  category_id: z.uuid().nullable(),
  amount_paise: paiseString,
  personal_paise: paiseString,
  cash_paise: paiseString,
  group_allocated_paise: paiseString.nullish(),
  allocation_scope: z.enum(["group", "unassigned"]).nullish(),
  note: z.string().nullable(),
  coverage: z.string().nullable(),
  voided: z.boolean(),
  replaces_id: z.uuid().nullable(),
  current_category: z.string().nullish(),
  builtin_key: z.string().nullish(),
  style_icon: z.string().nullish(),
  style_color: z.string().nullish(),
  group_id: z.uuid().nullish(),
  group_name: z.string().nullish(),
  payer_id: z.uuid().nullish(),
  people_names: z.array(z.string()).optional(),
});
export type Entry = z.infer<typeof entrySchema>;
export const categoryTotal = z.object({
  category_id: z.uuid().nullable(),
  name: z.string(),
  personal_paise: paiseString,
  builtin_key: z.string().nullish(),
  style_icon: z.string().nullish(),
  style_color: z.string().nullish(),
});
export type CategoryTotal = z.infer<typeof categoryTotal>;
const baseReadSchema = z.object({
  start: z.string(),
  end: z.string(),
  days: z.number().int(),
  total: z.number().int(),
  personal_paise: paiseString,
  paid_paise: paiseString,
  received_paise: paiseString,
  average_paise: paiseString,
  entries: z.array(entrySchema),
  categories: z.array(categoryTotal),
  daily: z.array(
    z.object({
      day: z.string(),
      personal_paise: paiseString,
      paid_paise: paiseString,
      received_paise: paiseString,
      entries: z.number(),
    }),
  ),
  monthly: z.array(
    z.object({ month: z.string(), personal_paise: paiseString }),
  ),
  largest: z.array(
    z.object({
      id: z.uuid(),
      description: z.string(),
      occurred_on: z.string(),
      personal_paise: paiseString,
    }),
  ),
});
export const readSchema = baseReadSchema.extend({
  ledger_tag: z.string().optional(),
  category_trends: z
    .array(
      z.object({
        month: z.string(),
        category_id: z.uuid().nullable(),
        name: z.string(),
        personal_paise: paiseString,
      }),
    )
    .default([]),
});
export type ReadModel = z.infer<typeof readSchema>;
export type Query = Record<string, string | string[] | undefined>;
const text = (query: Query, key: string) =>
  typeof query[key] === "string" ? query[key] : undefined;
export function stashRange(
  query: Query,
  today = localDate(),
  earliest?: string | null,
) {
  const period = text(query, "period") ?? "month";
  let month = text(query, "month") ?? today.slice(0, 7);
  try {
    monthRange(month);
  } catch {
    month = today.slice(0, 7);
  }
  let [start, end] = monthRange(month);
  if (period === "alltime") {
    if (earliest === undefined)
      throw Error("All-time bounds must be loaded from the ledger.");
    if (earliest !== null && (!isCalendarDate(earliest) || earliest > today))
      throw Error("Invalid all-time ledger bounds.");
    start = earliest ?? today;
    end = shiftCalendarDay(today, 1);
    month = today.slice(0, 7);
  }
  if (period === "day") {
    const day = text(query, "day");
    start = day && isCalendarDate(day) ? day : today;
    end = shiftCalendarDay(start, 1);
  }
  if (period === "week") {
    const day = text(query, "day");
    const base = day && isCalendarDate(day) ? day : today;
    start = shiftCalendarDay(
      base,
      -((new Date(base + "T00:00:00Z").getUTCDay() + 6) % 7),
    );
    end = shiftCalendarDay(start, 7);
  }
  if (period === "year") {
    start = month.slice(0, 4) + "-01-01";
    end = shiftCalendarDay(month.slice(0, 4) + "-12-31", 1);
  }
  if (period === "custom") {
    const from = text(query, "from"),
      to = text(query, "to");
    if (
      !from ||
      !to ||
      !isCalendarDate(from) ||
      !isCalendarDate(to) ||
      from > to
    )
      throw Error("Choose a valid inclusive date range.");
    start = from;
    end = shiftCalendarDay(to, 1);
  }
  const days = Math.round(
    (Date.parse(end + "T00:00:00Z") - Date.parse(start + "T00:00:00Z")) /
      86400000,
  );
  if (days < 1 || days > (period === "alltime" ? 3652059 : 36600))
    throw Error("Choose a range of at most 100 years.");
  if (period === "day" || period === "week" || period === "custom")
    month = start.slice(0, 7);
  const previousStart =
    period === "alltime"
      ? start
      : period === "month"
        ? shiftCalendarDay(start, -1).slice(0, 7) + "-01"
        : period === "year"
          ? (Number(start.slice(0, 4)) - 1).toString().padStart(4, "0") +
            "-01-01"
          : shiftCalendarDay(start, -days);
  return {
    start,
    end,
    previousStart,
    previousEnd: start,
    month,
    period,
    today,
    label:
      period === "alltime"
        ? "All time · " + start + " – " + today
        : period === "month"
          ? new Intl.DateTimeFormat("en-IN", {
              month: "long",
              year: "numeric",
              timeZone: "UTC",
            }).format(new Date(start + "T00:00:00Z"))
          : start + " – " + shiftCalendarDay(end, -1),
  };
}
export function stashFilters(query: Query) {
  const schema = z.object({
    q: z.string().max(200).default(""),
    category: z.uuid().optional(),
    person: z.uuid().optional(),
    group: z.uuid().optional(),
    status: z.enum(["active", "all", "voided"]).default("active"),
    type: z
      .enum([
        "all",
        "expenses",
        "splits",
        "loans",
        "settlements",
        "personal",
        "shared",
        "lend",
        "borrow",
        "receive",
        "repay",
        "net",
      ])
      .default("all"),
  });
  return {
    ...schema.parse(
      Object.fromEntries(
        ["q", "category", "person", "group", "status", "type"].flatMap((k) =>
          text(query, k) ? [[k, text(query, k)]] : [],
        ),
      ),
    ),
    ...(text(query, "unassigned") === "true" ? { unassigned: true } : {}),
  };
}
export const transactionNames = {
  personal: "Expense",
  shared: "Shared expense",
  lend: "Lent",
  borrow: "Borrowed",
  receive: "Repayment received",
  repay: "Repayment paid",
  net: "Netting",
};
export function changeMonth(month: string, direction: number) {
  const [start] = monthRange(month);
  const date = new Date(start + "T00:00:00Z");
  date.setUTCMonth(date.getUTCMonth() + direction);
  return date.toISOString().slice(0, 7);
}
/** Calendar months touched; a partial first/current month counts as one.
 * This is explicitly labelled in UI, not an invented full-month equivalent. */
export function monthlyAverage(total: string, start: string, end: string) {
  const last = shiftCalendarDay(end, -1),
    months =
      (Number(last.slice(0, 4)) - Number(start.slice(0, 4))) * 12 +
      Number(last.slice(5, 7)) -
      Number(start.slice(5, 7)) +
      1;
  return {
    months,
    paise: (
      (BigInt(total) * 2n + BigInt(months)) /
      (BigInt(months) * 2n)
    ).toString(),
  };
}
/** Geometry may use finite display ratios; all source/reconciliation arithmetic remains bigint paise. */
export function ratio(
  part: string | bigint,
  total: string | bigint,
  scale: number | bigint = 10000,
) {
  const n = BigInt(part),
    d = BigInt(total);
  return d > 0n ? Number((n * BigInt(scale)) / d) / Number(scale) : 0;
}
export function dayLabel(day: string, today = localDate()) {
  return day === today
    ? "Today"
    : day === shiftCalendarDay(today, -1)
      ? "Yesterday"
      : new Intl.DateTimeFormat("en-IN", {
          day: "numeric",
          month: "short",
          year: day.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric",
          timeZone: "UTC",
        }).format(new Date(day + "T00:00:00Z"));
}
