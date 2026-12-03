import { Suspense } from "react";
import {
  DestinationSkeleton,
  destinationHeading,
} from "@/components/stash/destination-skeleton";
import { PeopleTabs } from "@/components/stash/people-tabs";
import { QueryForm } from "@/components/stash/query-form";
import Link from "@/components/stash/pending-link";
import { Avatar } from "@/components/stash/avatar";
import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronRight,
  Plus,
  Users,
} from "lucide-react";
import { ownerSession } from "@/lib/supabase/server";
import { phase2Enabled } from "@/server/phase2";

import { readSchema, stashRange, type Query } from "@/domain/stash";
import { Money } from "@/components/stash/preferences";
import { Transactions } from "@/components/stash/transactions";
import { CategoryIcon } from "@/components/stash/category-icon";
import { MonthPicker } from "@/components/stash/month-picker";
import {
  ContactManager,
  StyleForm,
  type PersonInfo,
} from "@/components/stash/people-managers";
import { GroupManager } from "@/components/stash/group-manager";
import { SubmitButton } from "@/components/stash/submit-button";
import { CategoryChart, DailyChart } from "@/components/stash/charts";
import { savePhase2Inline } from "./actions";
import { RetainedForm } from "@/components/stash/retained-form";

export const dynamic = "force-dynamic";
type Debt = {
  id: string;
  event_id: string;
  person_id: string;
  name: string;
  direction: string;
  description: string;
  remaining_paise: string;
  occurred_on: string;
};
type Group = {
  id: string;
  name: string;
  archived_at: string | null;
  style_icon: string | null;
  style_color: string | null;
  members: { id: string; name: string; archived: boolean }[];
  spending: string;
  personal_paise: string;
  debts: Debt[];
};
const messages: Record<string, string> = {
  saved: "Saved.",
  invalid: "Check the required fields and selected records.",
  failed: "Could not save. Check your connection and selected records.",
  linked: "Reverse linked settlements before changing their source.",
  stale: "This entry changed. Reload and review its current version.",
  allocation:
    "Check the payment direction and each explicit outstanding allocation.",
};

