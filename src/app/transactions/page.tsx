import { Suspense } from "react";
import {
  DestinationSkeleton,
  destinationHeading,
} from "@/components/stash/destination-skeleton";
import { QueryForm } from "@/components/stash/query-form";
import Link from "@/components/stash/pending-link";
import { redirect } from "next/navigation";
import { z } from "zod";
import { stashData } from "@/server/stash";
import {
  entrySchema,
  transactionNames,
  type Query,
  type Entry,
} from "@/domain/stash";
import { Money } from "@/components/stash/preferences";
import { Transactions } from "@/components/stash/transactions";
import { Search } from "@/components/stash/search";
import { PersonalForm } from "@/components/stash/personal-form";
import { saveExpense } from "@/app/actions";
import { savePhase2, savePhase2Inline } from "@/app/people/actions";
import { RetainedForm } from "@/components/stash/retained-form";
import { Button } from "@/components/ui/button";
import { NoteField } from "@/components/note-field";
import { shiftCalendarDay } from "@/domain/reporting";
import { DirectorySelect } from "@/components/stash/directory-select";
import { sharedStatus } from "@/domain/shared-status";

export const dynamic = "force-dynamic";
type Detail = {
  entry: Entry;
  shares: { person_id: string | null; name_snapshot: string; paise: string }[];
  revisions: {
    version: number;
    action: string;
    description: string;
    category: string;
    paise: string;
    note?: string | null;
    occurred_on: string;
  }[];
  notes: {
    version: number;
    note: string | null;
    description?: string | null;
    category?: string | null;
    occurred_on?: string | null;
    coverage?: string | null;
  }[];
  obligations: {
    id: string;
    person_id: string;
    direction: string;
    original_paise: string;
    remaining_paise: string;
  }[];
  allocations: {
    obligation_id: string;
    obligation_description: string;
    direction: string;
    paise: string;
  }[];
  event: {
    source_key: string;
    group_id: string | null;
    payer_id: string | null;
    payer_name: string | null;
    person_name: string | null;
    group_name: string | null;
  } | null;
};
export default async function TransactionsPage({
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
            "/transactions?" +
              new URLSearchParams(
                Object.entries(query).filter(
                  (e): e is [string, string] => typeof e[1] === "string",
                ),
              ),
          )}
        />
      }
    >
      <TransactionsPageContent searchParams={Promise.resolve(query)} />
    </Suspense>
  );
}
async function TransactionsPageContent({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  const query = await searchParams,
    { data, range, filter, page, context, options, detailResult } =
      await stashData(query, "ledger");
  const { people, groups } = options;
  if (page > 0 && query.ledger !== data.ledger_tag) {
    const p = new URLSearchParams(
      Object.entries(query).filter(
        (e): e is [string, string] => typeof e[1] === "string",
      ),
    );
    p.delete("page");
    p.delete("ledger");
    p.delete("detail");
    p.set("changed", "true");
    redirect("/transactions?" + p);
  }
  const id = z.uuid().safeParse(query.detail).data;
  let detail: Detail | null = null,
    detailError = false;
  if (id) {
    const result = detailResult!;
    if (result.error) detailError = true;
    else {
      detail = result.data as Detail;
      detail.entry = entrySchema.parse(detail.entry);
    }
  }
  const pageLink = (next: number) => {
    const p = new URLSearchParams(
      Object.entries(query).filter(
        (e): e is [string, string] => typeof e[1] === "string",
      ),
    );
    p.set("page", String(next));
    if (data.ledger_tag) p.set("ledger", data.ledger_tag);
    p.delete("detail");
    return "/transactions?" + p.toString();
  };
  const settlement =
    detail?.entry.kind === "shared" && !detail.entry.voided
      ? sharedStatus(detail.obligations)
      : null;
  return (
    <main className="stack">
      {query.changed === "true" && (
        <p className="notice" role="status">
          The ledger changed. Results restarted at the first page so no
          transactions are skipped between pages.
        </p>
      )}
      <details className="card transaction-filter-panel">
        <summary>
          Filters · {range.label} · {filter.type} · {filter.status}
          {filter.q ? " · " + filter.q : ""}
        </summary>
        <QueryForm
          action="/transactions"
          key={JSON.stringify({ range, filter })}
          className="transaction-filters"
        >
          <div className="filter-grid">
            <label>
              Period
              <select name="period" defaultValue={range.period}>
                <option value="month">Month</option>
                <option value="day">Day</option>
                <option value="week">Week (Monday–Sunday)</option>
                <option value="year">Year</option>
                <option value="alltime">All time · through today (IST)</option>
                <option value="custom">Custom inclusive range</option>
              </select>
            </label>
            <label>
              Month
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
              Type
              <select name="type" defaultValue={filter.type}>
                {[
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
                ].map((type) => (
                  <option key={type} value={type}>
                    {type[0].toUpperCase() + type.slice(1)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Category
              <select name="category" defaultValue={filter.category ?? ""}>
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
              value={filter.person}
              options={people}
            />
            <DirectorySelect
              kind="groups"
              name="group"
              value={filter.group}
              options={groups}
            />
            <label>
              <input
                type="checkbox"
                name="unassigned"
                value="true"
                defaultChecked={query.unassigned === "true"}
              />
              Only unassigned allocations (clear Group)
            </label>
            <label>
              Status
              <select name="status" defaultValue={filter.status}>
                <option value="active">Active</option>
                <option value="all">Include voided history</option>
                <option value="voided">Voided only</option>
              </select>
            </label>
            <Search value={filter.q} />
          </div>
          <div className="button-row">
            <Button type="submit">Apply filters</Button>
            <Link href="/transactions" className="secondary">
              Clear filters
            </Link>
          </div>
        </QueryForm>
      </details>
      <div className="history-layout">
        <section className="card">
          <header className="section-heading">
            <div>
              <h2>Transactions</h2>
              <small>
                {range.label} · {data.total} results
              </small>
            </div>
            <div>
              <small>Personal spending</small>
              <strong>
                <Money value={data.personal_paise} />
              </strong>
            </div>
          </header>
          <Transactions
            entries={data.entries}
            today={range.today}
            daily={data.daily}
            filters={Object.fromEntries(
              Object.entries(query).filter(
                (e): e is [string, string] => typeof e[1] === "string",
              ),
            )}
          />
          <nav className="pagination" aria-label="Transaction pages">
            {page > 0 && <Link href={pageLink(page - 1)}>← Previous page</Link>}
            {data.total > (page + 1) * 25 && (
              <Link href={pageLink(page + 1)}>Next page →</Link>
            )}
          </nav>
        </section>
        {detailError && (
          <section className="card" role="alert">
            Transaction unavailable. Reload the list and select its current
            entry.
          </section>
        )}
        {detail && (
          <section
            key={detail.entry.id + ":" + detail.entry.version}
            className="card transaction-detail"
            aria-labelledby="detail-title"
          >
            <header className="section-heading">
              <h2 id="detail-title">Transaction details</h2>
              <Link href={pageLink(page)} className="text-link">
                Close
              </Link>
            </header>
            <span className="badge">
              {transactionNames[detail.entry.kind]} ·{" "}
              {detail.entry.voided ? "Voided" : "Active"} · v
              {detail.entry.version}
            </span>
            <h3 className="detail-description">{detail.entry.description}</h3>
            <div className="amount-large">
              <Money value={detail.entry.amount_paise} />
            </div>
            <p className="muted">
              {detail.entry.occurred_on} ·{" "}
              {context.categories.find(
                (c) => c.id === detail!.entry.category_id,
              )?.name ??
                detail.entry.category ??
                transactionNames[detail.entry.kind]}
            </p>
            {detail.entry.category &&
              context.categories.find((c) => c.id === detail!.entry.category_id)
                ?.name !== detail.entry.category && (
                <p className="muted">
                  Recorded category: {detail.entry.category}
                </p>
              )}
            {detail.entry.note && (
              <p className="preserve-note">{detail.entry.note}</p>
            )}
            {detail.entry.coverage && <p>Coverage: {detail.entry.coverage}</p>}
            {settlement && (
              <section
                className="shared-settlement-summary"
                aria-label="Shared settlement status"
              >
                <strong>{settlement.label}</strong>
                <p>
                  Still owed to you: <Money value={settlement.receivable} /> ·
                  You still owe: <Money value={settlement.payable} />
                </p>
                <small>
                  Only your tracked balances; other participants’ debts to each
                  other are excluded.
                </small>
              </section>
            )}
            <dl className="detail-values">
              {detail.event?.payer_name && (
                <div>
                  <dt>Paid by</dt>
                  <dd>{detail.event.payer_name}</dd>
                </div>
              )}
              {detail.event?.person_name && detail.entry.kind !== "shared" && (
                <div>
                  <dt>Counterparty</dt>
                  <dd>{detail.event.person_name}</dd>
                </div>
              )}
              {detail.event?.group_name && (
                <div>
                  <dt>Group</dt>
                  <dd>{detail.event.group_name}</dd>
                </div>
              )}
              <div>
                <dt>Your spending</dt>
                <dd>
                  <Money value={detail.entry.personal_paise} />
                </dd>
              </div>
              <div>
                <dt>Cash movement</dt>
                <dd>
                  <Money
                    className={
                      BigInt(detail.entry.cash_paise) > 0n
                        ? "financial-incoming"
                        : BigInt(detail.entry.cash_paise) < 0n
                          ? "financial-outgoing"
                          : ""
                    }
                    value={detail.entry.cash_paise}
                  />
                </dd>
              </div>
            </dl>
            {detail.shares.length > 0 && (
              <>
                <h3>Participant shares</h3>
                <ul className="data-list">
                  {detail.shares.map((s, i) => (
                    <li key={i}>
                      <span>{s.name_snapshot}</span>
                      <Money value={s.paise} />
                    </li>
                  ))}
                </ul>
              </>
            )}
            {detail.obligations.length > 0 && (
              <>
                <h3>Related obligations</h3>
                <ul className="data-list">
                  {detail.obligations.map((o) => (
                    <li key={o.id}>
                      <span>
                        {detail.shares.find((s) => s.person_id === o.person_id)
                          ?.name_snapshot ?? "Contact"}{" "}
                        ·{" "}
                        {o.direction === "receivable"
                          ? "You are owed"
                          : "You owe"}
                      </span>
                      <Money value={o.remaining_paise} />
                    </li>
                  ))}
                </ul>
              </>
            )}
            {detail.allocations.length > 0 && (
              <>
                <h3>Explicit allocations</h3>
                <ul className="data-list">
                  {detail.allocations.map((a) => (
                    <li key={a.obligation_id}>
                      <span>{a.obligation_description}</span>
                      <Money value={a.paise} />
                    </li>
                  ))}
                </ul>
              </>
            )}
            {!detail.entry.voided && detail.entry.kind === "personal" && (
              <details>
                <summary>Edit personal expense</summary>
                <PersonalForm
                  month={range.month}
                  today={range.today}
                  categories={context.categories}
                  row={detail.entry}
                />
              </details>
            )}
            {!detail.entry.voided && detail.entry.kind !== "personal" && (
              <>
                {detail.entry.kind === "shared" && (
                  <details className="shared-metadata-editor">
                    <summary>Edit shared expense details</summary>
                    <p className="muted">
                      Update labels and the reporting date. Amounts, participant
                      shares and repayments stay the same.
                    </p>
                    <RetainedForm action={savePhase2Inline}>
                      <input type="hidden" name="op" value="shared_metadata" />
                      <input type="hidden" name="id" value={detail.entry.id} />
                      <input
                        type="hidden"
                        name="version"
                        value={detail.entry.version}
                      />
                      <label>
                        Description
                        <input
                          name="description"
                          required
                          maxLength={200}
                          defaultValue={detail.entry.description}
                        />
                      </label>
                      <label>
                        Category
                        <select
                          name="category_id"
                          defaultValue={detail.entry.category_id ?? ""}
                          required
                        >
                          {context.categories
                            .filter(
                              (c) =>
                                !c.archived ||
                                c.id === detail.entry.category_id,
                            )
                            .map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                                {c.archived ? " (archived; retained)" : ""}
                              </option>
                            ))}
                        </select>
                      </label>
                      <label>
                        Date
                        <input
                          name="date"
                          type="date"
                          min="0001-01-01"
                          max="9999-12-31"
                          required
                          defaultValue={detail.entry.occurred_on}
                        />
                      </label>
                      <label>
                        Coverage (optional)
                        <input
                          name="coverage"
                          maxLength={120}
                          defaultValue={detail.entry.coverage ?? ""}
                          placeholder="For example, December household supplies"
                        />
                      </label>
                      <NoteField value={detail.entry.note} />
                      <Button type="submit">Save shared details</Button>
                    </RetainedForm>
                  </details>
                )}
                <details>
                  <summary>Edit note</summary>
                  <RetainedForm action={savePhase2Inline}>
                    <input type="hidden" name="op" value="note" />
                    <input type="hidden" name="id" value={detail.entry.id} />
                    <input
                      type="hidden"
                      name="version"
                      value={detail.entry.version}
                    />
                    <NoteField value={detail.entry.note} />
                    <Button type="submit">Save note</Button>
                  </RetainedForm>
                </details>
                {detail.entry.kind === "shared" && (
                  <Link
                    href={`/people?edit=${detail.entry.id}#split`}
                    className="secondary"
                  >
                    Review financial changes
                  </Link>
                )}
              </>
            )}
            {!detail.entry.voided && (
              <details id="void-transaction" open={query.undo === "1"}>
                <summary className="pay">Void this transaction</summary>
                <p>
                  This reverses its financial effect and keeps the history.
                  Reverse linked settlements first. This cannot be undone
                  automatically.
                </p>
                <form
                  action={
                    detail.entry.kind === "personal" ? saveExpense : savePhase2
                  }
                >
                  <input type="hidden" name="month" value={range.month} />
                  <input type="hidden" name="id" value={detail.entry.id} />
                  <input
                    type="hidden"
                    name="version"
                    value={detail.entry.version}
                  />
                  <input type="hidden" name="op" value="void" />
                  <Button
                    type="submit"
                    name="action"
                    value="void"
                    variant="destructive"
                  >
                    Confirm void
                  </Button>
                </form>
              </details>
            )}
            <details>
              <summary>Revision history</summary>
              {detail.revisions.length ? (
                <ol className="revision-list">
                  {detail.revisions.map((r) => (
                    <li key={r.version}>
                      <strong>
                        v{r.version} · {r.action}
                      </strong>
                      <span>
                        {r.description} · {r.occurred_on} · {r.category}
                      </span>
                      <Money value={r.paise} />
                      {r.note && <p>{r.note}</p>}
                    </li>
                  ))}
                </ol>
              ) : (
                <p>
                  Financial corrections use linked replacement and reversal
                  records.
                </p>
              )}
              {detail.entry.replaces_id && (
                <Link
                  href={`/transactions?month=${range.month}&status=all&detail=${detail.entry.replaces_id}`}
                >
                  View replaced source
                </Link>
              )}
              {detail.notes.map((n) => (
                <div key={n.version} className="revision-item">
                  <strong>
                    {n.description ? "Shared details" : "Note"} v{n.version}
                  </strong>
                  {n.description && (
                    <p>
                      {n.description} · {n.occurred_on} · {n.category}
                      {n.coverage ? " · " + n.coverage : ""}
                    </p>
                  )}
                  <p>Note: {n.note ?? "(cleared)"}</p>
                </div>
              ))}
            </details>
            <details>
              <summary>Record identity</summary>
              <p className="record-id">{detail.entry.id}</p>
              <small>
                Source:{" "}
                {detail.event?.source_key.startsWith("telegram") ||
                detail.event?.source_key.startsWith("tg")
                  ? "Telegram"
                  : "Dashboard / imported source"}
              </small>
            </details>
          </section>
        )}
      </div>
    </main>
  );
}
