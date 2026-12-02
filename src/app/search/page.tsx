import Link from "@/components/stash/pending-link";
import { QueryForm } from "@/components/stash/query-form";
import { Search, Users } from "lucide-react";
import { ownerSession } from "@/lib/supabase/server";
import { phase2Enabled } from "@/server/phase2";
import { entrySchema, transactionNames, type Query } from "@/domain/stash";
import { Money } from "@/components/stash/preferences";
import { CategoryIcon } from "@/components/stash/category-icon";
export default async function GlobalSearch({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  const { db, owner } = await ownerSession(),
    query = await searchParams,
    q = typeof query.q === "string" ? query.q.trim().slice(0, 80) : "";
  const shared = phase2Enabled();
  const [history, people, groups] = q
    ? await Promise.all([
        db.rpc("phase25_history", {
          p_owner: owner,
          p_search: q,
          p_limit: 10,
          p_kind: shared ? null : "personal",
        }),
        shared
          ? db.rpc("phase26_people", {
              p_owner: owner,
              p_query: q,
              p_limit: 20,
              p_archived: true,
            })
          : null,
        shared
          ? db.rpc("phase25_directory", {
              p_owner: owner,
              p_kind: "groups",
              p_query: q,
              p_limit: 20,
              p_archived: true,
            })
          : null,
      ])
    : [null, null, null];
  if (history?.error || people?.error || groups?.error)
    throw Error("Search unavailable");
  const entries = history?.data
    ? entrySchema.array().parse(history.data.entries)
    : [];
  return (
    <main className="stack">
      <section className="card">
        <h2>Search your Stash</h2>
        <p className="muted">
          Deterministic owner-only search. No AI requests.
        </p>
        <QueryForm key={q} action="/search" className="global-search-form">
          <label>
            Transactions, people or groups
            <input
              name="q"
              type="search"
              defaultValue={q}
              maxLength={80}
              required
              autoFocus
            />
          </label>
          <button type="submit" className="primary">
            <Search size={18} />
            Search
          </button>
        </QueryForm>
      </section>
      {q && (
        <>
          <section className="card">
            <header className="section-heading">
              <h2>Transactions</h2>
              <span className="badge">{history?.data.total ?? 0} matches</span>
            </header>
            <ul className="search-transactions">
              {entries.map((row) => (
                <li key={row.id}>
                  <Link
                    href={`/transactions?month=${row.occurred_on.slice(0, 7)}&detail=${row.id}`}
                    className="transaction-row"
                  >
                    <CategoryIcon name={row.category ?? "Other"} />
                    <span className="transaction-copy">
                      <strong>{row.description}</strong>
                      <small>
                        {row.occurred_on} ·{" "}
                        {row.category ?? transactionNames[row.kind]}
                        {row.kind==='shared'?' · Shared':''}
                      </small>
                    </span>
                    <strong>
                      <Money
                        value={
                          row.kind === "shared"
                            ? row.personal_paise
                            : row.amount_paise
                        }
                      />
                    </strong>
                  </Link>
                </li>
              ))}
            </ul>
            {!entries.length && (
              <p className="empty">No matching descriptions or notes.</p>
            )}
            <Link
              className="text-link"
              href={"/transactions?q=" + encodeURIComponent(q)}
            >
              Open full history filters →
            </Link>
          </section>
          {shared && (
            <div className="export-grid">
              <section className="card">
                <h2>Contacts · {people?.data.total ?? 0}</h2>
                <ul className="people-mini">
                  {(people?.data.items ?? []).map(
                    (p: {
                      id: string;
                      display_name: string;
                      archived_at: string | null;
                    }) => (
                      <li key={p.id}>
                        <Link href={"/people?person=" + p.id}>
                          <span className="avatar">{p.display_name[0]}</span>
                          <span>
                            {p.display_name}
                            <small>
                              {p.archived_at
                                ? "Archived · history retained"
                                : "Open balances & activity"}
                            </small>
                          </span>
                        </Link>
                      </li>
                    ),
                  )}
                </ul>
                {!people?.data.items.length && (
                  <p className="empty">No matching names or aliases.</p>
                )}
                <Link
                  className="text-link"
                  href={"/people?tab=contacts&q=" + encodeURIComponent(q)}
                >
                  All matching contacts →
                </Link>
              </section>
              <section className="card">
                <h2>Groups · {groups?.data.total ?? 0}</h2>
                <ul className="people-mini">
                  {(groups?.data.items ?? []).map(
                    (g: { id: string; name: string }) => (
                      <li key={g.id}>
                        <Link href={"/people?group=" + g.id}>
                          <span className="category-icon">
                            <Users size={20} />
                          </span>
                          <span>{g.name}</span>
                        </Link>
                      </li>
                    ),
                  )}
                </ul>
                {!groups?.data.items.length && (
                  <p className="empty">No matching groups.</p>
                )}
                <Link
                  className="text-link"
                  href={"/people?q=" + encodeURIComponent(q)}
                >
                  All matching groups →
                </Link>
              </section>
            </div>
          )}
        </>
      )}
    </main>
  );
}
