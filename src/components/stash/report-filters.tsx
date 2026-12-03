import { QueryForm } from "./query-form";
import Link from "@/components/stash/pending-link";
import type { CategoryContext } from "@/domain/categories";
import type { Query } from "@/domain/stash";
import { shiftCalendarDay } from "@/domain/reporting";
import { DirectorySelect } from "./directory-select";
import { Button } from "@/components/ui/button";
export function ReportFilters({
  query,
  range,
  context,
  people,
  groups,
  action = "/insights",
}: {
  query: Query;
  range: {
    period: string;
    month: string;
    start: string;
    end: string;
    today: string;
  };
  context: CategoryContext;
  people: { id: string; name: string }[];
  groups: { id: string; name: string }[];
  action?: string;
}) {
  return (
    <details className="card report-filter-panel">
      <summary>Period &amp; filters</summary>
      <QueryForm key={JSON.stringify(query)} action={action} className="stack">
        <div className="filter-grid">
          <label>
            Period
            <select name="period" defaultValue={range.period}>
              <option value="day">Day</option>
              <option value="week">Week · Monday–Sunday</option>
              <option value="month">Month</option>
              <option value="year">Year</option>
              <option value="alltime">All time · through today (IST)</option>
              <option value="custom">Custom inclusive dates</option>
            </select>
          </label>
          <label>
            Month / year
            <input name="month" type="month" defaultValue={range.month} />
          </label>
          <label>
            Day / week
            <input
              name="day"
              type="date"
              defaultValue={
                typeof query.day === "string" ? query.day : range.today
              }
            />
          </label>
          <label>
            From
            <input
              name="from"
              type="date"
              defaultValue={
                typeof query.from === "string" ? query.from : range.start
              }
            />
          </label>
          <label>
            Through (inclusive)
            <input
              name="to"
              type="date"
              defaultValue={
                typeof query.to === "string"
                  ? query.to
                  : shiftCalendarDay(range.end, -1)
              }
            />
          </label>
          <label>
            Category
            <select
              name="category"
              defaultValue={
                typeof query.category === "string" ? query.category : ""
              }
            >
              <option value="">All categories</option>
              {context.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {c.archived ? " (archived)" : ""}
                </option>
              ))}
            </select>
          </label>
          <DirectorySelect
            kind="people"
            name="person"
            value={typeof query.person === "string" ? query.person : ""}
            options={people}
          />
          <DirectorySelect
            kind="groups"
            name="group"
            value={typeof query.group === "string" ? query.group : ""}
            options={groups}
          />
          <label>
            Type
            <select
              name="type"
              defaultValue={typeof query.type === "string" ? query.type : "all"}
            >
              {["all", "expenses", "splits", "loans", "settlements"].map(
                (t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ),
              )}
            </select>
          </label>
        </div>
        <div className="button-row">
          <Button type="submit">Apply report filters</Button>
          <Link href={action} className="secondary">
            Clear filters
          </Link>
        </div>
      </QueryForm>
    </details>
  );
}