export default async function PeoplePage({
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
            "/people?" +
              new URLSearchParams(
                Object.entries(query).filter(
                  (e): e is [string, string] => typeof e[1] === "string",
                ),
              ),
          )}
        />
      }
    >
      <PeoplePageContent searchParams={Promise.resolve(query)} />
    </Suspense>
  );
}
async function PeoplePageContent({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  const { db, owner } = await ownerSession(),
    query = await searchParams;
  if (!phase2Enabled())
    return (
      <main className="card">
        <h2>People &amp; groups are paused</h2>
        <p>Existing financial history is retained.</p>
        <Link href="/">Return home</Link>
      </main>
    );
  const legacyEdit = z.uuid().safeParse(query.edit).data;
  const personId = z.uuid().safeParse(query.person).data,
    groupId = z.uuid().safeParse(query.group).data;
  const range = stashRange(query),
    tab =
      typeof query.tab === "string" &&
      ["contacts", "groups", "activity"].includes(query.tab)
        ? query.tab
        : groupId || query.new === "group"
          ? "groups"
          : "contacts";
  const q = typeof query.q === "string" ? query.q.trim().slice(0, 80) : "",
    page =
      typeof query.page === "string" && /^\d{1,4}$/u.test(query.page)
        ? Math.min(Number(query.page), 4000)
        : 0;
  const settled = query.settled !== "false",
    archived = query.archived === "true";
  const needsActivity = !!personId || !!groupId || tab === "activity";
  const needsContacts = !personId && !groupId && tab === "contacts";
  const needsGroups = !!groupId || (!personId && tab === "groups");
  const emptyDirectory = { data: { items: [], total: 0 }, error: null };
  const [
    directory,
    groupsResult,
    balances,
    reconcile,
    contactsForGroups,
    activity,
  ] = await Promise.all([
    needsContacts
      ? db.rpc("phase26_people", {
          p_owner: owner,
          p_query: q,
          p_settled: settled,
          p_archived: archived,
          p_limit: 20,
          p_offset: page * 20,
        })
      : emptyDirectory,
    needsGroups
      ? db.rpc("phase26_groups", {
          p_owner: owner,
          p_start: range.start,
          p_end: range.end,
          p_limit: 20,
          p_offset: groupId ? 0 : page * 20,
          p_group: groupId ?? null,
          p_query: groupId ? "" : q,
          p_archived: archived,
          p_settled: groupId || settled ? true : false,
        })
      : emptyDirectory,
    db.rpc("phase25_balances", { p_owner: owner, p_limit: 20 }),
    db.rpc("phase2_reconcile"),
    groupId || query.new === "group"
      ? db.rpc("phase25_directory", {
          p_owner: owner,
          p_kind: "people",
          p_limit: 20,
        })
      : emptyDirectory,
    needsActivity
      ? db.rpc("phase26_read", {
          p_owner: owner,
          p_start: range.start,
          p_end: range.end,
          p_filter: {
            ...(personId ? { person: personId } : {}),
            ...(groupId ? { group: groupId } : {}),
            ...(query.unassigned === "true" ? { unassigned: true } : {}),
            type:
              typeof query.type === "string" &&
              ["all", "expenses", "splits", "loans", "settlements"].includes(
                query.type,
              )
                ? query.type
                : "all",
          },
          p_limit: 25,
          p_offset: tab === "activity" ? page * 25 : 0,
        })
      : null,
  ]);
  if (
    [
      directory,
      groupsResult,
      balances,
      reconcile,
      contactsForGroups,
      activity,
    ].some((r) => r?.error)
  )
    throw Error("People records unavailable");
  const contacts = directory.data.items as PersonInfo[],
    groups = groupsResult.data.items as Group[],
    data = activity ? readSchema.parse(activity.data) : null,
    contactOptions = contactsForGroups.data.items as PersonInfo[];
  let selected: PersonInfo | null = null;
  let openDebts: { items: Debt[]; total: number } = { items: [], total: 0 };
  const debtPage =
    typeof query.debtPage === "string" && /^\d{1,4}$/u.test(query.debtPage)
      ? Number(query.debtPage)
      : 0;
  if (personId) {
    const [outstanding, person, aliases, balance] = await Promise.all([
      db.rpc("phase25_debts", {
        p_owner: owner,
        p_person: personId,
        p_limit: 20,
        p_offset: debtPage * 20,
      }),
      db
        .from("people")
        .select("id,display_name,is_saved,archived_at")
        .eq("owner_id", owner)
        .eq("id", personId)
        .maybeSingle(),
      db
        .from("person_aliases")
        .select("id,alias")
        .eq("owner_id", owner)
        .eq("person_id", personId)
        .order("alias"),
      db
        .from("phase2_balances")
        .select("receivable_paise,payable_paise")
        .eq("owner_id", owner)
        .eq("person_id", personId)
        .maybeSingle(),
    ]);
    if (outstanding.error || person.error || aliases.error || balance.error)
      throw Error("Contact detail unavailable");
    openDebts = outstanding.data;
    if (person.data)
      selected = {
        ...person.data,
        aliases: aliases.data,
        receivable_paise: balance.data?.receivable_paise ?? "0",
        payable_paise: balance.data?.payable_paise ?? "0",
      };
  }
  const group = groupId ? groups.find((g) => g.id === groupId) : undefined;
  if (group?.members.some((m) => !contactOptions.some((p) => p.id === m.id))) {
    const missing = await db
      .from("people")
      .select("id,display_name,is_saved,archived_at")
      .eq("owner_id", owner)
      .in(
        "id",
        group.members.map((m) => m.id),
      );
    if (missing.error) throw Error("Group members unavailable");
    for (const p of missing.data)
      if (!contactOptions.some((c) => c.id === p.id))
        contactOptions.push({
          ...p,
          receivable_paise: "0",
          payable_paise: "0",
        });
  }
  const link = (values: Record<string, string>) => {
    const params = new URLSearchParams({
      ...Object.fromEntries(
        Object.entries(query).filter(
          (e): e is [string, string] => typeof e[1] === "string",
        ),
      ),
      month: range.month,
      tab,
      ...(personId ? { person: personId } : {}),
      ...(groupId ? { group: groupId } : {}),
      q,
      settled: String(settled),
      archived: String(archived),
      ...(data?.ledger_tag ? { ledger: data.ledger_tag } : {}),
      ...values,
    });
    return "/people?" + params.toString();
  };
  if (tab === "activity" && page > 0 && query.ledger !== data?.ledger_tag) {
    const p = new URLSearchParams(
      Object.entries(query).filter(
        (e): e is [string, string] => typeof e[1] === "string",
      ),
    );
    p.delete("page");
    p.delete("ledger");
    p.set("changed", "true");
    redirect("/people?" + p);
  }
  const status =
    typeof query.status === "string" ? messages[query.status] : null;
  if (legacyEdit) redirect("/add?kind=shared&replaces=" + legacyEdit);
  return (
    <main
      key={[
        personId,
        groupId,
        query.new,
        personId || groupId
          ? JSON.stringify(
              Object.entries(query).sort(([a], [b]) => a.localeCompare(b)),
            )
          : "",
      ].join(":")}
      className="stack"
    >
      {query.changed === "true" && (
        <p className="notice" role="status">
          The ledger changed. Activity restarted at page one to prevent skipped
          transactions.
        </p>
      )}
      {status && (
        <p className="notice" role="status">
          {status}
        </p>
      )}
      <section className="people-hero">
        <div>
          <p className="eyebrow">CLEAR BALANCES, SIMPLE CONVERSATIONS</p>
          <h2>People &amp; groups</h2>
          <p>Balances across your full ledger. No money is moved.</p>
        </div>
        <div className="people-hero-balances">
          <div>
            <small>You are owed</small>
            <strong>
              <Money value={balances.data.receivable_paise} />
            </strong>
          </div>
          <div>
            <small>You owe</small>
            <strong>
              <Money value={balances.data.payable_paise} />
            </strong>
          </div>
          <div>
            <small>Net position · display only</small>
            <strong>
              <Money
                value={
                  BigInt(balances.data.receivable_paise) -
                  BigInt(balances.data.payable_paise)
                }
              />
            </strong>
          </div>
        </div>
      </section>
      <p
        className="reconciliation"
        role={reconcile.data === true ? "status" : "alert"}
      >
        {reconcile.data === true
          ? "Shared ledger reconciled."
          : "Ledger did not reconcile. Review transactions before making changes."}
      </p>
      <div className="people-toolbar">
        <PeopleTabs tab={tab} month={range.month} />
        <div className="button-row">
          <Link className="secondary" href="/people?tab=contacts&new=contact">
            <Plus size={17} />
            Contact
          </Link>
          <Link className="primary" href="/people?tab=groups&new=group">
            <Plus size={17} />
            Group
          </Link>
        </div>
      </div>
      {!personId && !groupId && tab !== "activity" && (
        <QueryForm
          key={[tab, q, settled, archived].join(":")}
          action="/people"
          className="card directory-filters"
        >
          <input type="hidden" name="tab" value={tab} />
          <label>
            Search {tab}
            <input
              name="q"
              defaultValue={q}
              maxLength={80}
              placeholder="Names or contact aliases"
            />
          </label>
          <label className="check-label">
            <input
              type="checkbox"
              name="settled"
              value="true"
              defaultChecked={settled}
            />
            Show settled
          </label>
          <input type="hidden" name="settled" value="false" />
          <label className="check-label">
            <input
              type="checkbox"
              name="archived"
              value="true"
              defaultChecked={archived}
            />
            Include archived
          </label>
          <SubmitButton variant="outline">Apply</SubmitButton>
        </QueryForm>
      )}
      {query.new === "contact" && (
        <section className="card personal-entry" id="new-contact">
          <header className="section-heading">
            <h2>Add contact</h2>
            <Link className="text-link" href="/people?tab=contacts">
              Cancel
            </Link>
          </header>
          <RetainedForm action={savePhase2Inline} className="stack">
            <input type="hidden" name="op" value="person" />
            <input type="hidden" name="id" value={randomUUID()} />
            <label>
              Name
              <input name="name" maxLength={80} required />
            </label>
            <label className="check-label">
              <input name="saved" type="checkbox" defaultChecked />
              Save to address book
            </label>
            <SubmitButton>Add person</SubmitButton>
          </RetainedForm>
        </section>
      )}
      {query.new === "group" && (
        <section className="card personal-entry">
          <header className="section-heading">
            <h2>Create reusable group</h2>
            <Link className="text-link" href="/people?tab=groups">
              Cancel
            </Link>
          </header>
          <GroupManager id={randomUUID()} people={contactOptions} />
        </section>
      )}
      {selected && (
        <section className="card contact-detail">
          <header className="section-heading">
            <div className="identity">
              <Avatar name={selected.display_name} />
              <div>
                <h2>{selected.display_name}</h2>
                <small>
                  {selected.archived_at
                    ? "Archived contact"
                    : selected.is_saved
                      ? "Saved contact"
                      : "One-time participant"}
                </small>
              </div>
            </div>
            <Link className="text-link" href="/people?tab=contacts">
              All contacts
            </Link>
          </header>
          <div className="balance-pair">
            <div className="receive">
              <small>Owes you</small>
              <strong>
                <Money value={selected.receivable_paise} />
              </strong>
            </div>
            <div className="pay">
              <small>You owe</small>
              <strong>
                <Money value={selected.payable_paise} />
              </strong>
            </div>
          </div>
          <div className="button-row detail-actions">
            {!selected.archived_at && (
              <>
                <Link
                  className="secondary"
                  href={`/add?kind=lend&person=${selected.id}`}
                >
                  <ArrowUpRight size={18} />
                  Lend
                </Link>
                <Link
                  className="secondary"
                  href={`/add?kind=borrow&person=${selected.id}`}
                >
                  <ArrowDownLeft size={18} />
                  Borrow
                </Link>
              </>
            )}
            <Link
              className="primary"
              href={`/add?kind=receive&person=${selected.id}`}
            >
              Settle up
            </Link>
          </div>
          <ContactManager person={selected} />
          <section className="stack">
            <h3>Open obligations · all dates</h3>
            <p className="muted">
              Separate amounts owed in each direction; not limited to this
              activity period.
            </p>
            {openDebts.items.length ? (
              <ul className="data-list">
                {openDebts.items.map((d) => (
                  <li key={d.id}>
                    <span>
                      <Link
                        href={
                          "/transactions?" +
                          new URLSearchParams({
                            period: "day",
                            day: d.occurred_on,
                            detail: d.event_id,
                          })
                        }
                      >
                        {d.description}
                      </Link>
                      <small>
                        {d.occurred_on} ·{" "}
                        {d.direction === "receivable" ? "Owes you" : "You owe"}
                      </small>
                    </span>
                    <Money value={d.remaining_paise} />
                  </li>
                ))}
              </ul>
            ) : (
              <p>No outstanding obligations.</p>
            )}
            <nav className="pagination" aria-label="Open obligation pages">
              {debtPage > 0 && (
                <Link href={link({ debtPage: String(debtPage - 1) })}>
                  ← Previous obligations
                </Link>
              )}
              {openDebts.total > (debtPage + 1) * 20 && (
                <Link href={link({ debtPage: String(debtPage + 1) })}>
                  More obligations →
                </Link>
              )}
            </nav>
          </section>
          <Link
            className="text-link"
            href={`/transactions?person=${selected.id}&period=custom&from=2000-01-01&to=${range.today}`}
          >
            Search this person’s complete transaction details →
          </Link>
        </section>
      )}
      {group && data && (
        <section className="card group-detail">
          <header className="section-heading">
            <div className="identity">
              <CategoryIcon
                name="house"
                icon={group.style_icon ?? "house"}
                color={group.style_color}
              />
              <div>
                <h2>{group.name}</h2>
                <small>
                  {group.members.length + 1} current members, including Me
                  {group.archived_at ? " · Archived" : ""}
                </small>
              </div>
            </div>
            <Link className="text-link" href="/people?tab=groups">
              All groups
            </Link>
          </header>
          <p className="member-names">
            Me
            {group.members.map(
              (m) => " · " + m.name + (m.archived ? " (archived)" : ""),
            )}
          </p>
          <div className="group-totals">
            <div>
              <small>Full bills · {range.month}</small>
              <strong>
                <Money value={group.spending} />
              </strong>
            </div>
            <div>
              <small>Your share · {range.month}</small>
              <strong>
                <Money value={group.personal_paise} />
              </strong>
            </div>
            <div>
              <small>Owed to you · all time</small>
              <strong className="receive">
                <Money
                  value={group.debts
                    .filter((d) => d.direction === "receivable")
                    .reduce((n, d) => n + BigInt(d.remaining_paise), 0n)}
                />
              </strong>
            </div>
            <div>
              <small>You owe · all time</small>
              <strong className="pay">
                <Money
                  value={group.debts
                    .filter((d) => d.direction === "payable")
                    .reduce((n, d) => n + BigInt(d.remaining_paise), 0n)}
                />
              </strong>
            </div>
          </div>
          <div className="button-row detail-actions">
            {!group.archived_at && (
              <Link
                className="primary"
                href={`/add?kind=shared&group=${group.id}`}
              >
                Add group expense
              </Link>
            )}
            <a className="secondary" href="#group-balances">
              Balances
            </a>
            <a className="secondary" href="#group-charts">
              Charts
            </a>
            <a className="secondary" href="#group-activity">
              Activity
            </a>
          </div>
          <h3 id="group-balances">Outstanding obligations</h3>
          <p className="muted">
            Only debts linked to this group’s bills, after their exact
            settlement allocations. Unrelated loans are excluded.
          </p>
          <ul className="data-list">
            {group.debts.map((d) => (
              <li key={d.id}>
                <span>
                  {d.name}
                  <small>
                    <Link
                      href={
                        "/transactions?" +
                        new URLSearchParams({
                          period: "day",
                          day: d.occurred_on,
                          detail: d.event_id,
                        })
                      }
                    >
                      {d.description}
                    </Link>{" "}
                    · {d.direction === "receivable" ? "Owes you" : "You owe"}
                  </small>
                </span>
                <strong>
                  <Money value={d.remaining_paise} />
                </strong>
                <Link
                  className="text-link"
                  href={`/add?kind=${d.direction === "receivable" ? "receive" : "repay"}&person=${d.person_id}`}
                >
                  Settle
                </Link>
              </li>
            ))}
          </ul>
          {!group.debts.length && (
            <p className="empty">All group balances are settled.</p>
          )}
          {!group.archived_at && (
            <details className="manage-panel">
              <summary>Manage group</summary>
              <GroupManager
                id={group.id}
                name={group.name}
                members={group.members.map((m) => m.id)}
                people={contactOptions}
              />
              <StyleForm
                kind="group"
                id={group.id}
                icon={group.style_icon}
                color={group.style_color}
              />
              <details>
                <summary>Archive group</summary>
                <p>History and outstanding balances are retained.</p>
                <RetainedForm action={savePhase2Inline}>
                  <input type="hidden" name="op" value="group_archive" />
                  <input type="hidden" name="id" value={group.id} />
                  <SubmitButton variant="destructive">
                    Archive group
                  </SubmitButton>
                </RetainedForm>
              </details>
            </details>
          )}
          <div id="group-charts" className="group-charts">
            <section>
              <h3>Personal share by category</h3>
              <CategoryChart
                categories={data.categories}
                total={data.personal_paise}
                month={range.month}
                transactionParams={{
                  period: "custom",
                  from: range.start,
                  to:
                    data.end === range.end
                      ? new Date(Date.parse(range.end) - 86400000)
                          .toISOString()
                          .slice(0, 10)
                      : range.today,
                  group: group.id,
                }}
              />
            </section>
            <section>
              <h3>Personal share by day</h3>
              <DailyChart data={data} filters={{ group: group.id }} />
            </section>
          </div>
        </section>
      )}
      {!personId && !groupId && tab === "contacts" && (
        <section className="directory-grid">
          {contacts.map((p) => (
            <Link
              key={p.id}
              className="card directory-card"
              href={"/people?person=" + p.id}
            >
              <Avatar name={p.display_name} />
              <div>
                <h3>{p.display_name}</h3>
                <small>
                  {p.archived_at
                    ? "Archived · existing debts"
                    : p.is_saved
                      ? "Saved contact"
                      : "One-time participant"}
                </small>
                <div className="contact-amounts">
                  <span className="receive">
                    Owed <Money value={p.receivable_paise} />
                  </span>
                  <span className="pay">
                    Owe <Money value={p.payable_paise} />
                  </span>
                </div>
              </div>
              <ChevronRight size={18} />
            </Link>
          ))}
        </section>
      )}
      {!personId && !groupId && tab === "groups" && (
        <section className="directory-grid">
          {groups.map((g) => (
            <Link
              key={g.id}
              className="card directory-card"
              href={"/people?group=" + g.id}
            >
              <CategoryIcon
                name="house"
                icon={g.style_icon ?? "house"}
                color={g.style_color}
              />
              <div>
                <h3>{g.name}</h3>
                <small>
                  {g.members.length + 1} members
                  {g.archived_at ? " · Archived" : ""}
                </small>
                <span>
                  Your share · {range.month}{" "}
                  <strong>
                    <Money value={g.personal_paise} />
                  </strong>
                </span>
              </div>
              <ChevronRight size={18} />
            </Link>
          ))}
          <Link
            className="card directory-card"
            href={link({ tab: "activity", unassigned: "true" })}
          >
            <span className="category-icon">
              <Users size={22} />
            </span>
            <div>
              <h3>Non-group expenses</h3>
              <small>Individual activity and unassigned records</small>
            </div>
            <ChevronRight size={18} />
          </Link>
        </section>
      )}
      {!personId &&
        !groupId &&
        tab !== "activity" &&
        !(tab === "groups" ? groups.length : contacts.length) && (
          <section className="card empty">
            <Users size={32} aria-hidden="true" />
            <h3>No matching {tab}</h3>
            <p>Add a contact or reusable group, or clear the search filters.</p>
          </section>
        )}
      {(personId || groupId || tab === "activity") && data && (
        <section className="card" id="group-activity">
          <header className="section-heading">
            <h2>
              {groupId
                ? "Group activity"
                : personId
                  ? "Contact activity"
                  : "Shared, personal & debt activity"}
            </h2>
            <MonthPicker
              month={range.month}
              action="/people"
              params={{
                tab: "activity",
                ...(personId ? { person: personId } : {}),
                ...(groupId ? { group: groupId } : {}),
              }}
            />
          </header>
          <p className="muted">
            {range.label}. Spending is your personal share. Balances above
            always include the whole ledger.
          </p>
          <QueryForm
            key={[range.start, range.end, query.type].join(":")}
            action="/people"
            className="filter-grid"
          >
            <input type="hidden" name="tab" value="activity" />
            {personId && (
              <input type="hidden" name="person" value={personId} />
            )}{" "}
            {groupId && <input type="hidden" name="group" value={groupId} />}{" "}
            {query.unassigned === "true" && (
              <input type="hidden" name="unassigned" value="true" />
            )}
            <label>
              Activity period
              <select name="period" defaultValue={range.period}>
                <option value="month">Month</option>
                <option value="custom">Custom dates</option>
              </select>
            </label>
            <label>
              Activity month
              <input type="month" name="month" defaultValue={range.month} />
            </label>
            <label>
              Activity from
              <input type="date" name="from" defaultValue={range.start} />
            </label>
            <label>
              Activity through
              <input
                type="date"
                name="to"
                defaultValue={new Date(Date.parse(range.end) - 86400000)
                  .toISOString()
                  .slice(0, 10)}
              />
            </label>
            <label>
              Activity type
              <select
                name="type"
                defaultValue={
                  typeof query.type === "string" ? query.type : "all"
                }
              >
                {["all", "expenses", "splits", "loans", "settlements"].map(
                  (t) => (
                    <option key={t}>{t}</option>
                  ),
                )}
              </select>
            </label>
            <button className="secondary" type="submit">
              Apply activity filters
            </button>
          </QueryForm>
          <Transactions
            entries={data.entries}
            daily={data.daily}
            today={range.today}
            filters={{
              period: "custom",
              from: range.start,
              to: new Date(Date.parse(range.end) - 86400000)
                .toISOString()
                .slice(0, 10),
              ...(personId ? { person: personId } : {}),
              ...(groupId ? { group: groupId } : {}),
              ...(typeof query.type === "string" ? { type: query.type } : {}),
              ...(query.unassigned === "true" ? { unassigned: "true" } : {}),
            }}
          />
          <nav className="pagination" aria-label="Activity pages">
            {page > 0 && (
              <Link href={link({ page: String(page - 1), tab: "activity" })}>
                ← Previous page
              </Link>
            )}
            {data.total > (page + 1) * 25 && (
              <Link href={link({ page: String(page + 1), tab: "activity" })}>
                Next page →
              </Link>
            )}
          </nav>
        </section>
      )}
      {!personId && !groupId && tab !== "activity" && (
        <nav className="pagination" aria-label="Directory pages">
          {page > 0 && (
            <Link href={link({ page: String(page - 1) })}>← Previous page</Link>
          )}
          {(tab === "contacts"
            ? directory.data.total
            : groupsResult.data.total) >
            (page + 1) * 20 && (
            <Link href={link({ page: String(page + 1) })}>Next page →</Link>
          )}
        </nav>
      )}
    </main>
  );
}
