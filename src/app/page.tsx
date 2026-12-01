import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChartNoAxesCombined,
  Plus,
  Users,
  Handshake,
  CalendarDays,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { stashData } from "@/server/stash";
import type { Query } from "@/domain/stash";
import { Money } from "@/components/stash/preferences";
import { MonthPicker } from "@/components/stash/month-picker";
import { Transactions } from "@/components/stash/transactions";
import { CategoryChart, DailyChart } from "@/components/stash/charts";
import { PersonalForm } from "@/components/stash/personal-form";
import { CategoryIcon } from "@/components/stash/category-icon";
import { Avatar } from "@/components/stash/avatar";

export const dynamic = "force-dynamic";
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  const query = await searchParams;
  const { data, prior, range, balances, context, groups } =
    await stashData(query);
  return (
    <main>
      {(query.saved || query.invalid || query.failed || query.stale) && (
        <p role="status" className="notice">
          {query.saved
            ? "Expense updated."
            : query.invalid
              ? "Check the date, amount, description and category."
              : query.stale
                ? "This expense changed. Review its current version before trying again."
                : "Could not save. Check your connection and try again."}
        </p>
      )}
      <div className="home-grid">
        <div className="home-main stack">
          <section
            className="spending-hero"
            aria-label="Monthly financial summary"
          >
            <div className="hero-waves" aria-hidden="true">
              <i />
              <i />
              <i />
            </div>
            <MonthPicker month={range.month} />
            <div className="hero-finances">
              <div>
                <p>Personal spending</p>
                <div className="amount-large">
                  <Money value={data.personal_paise} />
                </div>
                <span className="hero-count">
                  {data.total} transaction{data.total === 1 ? "" : "s"} this
                  period
                </span>
              </div>
              <div className="hero-cash">
                <div>
                  <span className="cash-icon">
                    <ArrowDownLeft size={22} />
                  </span>
                  <span>
                    <small>Cash paid</small>
                    <strong>
                      <Money value={data.paid_paise} />
                    </strong>
                  </span>
                </div>
                <div>
                  <span className="cash-icon">
                    <ArrowUpRight size={22} />
                  </span>
                  <span>
                    <small>Cash received</small>
                    <strong>
                      <Money value={data.received_paise} />
                    </strong>
                  </span>
                </div>
              </div>
            </div>
            <p className="hero-footnote">
              Personal spending includes your share of shared bills.
            </p>
          </section>
          <div className="quick-actions">
            {[
              ["Expense", Plus, "/add?kind=personal_add"],
              ["Split", Users, "/add?kind=shared"],
              ["Lend", ArrowUpRight, "/add?kind=lend"],
              ["Borrow", ArrowDownLeft, "/add?kind=borrow"],
              ["Settle up", Handshake, "/add?kind=receive"],
            ].map(([label, Icon, href]) => {
              const ActionIcon = Icon as typeof Plus;
              return (
                <Link
                  className="quick-action"
                  key={String(label)}
                  href={String(href)}
                >
                  <span>
                    <ActionIcon size={24} />
                  </span>
                  <strong>{String(label)}</strong>
                </Link>
              );
            })}
          </div>
          <section className="card recent-card">
            <header className="section-heading">
              <h2>Recent transactions</h2>
              <Link
                className="text-link"
                href={`/transactions?month=${range.month}`}
              >
                View all →
              </Link>
            </header>
            <Transactions
              entries={data.entries.slice(0, 6)}
              today={range.today}
              daily={data.daily}
              compact
            />
          </section>
        </div>
        <div className="home-charts stack">
          <section className="card">
            <header className="section-heading">
              <h2>Spending by category</h2>
              <span className="badge">{range.month}</span>
            </header>
            <CategoryChart
              categories={data.categories}
              total={data.personal_paise}
              month={range.month}
              compact
            />
          </section>
          <section className="card">
            <header className="section-heading">
              <h2>Daily spending trend</h2>
              <ChartNoAxesCombined size={20} />
            </header>
            <DailyChart data={data} />
          </section>
        </div>
        <div className="home-side stack">
          <section className="card">
            <header className="section-heading">
              <h2>People &amp; groups</h2>
              <Link className="text-link" href="/people">
                View all →
              </Link>
            </header>
            {balances ? (
              <>
                <div className="balance-pair">
                  <div className="receive">
                    <small>You are owed</small>
                    <strong>
                      <Money value={balances.receivable_paise} />
                    </strong>
                  </div>
                  <div className="pay">
                    <small>You owe</small>
                    <strong>
                      <Money value={balances.payable_paise} />
                    </strong>
                  </div>
                </div>
                <p className="net-row">
                  Net position{" "}
                  <strong>
                    <Money
                      value={
                        BigInt(balances.receivable_paise) -
                        BigInt(balances.payable_paise)
                      }
                    />
                  </strong>
                </p>
                <ul className="people-mini">
                  {groups.map((g) => (
                    <li key={g.id}>
                      <Link href={`/people?group=${g.id}`}>
                        <CategoryIcon
                          name="house"
                          icon={g.style_icon ?? "house"}
                          color={g.style_color}
                        />
                        <span>
                          {g.name}
                          <small>{g.members.length + 1} members</small>
                        </span>
                      </Link>
                    </li>
                  ))}
                  {balances.items.map((p) => (
                    <li key={p.person_id}>
                      <Link href={`/people?person=${p.person_id}`}>
                        <Avatar name={p.display_name} />
                        <span>
                          {p.display_name}
                          <small>
                            {p.archived_at
                              ? "Archived · outstanding balance"
                              : "View balances & activity"}
                          </small>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
                {!balances.items.length && (
                  <p className="empty">
                    All settled. Your contacts and groups are in People.
                  </p>
                )}
              </>
            ) : (
              <p role="alert">
                Balances are unavailable. Refresh to try again.
              </p>
            )}
            <Link href="/people" className="directory-link">
              <Users size={20} />
              Open contacts &amp; groups →
            </Link>
          </section>
          <section className="card">
            <h2>Quick insights</h2>
            <ul className="insight-list">
              <li>
                <CalendarDays size={21} />
                <span>Average per day</span>
                <strong>
                  <Money value={data.average_paise} />
                </strong>
              </li>
              <li>
                <Trophy size={21} />
                <span>Largest personal share</span>
                <strong>
                  <Money value={data.largest[0]?.personal_paise ?? "0"} />
                </strong>
              </li>
              <li>
                <TrendingUp size={21} />
                <span>Transactions</span>
                <strong>{data.total}</strong>
              </li>
            </ul>
            <small>
              Average uses {data.days} calendar days in this period.
            </small>
            {prior && (
              <p className="comparison">
                Previous full calendar month{" "}
                <strong>
                  <Money value={prior.personal_paise} />
                </strong>
              </p>
            )}
          </section>
        </div>
      </div>
      {query.add === "personal" && (
        <section id="new-expense" className="card personal-entry">
          <header className="section-heading">
            <h2>New expense</h2>
            <Link href="/" className="text-link">
              Cancel
            </Link>
          </header>
          <PersonalForm
            month={range.month}
            today={range.today}
            categories={context.categories}
          />
        </section>
      )}
    </main>
  );
}
