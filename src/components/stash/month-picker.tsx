"use client";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CalendarDays } from "lucide-react";
import { changeMonth } from "@/domain/stash";
export function MonthPicker({
  month,
  action = "/",
  params = {},
}: {
  month: string;
  action?: string;
  params?: Record<string, string>;
}) {
  const url = (direction: number) =>
    action +
    "?" +
    new URLSearchParams({ ...params, month: changeMonth(month, direction) });
  const label = new Intl.DateTimeFormat("en-IN", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(month + "-01T00:00:00Z"));
  return (
    <div className="month-picker">
      <Link className="month-arrow" aria-label="Previous month" href={url(-1)}>
        <ArrowLeft size={18} />
      </Link>
      <form action={action}>
        {Object.entries(params).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
        <label>
          <CalendarDays aria-hidden="true" size={17} />
          <span>{label}</span>
          <input
            type="month"
            key={month}
            name="month"
            defaultValue={month}
            aria-label="Reporting month"
            onChange={(e) => e.currentTarget.form?.requestSubmit()}
          />
        </label>
      </form>
      <Link className="month-arrow" aria-label="Next month" href={url(1)}>
        <ArrowRight size={18} />
      </Link>
    </div>
  );
}
