import Link from "@/components/stash/pending-link";
import { ChevronRight, ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { dayLabel, transactionNames, type Entry } from "@/domain/stash";
import { Money } from "./preferences";
import { CategoryIcon } from "./category-icon";
import { TransactionMetadata } from "./transaction-metadata";
export function Transactions({
  entries,
  today,
  compact = false,
  daily = [],
  filters = {},
}: {
  entries: Entry[];
  today: string;
  compact?: boolean;
  daily?: { day: string; personal_paise: string }[];
  filters?: Record<string, string>;
}) {
  const groups = new Map<string, Entry[]>();
  for (const row of entries) {
    if (!groups.has(row.occurred_on)) groups.set(row.occurred_on, []);
    groups.get(row.occurred_on)!.push(row);
  }
  if (!entries.length)
    return (
      <div className="empty">
        <p>No matching transactions.</p>
        <p>Try another period or clear your filters.</p>
      </div>
    );
  return (
    <div className="transaction-list">
      {[...groups].map(([day, rows]) => (
        <section key={day} className="transaction-day">
          <div className="day-heading">
            <h3>
              {dayLabel(day, today)}
              <span>{day}</span>
            </h3>
            <strong title="Personal spending for this day across all matching results">
              <Money
                value={
                  daily.find((d) => d.day === day)?.personal_paise ??
                  rows.reduce(
                    (sum, row) => sum + BigInt(row.personal_paise),
                    0n,
                  )
                }
              />
            </strong>
          </div>
          <ul>
            {rows.slice(0, compact ? 6 : 25).map((row) => (
              <li key={row.id}>
                <Link
                  href={
                    "/transactions?" +
                    new URLSearchParams({
                      month: day.slice(0, 7),
                      ...filters,
                      detail: row.id,
                      ...(row.voided ? { status: "all" } : {}),
                    })
                  }
                  className={`transaction-row transaction-kind-${row.kind}`}
                >
                  {row.category ? (
                    <CategoryIcon
                      name={
                        row.builtin_key ?? row.current_category ?? row.category
                      }
                      icon={row.style_icon}
                      color={row.style_color}
                    />
                  ) : (
                    <span
                      className={`category-icon ${BigInt(row.cash_paise) > 0n ? "receive" : "pay"}`}
                    >
                      {BigInt(row.cash_paise) > 0n ? (
                        <ArrowDownLeft size={21} />
                      ) : (
                        <ArrowUpRight size={21} />
                      )}
                    </span>
                  )}
                  <div className="transaction-copy">
                    <strong>{row.description}</strong>
                    <TransactionMetadata
                      shared={row.kind === "shared"}
                      category={
                        row.current_category ??
                        row.category ??
                        transactionNames[row.kind]
                      }
                      group={row.group_name}
                      voided={row.voided}
                    />
                    {row.note && <p className="note-preview">{row.note}</p>}
                  </div>
                  <div className="transaction-amount">
                    <strong>
                      <Money
                        value={
                          row.group_allocated_paise ??
                          (row.kind === "shared"
                            ? row.personal_paise
                            : row.amount_paise)
                        }
                      />
                    </strong>
                    <small>
                      {row.group_allocated_paise
                        ? row.allocation_scope === "unassigned"
                          ? "Unassigned allocation"
                          : "Group allocation"
                        : row.kind === "shared"
                          ? "Your share"
                          : transactionNames[row.kind]}
                    </small>
                  </div>
                  <ChevronRight size={16} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
