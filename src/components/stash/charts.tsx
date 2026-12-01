"use client";
import { useState } from "react";
import Link from "next/link";
import { ratio, type CategoryTotal, type ReadModel } from "@/domain/stash";
import { Money, usePreferences } from "./preferences";
import { CategoryIcon } from "./category-icon";
import { shiftCalendarDay } from "@/domain/reporting";
import { ChartPrivacy } from "./chart-privacy";
import { formatPaise } from "@/domain/money";
import { spendingBuckets,categoryChartColor } from "@/domain/insights";

export function CategoryChart({
  categories,
  total,
  month,
  compact = false,
  transactionParams = {},
}: {
  categories: CategoryTotal[];
  total: string;
  month: string;
  compact?: boolean;
  transactionParams?: Record<string, string>;
}) {
  const [selected, select] = useState<string | null>(null),
    [mode, setMode] = useState("bubbles"),
    [expanded, setExpanded] = useState(false);
  const { hidden } = usePreferences();
  const sorted = [...categories].sort((a, b) =>
    BigInt(a.personal_paise) > BigInt(b.personal_paise)
      ? -1
      : BigInt(a.personal_paise) < BigInt(b.personal_paise)
        ? 1
        : a.name.localeCompare(b.name),
  );
  if (!sorted.length)
    return (
      <div className="empty">
        <p>No spending in this period.</p>
        <small>Category charts appear after you record an expense.</small>
      </div>
    );
  const visible = sorted.slice(0, 5),
    rest = sorted.slice(5),
    restTotal = rest.reduce((n, c) => n + BigInt(c.personal_paise), 0n);
  const bubbles = rest.length
    ? [
        ...visible,
        {
          category_id: null,
          name: `${rest.length} more categories`,
          personal_paise: restTotal.toString(),
        },
      ]
    : visible;
  const largest = Math.max(
    ...bubbles.map((c) => ratio(c.personal_paise, total, 10n ** 30n)),
  );
  const categoryUrl = (id: string | null) =>
    "/transactions?" +
    new URLSearchParams({
      month,
      ...transactionParams,
      ...(id ? { category: id } : {}),
    });
  return (
    <div className="category-chart">
      {!compact && (
        <div className="segmented" aria-label="Category chart style">
          {["bubbles", "donut", "bars"].map((view) => (
            <button
              key={view}
              onClick={() => setMode(view)}
              aria-pressed={mode === view}
            >
              {view[0].toUpperCase() + view.slice(1)}
            </button>
          ))}
        </div>
      )}
      {hidden ? (
        <ChartPrivacy />
      ) : (
        mode === "bubbles" && (
          <div
            className="glass-bubbles"
            aria-label={
              hidden
                ? "Spending chart hidden"
                : "Category spending; bubble area represents personal spending"
            }
          >
            {bubbles.map((category, index) => {
              const diameter =
                Math.sqrt(
                  ratio(category.personal_paise, total, 10n ** 30n) / largest,
                ) * 188;
              return (
                <button
                  key={category.category_id ?? "more"}
                  className={`bubble-target bubble-${index} ${selected !== null && selected === category.category_id ? "bubble-selected" : ""}`}
                  aria-pressed={
                    selected !== null && selected === category.category_id
                  }
                  style={{
                    width: `${Math.max(44, diameter)}px`,
                    height: `${Math.max(44, diameter)}px`,
                  }}
                  onClick={() => {
                    if (category.category_id) select(category.category_id);
                    else setExpanded(true);
                  }}
                  aria-label={
                    hidden
                      ? `${category.name}, amount hidden`
                      : `${category.name}, ${(ratio(category.personal_paise, total) * 100).toFixed(1)} percent`
                  }
                >
                  <span
                    className="glass-bubble"
                    style={{ width: diameter, height: diameter }}
                  >
                    <span className="bubble-content">
                      {diameter > 70 && (
                        <>
                          <span>{category.name}</span>
                          <strong>
                            {hidden
                              ? "••••"
                              : `${(ratio(category.personal_paise, total) * 100).toFixed(1)}%`}
                          </strong>
                        </>
                      )}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        )
      )}
      {!hidden && mode === "donut" && (
        <div className="donut-wrap">
          <svg
            viewBox="0 0 200 200"
            role="img"
            aria-label={
              hidden
                ? "Category proportions hidden"
                : "Category proportions; full accessible values in list below"
            }
          >
            <circle
              cx="100"
              cy="100"
              r="70"
              fill="none"
              stroke="var(--divider)"
              strokeWidth="30"
            />
            {sorted.map((c, i) => {
              const circumference = 2 * Math.PI * 70,
                offset = sorted
                  .slice(0, i)
                  .reduce((n, x) => n + ratio(x.personal_paise, total), 0);
              return (
                <circle
                  key={c.category_id ?? c.name}
                  cx="100"
                  cy="100"
                  r="70"
                  fill="none"
                  stroke={categoryChartColor(c)}
                  strokeWidth="30"
                  strokeDasharray={`${ratio(c.personal_paise, total) * circumference} ${circumference}`}
                  strokeDashoffset={-offset * circumference}
                  transform="rotate(-90 100 100)"
                />
              );
            })}
          </svg>
          <div>
            <small>Personal spending</small>
            <strong>
              <Money value={total} />
            </strong>
          </div>
        </div>
      )}
      <ul className="category-ranking">
        {(compact && !expanded ? sorted.slice(0, 4) : sorted).map(
          (category) => (
            <li key={category.category_id ?? category.name}>
              <CategoryIcon
                name={category.builtin_key ?? category.name}
                icon={category.style_icon}
                color={category.style_color}
              />
              <Link
                href={categoryUrl(category.category_id)}
                className="category-rank-copy"
              >
                <span>{category.name}</span>
                <span className="rank-track">
                  <span
                    style={{
                      width: hidden
                        ? "0%"
                        : `${ratio(category.personal_paise, total) * 100}%`,
                    }}
                  />
                </span>
              </Link>
              <div>
                <strong>
                  <Money value={category.personal_paise} />
                </strong>
                <small>
                  {hidden
                    ? "Proportion hidden"
                    : `${(ratio(category.personal_paise, total) * 100).toFixed(1)}%`}
                </small>
              </div>
            </li>
          ),
        )}
      </ul>
      {selected && (
        <Link
          className="text-link"
          aria-live="polite"
          href={categoryUrl(selected)}
        >
          View{" "}
          {categories.find((c) => c.category_id === selected)?.name ??
            "selected category"}{" "}
          transactions →
        </Link>
      )}
      {compact && sorted.length > 4 && (
        <Link href={`/insights?month=${month}`} className="text-link">
          All {sorted.length} categories →
        </Link>
      )}
    </div>
  );
}
export function DailyChart({
  data,
  filters = {},
}: {
  data: ReadModel;
  filters?: Record<string, string>;
}) {
  const { hidden } = usePreferences(),
    [selected, select] = useState<string | null>(null);
  const points = spendingBuckets(data);
  const maximum = points.reduce(
    (n, d) => (BigInt(d.personal_paise) > n ? BigInt(d.personal_paise) : n),
    0n,
  );
  if (hidden) return <ChartPrivacy />;
  if (!maximum) return <div className="empty">No daily spending to chart.</div>;
  const selectedPoint = points.find((d) => d.day === selected);
  const dayUrl = (day: string) =>
    "/transactions?" + new URLSearchParams({ ...filters, period: "day", day });
  return (
    <div>
      <div
        className={`daily-bars ${points.length > 45 ? "dense" : ""}`}
        aria-label={`Recorded personal spending by ${points[0]?.unit ?? "day"}; no forecast`}
        onPointerDown={(event) => {
          const rect = event.currentTarget.getBoundingClientRect(),
            index = Math.min(
              points.length - 1,
              Math.max(
                0,
                Math.floor(
                  ((event.clientX - rect.left) / rect.width) * points.length,
                ),
              ),
            );
          select(points[index].day);
        }}
      >
        {points.map((d, i) => (
          <button
            type="button"
            onClick={() => select(d.day)}
            onFocus={() => select(d.day)}
            key={d.day}
            className="daily-bar-column"
            aria-label={`${d.day}; ${formatPaise(BigInt(d.personal_paise))}`}
            aria-pressed={selected === d.day}
          >
            <span
              style={{
                height: `${ratio(d.personal_paise, maximum, 10n ** 24n) * 100}%`,
              }}
            />
            {(i === 0 ||
              i === points.length - 1 ||
              (points.length <= 45 && i % 7 === 0)) && (
              <small>{d.unit === "day" ? d.day.slice(8) : d.day}</small>
            )}
          </button>
        ))}
      </div>
      {points.length > 45 && (
        <div className="chart-axis">
          <span>{points[0]?.day}</span>
          <span>{points.at(-1)?.day}</span>
        </div>
      )}
      {selectedPoint && (
        <p className="chart-selection" role="status">
          {selected} ·{" "}
          <Money
            value={
              points.find((d) => d.day === selected)?.personal_paise ?? "0"
            }
          />
          <Link
            href={
              "/transactions?" +
              new URLSearchParams({
                ...filters,
                period: "custom",
                from: selectedPoint.from,
                to: shiftCalendarDay(selectedPoint.end, -1),
              })
            }
          >
            View transactions →
          </Link>
        </p>
      )}
      <details>
        <summary>Daily amounts</summary>
        <ul className="data-list">
          {data.daily.map((d) => (
            <li key={d.day}>
              <Link href={dayUrl(d.day)}>{d.day}</Link>
              <Money value={d.personal_paise} />
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
