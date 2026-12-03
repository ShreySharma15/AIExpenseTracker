"use client";
import Link from "@/components/stash/pending-link";
import { useRef, useState, useTransition, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { changeMonth, ratio, type ReadModel } from "@/domain/stash";
import {
  calendarCells,
  cumulativePoints,
  categoryChartColor,
} from "@/domain/insights";
import { formatPaise } from "@/domain/money";
import { shiftCalendarDay } from "@/domain/reporting";
import { Money, usePreferences } from "./preferences";
import { ChartPrivacy } from "./chart-privacy";
const url = (params: Record<string, string>) =>
  "/transactions?" + new URLSearchParams(params);

export function CumulativeChart({
  data,
  filters = {},
}: {
  data: ReadModel;
  filters?: Record<string, string>;
}) {
  const { hidden } = usePreferences(),
    [selected, select] = useState<number | null>(null),
    points = cumulativePoints(data),
    maximum = BigInt(data.personal_paise);
  if (hidden) return <ChartPrivacy />;
  if (!maximum) return <p className="empty">No spending in this period.</p>;
  const coords = points.map((p, i) => ({
    x: points.length === 1 ? 310 : 30 + (i / (points.length - 1)) * 570,
    y: 185 - ratio(p.paise, maximum, 10n ** 24n) * 155,
  }));
  const path = coords.map((p) => `${p.x},${p.y}`).join(" ");
  return (
    <div className="line-chart">
      <svg
        viewBox="0 0 640 220"
        aria-label="Cumulative recorded personal spending; exact values in table"
        role="img"
      >
        <line x1="30" x2="610" y1="185" y2="185" stroke="var(--divider)" />
        <polyline
          points={path}
          fill="none"
          stroke="var(--ocean)"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {coords
          .filter(
            (_, i) => i === selected || i === 0 || i === coords.length - 1,
          )
          .map((p) => (
            <circle key={p.x} cx={p.x} cy={p.y} r="5" fill="var(--ocean)" />
          ))}
        <text x="30" y="212" fill="var(--muted)" fontSize="11">
          {points[0]?.label}
        </text>
        <text
          x="610"
          y="212"
          textAnchor="end"
          fill="var(--muted)"
          fontSize="11"
        >
          {points.at(-1)?.label}
        </text>
      </svg>
      <label>
        Inspect cumulative value
        <select
          value={selected ?? ""}
          onChange={(e) => select(Number(e.target.value))}
        >
          <option value="" disabled>
            Choose a day / month
          </option>
          {points.map((p, i) => (
            <option key={p.label} value={i}>
              {p.label}
            </option>
          ))}
        </select>
      </label>
      {selected !== null && points[selected] && (
        <p className="chart-selection" role="status">
          {points[selected].label} · <Money value={points[selected].paise} />
          {points[selected].label.length === 10 && (
            <Link
              href={url({
                ...filters,
                period: "day",
                day: points[selected].label,
              })}
            >
              View transactions →
            </Link>
          )}
        </p>
      )}
      <details>
        <summary>Exact cumulative values</summary>
        <ul className="data-list">
          {points.map((p) => (
            <li key={p.label}>
              <span>{p.label}</span>
              <Money value={p.paise} />
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
export function AnnualChart({
  data,
  year,
  allTime = false,
  filters = {},
}: {
  data: ReadModel;
  year: string;
  allTime?: boolean;
  filters?: Record<string, string>;
}) {
  const { hidden } = usePreferences();
  if (hidden) return <ChartPrivacy />;
  const months = allTime
    ? Array.from(
        {
          length:
            (Number(data.end.slice(0, 4)) - Number(data.start.slice(0, 4))) *
              12 +
            Number(data.end.slice(5, 7)) -
            Number(data.start.slice(5, 7)) +
            1,
        },
        (_, i) => {
          const month = changeMonth(data.start.slice(0, 7), i);
          return { month, name: month };
        },
      ).filter((m) => m.month + "-01" < data.end)
    : Array.from({ length: 12 }, (_, i) => ({
        month: year + "-" + String(i + 1).padStart(2, "0"),
        name: new Intl.DateTimeFormat("en-IN", {
          month: "short",
          timeZone: "UTC",
        }).format(
          new Date(
            year + "-" + String(i + 1).padStart(2, "0") + "-01T00:00:00Z",
          ),
        ),
      }));
  const maximum = data.monthly.reduce(
    (n, m) => (BigInt(m.personal_paise) > n ? BigInt(m.personal_paise) : n),
    0n,
  );
  return (
    <div>
      <div className={allTime ? "annual-bars alltime-bars" : "annual-bars"}>
        {months.map((m) => {
          const amount =
            data.monthly.find((x) => x.month === m.month)?.personal_paise ??
            "0";
          return (
            <Link
              key={m.month}
              className="annual-column"
              href={url(
                allTime
                  ? {
                      ...filters,
                      period: "custom",
                      from:
                        m.month + "-01" < data.start
                          ? data.start
                          : m.month + "-01",
                      to: shiftCalendarDay(
                        changeMonth(m.month, 1) + "-01" < data.end
                          ? changeMonth(m.month, 1) + "-01"
                          : data.end,
                        -1,
                      ),
                    }
                  : { ...filters, month: m.month },
              )}
              aria-label={`${m.name}${allTime ? "" : " " + year}, recorded spending ${formatPaise(BigInt(amount))}`}
            >
              <span className="annual-bar-track">
                <span
                  style={{
                    height: `${ratio(amount, maximum, 10n ** 24n) * 100}%`,
                  }}
                />
              </span>
              <span>{m.name}</span>
            </Link>
          );
        })}
      </div>
      <details>
        <summary>Exact monthly amounts</summary>
        <ul className="data-list">
          {months.map((m) => (
            <li key={m.month}>
              <span>
                {m.name}
                {allTime ? "" : " " + year}
              </span>
              <Money
                value={
                  data.monthly.find((x) => x.month === m.month)
                    ?.personal_paise ?? "0"
                }
              />
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
export function CategoryTrends({ data }: { data: ReadModel }) {
  const { hidden } = usePreferences();
  if (hidden) return <ChartPrivacy />;
  const categories = [...data.categories].sort((a, b) =>
      BigInt(a.personal_paise) > BigInt(b.personal_paise) ? -1 : 1,
    ),
    months: string[] = [];
  for (
    let month = data.start.slice(0, 7);
    month + "-01" < data.end;
    month = changeMonth(month, 1)
  )
    months.push(month);
  if (!data.category_trends.length)
    return <p className="empty">No category spending to compare.</p>;
  const maximum = data.category_trends.reduce(
    (n, r) => (BigInt(r.personal_paise) > n ? BigInt(r.personal_paise) : n),
    0n,
  );
  return (
    <div>
      <svg
        viewBox="0 0 640 220"
        role="img"
        aria-label="Category monthly trends; exact figures in accessible table"
      >
        <line x1="25" x2="615" y1="185" y2="185" stroke="var(--divider)" />
        {categories.slice(0, 6).map((c) => {
          const points = months
            .map((month, i) => {
              const n =
                data.category_trends.find(
                  (t) => t.month === month && t.category_id === c.category_id,
                )?.personal_paise ?? "0";
              return `${months.length === 1 ? 320 : 25 + (i / (months.length - 1)) * 590},${185 - ratio(n, maximum, 10n ** 24n) * 155}`;
            })
            .join(" ");
          return (
            <g key={c.category_id ?? c.name}>
              <polyline
                points={points}
                fill="none"
                stroke={categoryChartColor(c)}
                strokeWidth="3"
              />
              {months.length === 1 && (
                <circle
                  cx="320"
                  cy={
                    185 -
                    ratio(
                      data.category_trends.find(
                        (t) =>
                          t.month === months[0] &&
                          t.category_id === c.category_id,
                      )?.personal_paise ?? "0",
                      maximum,
                    ) *
                      155
                  }
                  r="5"
                  fill={categoryChartColor(c)}
                />
              )}
            </g>
          );
        })}
      </svg>
      <ul className="chart-legend">
        {categories.slice(0, 6).map((c) => (
          <li key={c.category_id ?? c.name}>
            <span style={{ background: categoryChartColor(c) }} />
            {c.name}
          </li>
        ))}
      </ul>
      <small>
        Top six categories shown as lines. Every category remains in the exact
        table.
      </small>
      <details>
        <summary>All category trend values</summary>
        <div
          className="table-scroll"
          tabIndex={0}
          role="region"
          aria-label="Scrollable category trend table"
        >
          <table className="report-table">
            <caption>Recorded category spending by month</caption>
            <thead>
              <tr>
                <th>Month</th>
                <th>Category</th>
                <th>Personal spending</th>
              </tr>
            </thead>
            <tbody>
              {data.category_trends.map((t) => (
                <tr key={t.month + ":" + (t.category_id ?? t.name)}>
                  <td>{t.month}</td>
                  <td>{t.name}</td>
                  <td>
                    <Money value={t.personal_paise} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
export function SpendingCalendar({
  data,
  month: initialMonth,
  today,
  filters = {},
  reportPeriod = "month",
}: {
  data: ReadModel;
  month: string;
  today: string;
  filters?: Record<string, string>;
  reportPeriod?: string;
}) {
  const router = useRouter(),
    [pending, startTransition] = useTransition();
  const [month, setMonth] = useState(initialMonth),
    [selected, select] = useState(
      initialMonth === today.slice(0, 7) &&
        today >= data.start &&
        today < data.end
        ? today
        : (calendarCells(initialMonth).find(
            (d) => d.inMonth && d.day >= data.start && d.day < data.end,
          )?.day ?? initialMonth + "-01"),
    ),
    grid = useRef<HTMLDivElement>(null),
    { hidden } = usePreferences();
  const scope = initialMonth + data.start + data.end,
    [seenScope, setSeenScope] = useState(scope);
  if (seenScope !== scope) {
    setSeenScope(scope);
    setMonth(initialMonth);
    select(
      initialMonth === today.slice(0, 7) &&
        today >= data.start &&
        today < data.end
        ? today
        : (calendarCells(initialMonth).find(
            (d) => d.inMonth && d.day >= data.start && d.day < data.end,
          )?.day ?? initialMonth + "-01"),
    );
  }
  const days = calendarCells(month),
    maximum = data.daily.reduce(
      (n, d) => (BigInt(d.personal_paise) > n ? BigInt(d.personal_paise) : n),
      0n,
    ),
    picked = data.daily.find((d) => d.day === selected);
  function moveMonth(direction: number) {
    const next = changeMonth(month, direction);
    setMonth(next);
    if (
      reportPeriod === "month" ||
      next + "-01" >= data.end ||
      changeMonth(next, 1) + "-01" <= data.start
    ) {
      const params = new URLSearchParams(window.location.search);
      params.set("period", "month");
      params.set("month", next);
      params.set("view", "calendar");
      for (const key of ["from", "to", "day", "page", "group_page"])
        params.delete(key);
      startTransition(() =>
        router.push("/insights?" + params + "#calendar", { scroll: false }),
      );
    }
    select(
      calendarCells(next).find(
        (d) => d.inMonth && d.day >= data.start && d.day < data.end,
      )?.day ?? next + "-01",
    );
  }
  const keys = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const offset: { [key: string]: number } = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
    };
    if (!(event.key in offset)) return;
    event.preventDefault();
    const nodes = grid.current?.querySelectorAll<HTMLButtonElement>(
      "button[data-calendar-day]",
    );
    const next = nodes?.[index + offset[event.key]];
    if (next && !next.disabled) {
      next.focus();
      select(next.dataset.calendarDay!);
    }
  };
  return (
    <div className="spending-calendar">
      <header className="section-heading">
        <h3>
          {new Intl.DateTimeFormat("en-IN", {
            month: "long",
            year: "numeric",
            timeZone: "UTC",
          }).format(new Date(month + "-01T00:00:00Z"))}
        </h3>
        <div className="button-row">
          <button
            className="icon-button"
            aria-label="Previous calendar month"
            disabled={pending}
            onClick={() => moveMonth(-1)}
          >
            <ChevronLeft />
          </button>
          <button
            className="icon-button"
            aria-label="Next calendar month"
            disabled={pending}
            onClick={() => moveMonth(1)}
          >
            <ChevronRight />
          </button>
        </div>
      </header>
      {pending && <p role="status">Loading this calendar month…</p>}
      <div className="calendar-weekdays" aria-hidden="true">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
          <span key={i}>{d}</span>
        ))}
      </div>
      <div
        ref={grid}
        className="calendar-days"
        role="group"
        aria-label="Monday-first spending calendar"
      >
        {days.map((day, i) => {
          const amount =
              data.daily.find((d) => d.day === day.day)?.personal_paise ?? "0",
            available =
              day.inMonth && day.day >= data.start && day.day < data.end;
          return (
            <button
              type="button"
              data-calendar-day={day.day}
              key={day.day}
              disabled={!available}
              onClick={() => select(day.day)}
              onKeyDown={(e) => keys(e, i)}
              aria-pressed={selected === day.day}
              aria-label={`${day.day}${hidden ? ", amount hidden" : `, ${day.day > today && amount === "0" ? "future; no recorded spending" : formatPaise(BigInt(amount))}`}`}
              className={`${day.inMonth ? "" : "outside-month"} ${day.day === today ? "is-today" : ""} ${day.day > today ? "future-day" : ""}`}
              style={{
                background:
                  !available || hidden
                    ? undefined
                    : BigInt(amount) > 0n
                      ? `color-mix(in srgb, var(--ocean) ${18 + ratio(amount, maximum) * 35}%, var(--surface))`
                      : undefined,
              }}
              tabIndex={selected === day.day ? 0 : -1}
            >
              {Number(day.day.slice(8))}
            </button>
          );
        })}
      </div>
      <div className="calendar-legend">
        <span>No recorded spending</span>
        <i />
        <i />
        <i />
        <span>More spending</span>
      </div>
      <div className="calendar-selection" role="status">
        <strong>{selected}</strong>
        {selected >= data.start && selected < data.end ? (
          <>
            <Money value={picked?.personal_paise ?? "0"} />
            <Link
              className="text-link"
              href={url({ ...filters, period: "day", day: selected })}
            >
              View day →
            </Link>
          </>
        ) : (
          <span className="muted">Outside the selected reporting range</span>
        )}
      </div>
      <small>
        Hatched dates are in the future; no spending forecast is assumed.
      </small>
    </div>
  );
}
