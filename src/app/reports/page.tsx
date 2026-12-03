import { Suspense } from "react";
import {
  DestinationSkeleton,
  destinationHeading,
} from "@/components/stash/destination-skeleton";
import Link from "@/components/stash/pending-link";
import { stashData } from "@/server/stash";
import type { Query } from "@/domain/stash";
import { transactionFilterQuery } from "@/domain/insights";
import { Money } from "@/components/stash/preferences";
import { ReportFilters } from "@/components/stash/report-filters";
export default async function Reports({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  const query = await searchParams;
  return (
    <Suspense
      key={JSON.stringify(query)}
      fallback={
        <DestinationSkeleton
          heading={destinationHeading(
            "/reports?" +
              new URLSearchParams(
                Object.entries(query).filter(
                  (e): e is [string, string] => typeof e[1] === "string",
                ),
              ),
          )}
        />
      }
    >
      <ReportsContent searchParams={Promise.resolve(query)} />
    </Suspense>
  );
}
async function ReportsContent({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  const query = await searchParams,
    { data, range, filter, context, options } = await stashData(
      query,
      "reports",
    ),
    params = new URLSearchParams({
      ...transactionFilterQuery(filter),
      start: range.start,
      end: range.end,
    });
  return (
    <main className="stack">
      <section>
        <p className="eyebrow">EXACT LEDGER FIGURES · NO AI</p>
        <h2>Reports you can reconcile</h2>
        <p className="muted">
          {range.label}. Amounts are calculated from current ledger versions and
          explicit allocations.
        </p>
      </section>
      <ReportFilters
        query={query}
        range={range}
        context={context}
        {...options}
        action="/reports"
      />
      <section className="metric-grid">
        <div className="card">
          <small>Personal spending</small>
          <strong>
            <Money value={data.personal_paise} />
          </strong>
        </div>
        <div className="card">
          <small>Cash paid</small>
          <strong>
            <Money className="financial-outgoing" value={data.paid_paise} />
          </strong>
        </div>
        <div className="card">
          <small>Cash received</small>
          <strong>
            <Money className="financial-incoming" value={data.received_paise} />
          </strong>
        </div>
        <div className="card">
          <small>Daily average · {data.days} days</small>
          <strong>
            <Money value={data.average_paise} />
          </strong>
        </div>
      </section>
      <section className="card">
        <header className="section-heading">
          <h2>Daily spending &amp; cash flow</h2>
          <a className="secondary" href={"/api/stash/report?" + params}>
            Download filtered CSV
          </a>
        </header>
        <div
          className="table-scroll"
          tabIndex={0}
          role="region"
          aria-label="Scrollable daily report table"
        >
          <table className="report-table">
            <caption>Selected report · cash received is not income</caption>
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Personal spending</th>
                <th scope="col">Cash paid</th>
                <th scope="col">Cash received</th>
              </tr>
            </thead>
            <tbody>
              {data.daily.map((d) => (
                <tr key={d.day}>
                  <th scope="row">{d.day}</th>
                  <td>
                    <Money value={d.personal_paise} />
                  </td>
                  <td>
                    <Money value={d.paid_paise} />
                  </td>
                  <td>
                    <Money value={d.received_paise} />
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Total</th>
                <td>
                  <Money value={data.personal_paise} />
                </td>
                <td>
                  <Money
                    className="financial-outgoing"
                    value={data.paid_paise}
                  />
                </td>
                <td>
                  <Money
                    className="financial-incoming"
                    value={data.received_paise}
                  />
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
        {!data.daily.length && (
          <p className="empty">No matching transactions in this range.</p>
        )}
      </section>
      <section className="card">
        <h2>Personal share by category</h2>
        <ul className="data-list">
          {data.categories.map((c) => (
            <li key={c.category_id ?? c.name}>
              {c.category_id ? (
                <Link
                  href={
                    "/transactions?" +
                    new URLSearchParams({
                      ...transactionFilterQuery(filter),
                      period: range.period === "alltime" ? "alltime" : "custom",
                      from: range.start,
                      to: new Date(Date.parse(range.end) - 86400000)
                        .toISOString()
                        .slice(0, 10),
                      category: c.category_id,
                    })
                  }
                >
                  {c.name}
                </Link>
              ) : (
                <span>{c.name}</span>
              )}
              <Money value={c.personal_paise} />
            </li>
          ))}
        </ul>
      </section>
      <section className="card">
        <h2>Understand these figures</h2>
        <p>
          Personal spending counts your own expenses and only your part of
          shared bills. Lending, borrowing, repayments and netting are not
          purchases. Cash paid and received include the relevant loan and
          repayment movements; netting moves no cash.
        </p>
        <p>
          Current-period averages use elapsed IST calendar days. Completed
          periods use their full number of calendar days. Weeks run
          Monday–Sunday. Custom date inputs include both dates.
        </p>
        <p>
          Filtered CSV contains the total, daily rows and category subtotals as
          separate record types. Do not add those record types together: they
          are different views of the same spending.
        </p>
        <Link className="text-link" href="/export">
          Download a full private recovery snapshot →
        </Link>
      </section>
    </main>
  );
}
