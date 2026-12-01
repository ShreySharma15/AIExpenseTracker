import { isCalendarDate, monthRange } from "./dates.ts";
import { shiftCalendarDay } from "./reporting.ts";
import { changeMonth, type ReadModel } from "./stash.ts";
export function categoryChartColor(category: {
  category_id: string | null;
  name: string;
  style_color?: string | null;
}) {
  const palette = ["blue", "mint", "peach", "violet", "gold", "rose"],
    curated = palette.indexOf(category.style_color ?? "");
  let hash = 0;
  for (const c of category.category_id ?? category.name)
    hash = (hash * 31 + c.charCodeAt(0)) >>> 0;
  return `var(--chart-${curated >= 0 ? curated : hash % palette.length})`;
}
export function calendarCells(month: string) {
  const [start, end] = monthRange(month),
    monday = shiftCalendarDay(
      start,
      -((new Date(start + "T00:00:00Z").getUTCDay() + 6) % 7),
    );
  return Array.from({ length: 42 }, (_, i) => {
    const day = shiftCalendarDay(monday, i);
    return { day, inMonth: day >= start && day < end };
  });
}
export function cumulativePoints(data: ReadModel) {
  let total = 0n;
  if ((Date.parse(data.end) - Date.parse(data.start)) / 86400000 > 366) {
    const months = [];
    for (
      let month = data.start.slice(0, 7);
      month + "-01" < data.end;
      month = changeMonth(month, 1)
    ) {
      total += BigInt(
        data.monthly.find((m) => m.month === month)?.personal_paise ?? "0",
      );
      months.push({ label: month, paise: total.toString() });
    }
    return months;
  }
  const points = [];
  for (let day = data.start; day < data.end; day = shiftCalendarDay(day, 1)) {
    total += BigInt(
      data.daily.find((d) => d.day === day)?.personal_paise ?? "0",
    );
    points.push({ label: day, paise: total.toString() });
  }
  return points;
}
export function spendingBuckets(data: ReadModel) {
  const days = (Date.parse(data.end) - Date.parse(data.start)) / 86400000;
  const points: {
    day: string;
    personal_paise: string;
    from: string;
    end: string;
    unit: "day" | "month" | "year";
  }[] = [];
  if (days <= 366) {
    for (let day = data.start; day < data.end; day = shiftCalendarDay(day, 1))
      points.push({
        day,
        personal_paise:
          data.daily.find((d) => d.day === day)?.personal_paise ?? "0",
        from: day,
        end: shiftCalendarDay(day, 1),
        unit: "day",
      });
  } else {
    const years = days > 3660;
    for (
      let month = data.start.slice(0, 7);
      month + "-01" < data.end;
      month = changeMonth(month, 1)
    ) {
      const label = years ? month.slice(0, 4) : month,
        amount = BigInt(
          data.monthly.find((m) => m.month === month)?.personal_paise ?? "0",
        ),
        from = month + "-01" < data.start ? data.start : month + "-01",
        next = changeMonth(month, 1) + "-01",
        end = next > data.end ? data.end : next,
        last = points.at(-1);
      if (last?.day === label) {
        last.personal_paise = (BigInt(last.personal_paise) + amount).toString();
        last.end = end;
      } else
        points.push({
          day: label,
          personal_paise: amount.toString(),
          from,
          end,
          unit: years ? "year" : "month",
        });
    }
  }
  return points;
}
export function percentageChange(current: string, previous: string) {
  const a = BigInt(current),
    b = BigInt(previous);
  if (!b) return null;
  const basis = ((a - b) * 10000n) / b,
    absolute = basis < 0n ? -basis : basis;
  return (
    (basis < 0n ? "−" : "+") +
    absolute / 100n +
    "." +
    (absolute % 100n).toString().padStart(2, "0") +
    "%"
  );
}
export function comparablePeriods(
  start: string,
  end: string,
  previousStart: string,
  previousEnd: string,
  today: string,
) {
  if (![start, end, previousStart, previousEnd, today].every(isCalendarDate))
    throw Error("Invalid comparable dates");
  if (today < start || today >= end)
    return { start, end, previousStart, previousEnd, partial: false };
  const elapsed =
    Math.round((Date.parse(today) - Date.parse(start)) / 86400000) + 1;
  const earlierEnd = shiftCalendarDay(previousStart, elapsed);
  return {
    start,
    end: shiftCalendarDay(today, 1),
    previousStart,
    previousEnd: earlierEnd < previousEnd ? earlierEnd : previousEnd,
    partial: true,
  };
}
export function transactionFilterQuery(filter: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(filter)
      .filter(
        ([key, v]) =>
          v !== undefined &&
          v !== "" &&
          !(key === "type" && v === "all") &&
          v !== false,
      )
      .map(([key, value]) => [key, String(value)]),
  );
}
