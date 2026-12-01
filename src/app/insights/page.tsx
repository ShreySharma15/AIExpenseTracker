import dynamic from "next/dynamic";
import Link from "next/link";
import { MobileDetails } from "@/components/stash/mobile-details";
import { stashData } from "@/server/stash";
import { stashFilterOptions } from "@/server/stash-filter-options";
import { readSchema, type Query, ratio } from "@/domain/stash";
import {
  comparablePeriods,
  percentageChange,
  transactionFilterQuery,
} from "@/domain/insights";
import { Money, FinancialText } from "@/components/stash/preferences";
import { MonthPicker } from "@/components/stash/month-picker";
import { CategoryChart, DailyChart } from "@/components/stash/charts";
import { ReportFilters } from "@/components/stash/report-filters";
import { shiftCalendarDay } from "@/domain/reporting";
const loading = () => (
  <div
    className="skeleton"
    style={{ height: 260 }}
    role="status"
    aria-label="Loading chart"
  />
);
const Calendar = dynamic(
  () =>
    import("@/components/stash/insights-charts").then(
      (m) => m.SpendingCalendar,
    ),
  { loading },
);
const Cumulative = dynamic(
  () =>
    import("@/components/stash/insights-charts").then((m) => m.CumulativeChart),
  { loading },
);
const Annual = dynamic(
  () => import("@/components/stash/insights-charts").then((m) => m.AnnualChart),
  { loading },
);
const Trends = dynamic(
  () =>
    import("@/components/stash/insights-charts").then((m) => m.CategoryTrends),
  { loading },
);
export const dynamicParams = true;
export default async function Insights({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  const query = await searchParams,
    { db, owner, data, range, filter, context, prior } = await stashData(query),
    options = await stashFilterOptions(db, owner, filter),
    filters = transactionFilterQuery(filter);
  const year = range.month.slice(0, 4),
    yearEnd = (Number(year) + 1).toString().padStart(4, "0") + "-01-01";
  const windows = comparablePeriods(
    range.start,
    range.end,
    range.previousStart,
    range.previousEnd,
    range.today,
  );
  const groupPage =
    typeof query.group_page === "string" && /^\d{1,4}$/u.test(query.group_page)
      ? Math.min(Number(query.group_page), 4000)
      : 0;
  const [annualResult, groupResult, comparable, previous] = await Promise.all([
    db.rpc("phase26_read", {
      p_owner: owner,
      p_start: year + "-01-01",
      p_end: yearEnd,
      p_filter: filter,
      p_limit: 1,
    }),
    db.rpc("phase26_group_reports", {
      p_owner: owner,
      p_start: range.start,
      p_end: range.end,
      p_filter: filter,
      p_limit: 20,
      p_offset: groupPage * 20,
    }),
    windows.partial
      ? db.rpc("phase26_read", {
          p_owner: owner,
          p_start: windows.start,
          p_end: windows.end,
          p_filter: filter,
          p_limit: 1,
        })
      : null,
    windows.partial
      ? db.rpc("phase26_read", {
          p_owner: owner,
          p_start: windows.previousStart,
          p_end: windows.previousEnd,
          p_filter: filter,
          p_limit: 1,
        })
      : null,
  ]);
  const annual = annualResult.error
      ? null
      : readSchema.parse(annualResult.data),
    currentComparison = comparable
      ? comparable.error
        ? null
        : readSchema.parse(comparable.data)
      : data,
    previousComparison = previous
      ? previous.error
        ? null
        : readSchema.parse(previous.data)
      : prior;
  const delta =
    currentComparison && previousComparison
      ? percentageChange(
          currentComparison.personal_paise,
          previousComparison.personal_paise,
        )
      : null;
  const match = new URLSearchParams({
    ...filters,
    start: range.start,
    end: range.end,
  });
  const transactionParams = {
    ...filters,
    period: range.period,
    month: range.month,
    day: range.start,
    from: range.start,
    to: shiftCalendarDay(range.end, -1),
  };
  return (
    <main className="stack">
      <header className="insights-heading">
        <div>
          <p className="eyebrow">DETERMINISTIC INSIGHTS · ZERO AI REQUESTS</p>
          <h2>Your spending, in perspective</h2>
          <p className="muted">
            {range.label} · {data.total} matching transactions
          </p>
        </div>
        <MonthPicker month={range.month} action="/insights" params={filters} />
      </header>
      <ReportFilters
        query={query}
        range={range}
        context={context}
        {...options}
      />
      <section className="metric-grid">
        <div className="card">
          <small>Personal spending</small>
          <strong>
            <Money value={data.personal_paise} />
          </strong>
        </div>
        <div className="card">
          <small>Average per day</small>
          <strong>
            <Money value={data.average_paise} />
          </strong>
          <small>{data.days} calendar days</small>
        </div>
        <div className="card">
          <small>Cash paid</small>
          <strong>
            <Money value={data.paid_paise} />
          </strong>
        </div>
        <div className="card">
          <small>Cash received · not income</small>
          <strong>
            <Money value={data.received_paise} />
          </strong>
        </div>
      </section>
      <div className="insights-grid">
        <section className="card category-insights">
          <header className="section-heading">
            <h2>Spending by category</h2>
            <span className="badge">Personal share only</span>
          </header>
          <CategoryChart
            categories={data.categories}
            total={data.personal_paise}
            month={range.month}
            transactionParams={transactionParams}
          />
        </section>
        <MobileDetails title="Calendar" anchor="calendar">
          <section className="card" id="calendar">
            <h2>Calendar</h2>
            <Calendar
              data={data}
              month={range.month}
              today={range.today}
              filters={filters}
              reportPeriod={range.period}
            />
          </section>
        </MobileDetails>
        <MobileDetails title="Daily spending">
          <section className="card">
            <h2>Daily spending</h2>
            <DailyChart data={data} filters={filters} />
          </section>
        </MobileDetails>
        <MobileDetails title="Cumulative spending">
          <section className="card">
            <h2>Cumulative spending</h2>
            <Cumulative data={data} filters={filters} />
          </section>
        </MobileDetails>
        <MobileDetails title="Comparable periods">
          <section className="card">
            <h2>Comparable periods</h2>
            <p className="muted">
              {windows.partial
                ? "Recorded through today versus the same elapsed days of the previous period."
                : "Complete selected period versus the previous equal calendar period."}
            </p>
            {currentComparison && previousComparison ? (
              <>
                <div className="comparison-bars">
                  <div>
                    <span>Current</span>
                    <strong>
                      <Money value={currentComparison.personal_paise} />
                    </strong>
                    <i
                      style={{
                        width: `${ratio(currentComparison.personal_paise, BigInt(currentComparison.personal_paise) > BigInt(previousComparison.personal_paise) ? currentComparison.personal_paise : previousComparison.personal_paise) * 100}%`,
                      }}
                    />
                  </div>
                  <div>
                    <span>Previous</span>
                    <strong>
                      <Money value={previousComparison.personal_paise} />
                    </strong>
                    <i
                      style={{
                        width: `${ratio(previousComparison.personal_paise, BigInt(currentComparison.personal_paise) > BigInt(previousComparison.personal_paise) ? currentComparison.personal_paise : previousComparison.personal_paise) * 100}%`,
                      }}
                    />
                  </div>
                </div>
                <p>
                  {delta ? (
                    <FinancialText>{`Change: ${delta}`}</FinancialText>
                  ) : (
                    "No earlier spending to calculate a percentage change."
                  )}
                </p>
                <small>
                  {windows.start}–{windows.end} and {windows.previousStart}–
                  {windows.previousEnd} (end dates exclusive)
                </small>
              </>
            ) : (
              <p role="alert">
                Comparison unavailable. Other charts remain valid.
              </p>
            )}
          </section>
        </MobileDetails>
        <MobileDetails title="Cash paid vs received">
          <section className="card">
            <h2>Cash paid vs received</h2>
            <p className="muted">
              Includes loans and repayments. Netting adds no cash or spending.
            </p>
            <div className="cash-comparison">
              <div>
                <span>Paid</span>
                <strong>
                  <Money value={data.paid_paise} />
                </strong>
              </div>
              <div>
                <span>Received</span>
                <strong>
                  <Money value={data.received_paise} />
                </strong>
              </div>
            </div>
          </section>
        </MobileDetails>
        <MobileDetails title={`${year} monthly overview`}>
          <section className="card">
            <h2>{year} monthly overview</h2>
            {annual ? (
              <Annual data={annual} year={year} filters={filters} />
            ) : (
              <p role="alert">Annual chart unavailable.</p>
            )}
          </section>
        </MobileDetails>
        <MobileDetails title={`${year} category trends`}>
          <section className="card">
            <h2>{year} category trends</h2>
            {annual ? (
              <Trends data={annual} />
            ) : (
              <p role="alert">Category trends unavailable.</p>
            )}
          </section>
        </MobileDetails>
        <MobileDetails title="Largest personal shares">
          <section className="card">
            <h2>Largest personal shares</h2>
            {data.largest.length ? (
              <ol className="largest-list">
                {data.largest.map((row) => (
                  <li key={row.id}>
                    <Link
                      href={`/transactions?month=${row.occurred_on.slice(0, 7)}&detail=${row.id}`}
                    >
                      {row.description}
                      <small>{row.occurred_on}</small>
                    </Link>
                    <strong>
                      <Money value={row.personal_paise} />
                    </strong>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="empty">No spending in this range.</p>
            )}
          </section>
        </MobileDetails>
        <MobileDetails title="Group spending &amp; your share">
          <section className="card">
            <h2>Group spending &amp; your share</h2>
            <p className="muted">
              Linked shared bills in {range.label}. No unrelated personal debts
              are attributed to groups.
            </p>
            {groupResult.error ? (
              <p role="alert">Group analytics unavailable.</p>
            ) : (
              <ul className="data-list">
                {groupResult.data.items.map(
                  (g: {
                    id: string;
                    name: string;
                    spending: string;
                    personal_paise: string;
                  }) => (
                    <li key={g.id}>
                      <Link href={`/people?group=${g.id}&month=${range.month}`}>
                        {g.name}
                      </Link>
                      <span>
                        <small>Full bills</small>
                        <Money value={g.spending} />
                      </span>
                      <span>
                        <small>Your share</small>
                        <Money value={g.personal_paise} />
                      </span>
                    </li>
                  ),
                )}
              </ul>
            )}
            {!groupResult.error && !groupResult.data.items.length && (
              <p className="empty">
                No shared group bills match these filters.
              </p>
            )}
            {!groupResult.error && (
              <nav className="pagination" aria-label="Group report pages">
                {groupPage > 0 && (
                  <Link
                    href={
                      "/insights?" +
                      new URLSearchParams({
                        ...transactionParams,
                        group_page: String(groupPage - 1),
                      })
                    }
                  >
                    ← Previous groups
                  </Link>
                )}
                {groupResult.data.total > (groupPage + 1) * 20 && (
                  <Link
                    href={
                      "/insights?" +
                      new URLSearchParams({
                        ...transactionParams,
                        group_page: String(groupPage + 1),
                      })
                    }
                  >
                    Next groups →
                  </Link>
                )}
              </nav>
            )}
            <Link href="/people" className="text-link">
              All groups →
            </Link>
          </section>
        </MobileDetails>
      </div>
      <section className="card report-footer">
        <p>
          All figures use integer paise and your ledger’s IST dates. Charts
          share the selected filters; annual panels explicitly show the chosen
          calendar year.
        </p>
        <div className="button-row">
          <Link
            className="secondary"
            href={"/transactions?" + new URLSearchParams(transactionParams)}
          >
            Matching transactions
          </Link>
          <a className="secondary" href={"/api/stash/report?" + match}>
            Download this report CSV
          </a>
          <Link className="text-link" href="/export">
            Full private recovery export →
          </Link>
        </div>
      </section>
    </main>
  );
}
