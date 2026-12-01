"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { X, Plus, Check, ArrowLeft } from "lucide-react";
import { submitStash } from "@/app/add/actions";
import { allocateShares, splitValue, type SplitMethod } from "@/domain/splits";
import { parsePaise } from "@/domain/money";
import { shiftCalendarDay } from "@/domain/reporting";
import {
  inferCategory,
  normalizeLabel,
  type CategoryContext,
} from "@/domain/categories";
import type { WebKind, WebState } from "@/domain/web-entry";
import { Money, usePreferences } from "./preferences";
import { CategoryIcon } from "./category-icon";
import { useDiscardGuard } from "./use-discard-guard";

export type ComposerPerson = {
  id: string;
  display_name: string;
  archived_at: string | null;
  is_saved: boolean;
  receivable_paise: string;
  payable_paise: string;
};
export type ComposerGroup = {
  id: string;
  name: string;
  archived_at?: string | null;
  members: { id: string; name: string; archived: boolean }[];
};
export type ComposerDebt = {
  id: string;
  description: string;
  occurred_on: string;
  direction: string;
  remaining_paise: string;
};
export type ComposerOriginal = {
  id: string;
  version: number;
  description: string;
  amount: string;
  date: string;
  category_id: string;
  note: string | null;
  payer: string;
  group: string;
  shares: { id: string; amount: string }[];
};
const titles: Record<WebKind, string> = {
  personal_add: "Add expense",
  shared: "Split expense",
  lend: "Lend money",
  borrow: "Borrow money",
  receive: "Receive repayment",
  repay: "Pay repayment",
  net: "Explicit netting",
};

export function Composer({
  kind: initialKind,
  today,
  request: initialRequest,
  context,
  people: initialPeople,
  groups: initialGroups,
  initialPerson = "",
  initialGroup = "",
  debts: initialDebts = [],
  initialDebtTotal = initialDebts.length,
  original,
}: {
  kind: WebKind;
  today: string;
  request: string;
  context: CategoryContext;
  people: ComposerPerson[];
  groups: ComposerGroup[];
  initialPerson?: string;
  initialGroup?: string;
  debts?: ComposerDebt[];
  initialDebtTotal?: number;
  original?: ComposerOriginal;
}) {
  const router = useRouter(),
    modal = useRef<HTMLDialogElement>(null),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null),
    { hidden } = usePreferences();
  const [kind, setKind] = useState(initialKind),
    [request, setRequest] = useState(initialRequest),
    [state, setState] = useState<WebState>({ status: "editing" }),
    [busy, setBusy] = useState(false);
  const groups = initialGroups.map((g) =>
    g.id === state.dependencies?.group?.id
      ? {
          ...g,
          name: state.dependencies.group.name,
          archived_at: state.dependencies.group.archived,
          members: state.dependencies.group.members,
        }
      : g,
  );
  const [amount, setAmount] = useState(original?.amount ?? ""),
    [description, setDescription] = useState(original?.description ?? ""),
    [date, setDate] = useState(original?.date ?? today),
    [note, setNote] = useState(original?.note ?? ""),
    [coverage, setCoverage] = useState("");
  const [categorySearch, setCategorySearch] = useState("");
  const originalCategory = context.categories.find(
    (c) => c.id === original?.category_id && !c.archived,
  );
  const [category, setCategory] = useState(
      original
        ? (originalCategory?.id ?? "")
        : (context.categories.find((c) => c.name === "Other" && !c.archived)
            ?.id ?? ""),
    ),
    [categoryChosen, setCategoryChosen] = useState(Boolean(original));
  const initialMembers =
    groups
      .find((g) => g.id === initialGroup)
      ?.members.filter((m) => !m.archived) ?? [];
  const hydrateMembers = (
    members: ComposerGroup["members"],
  ): ComposerPerson[] =>
    members.map((m) => ({
      id: m.id,
      display_name: m.name,
      archived_at: m.archived ? "archived" : null,
      is_saved: true,
      receivable_paise: "0",
      payable_paise: "0",
    }));
  const [peopleState, setPeople] = useState(() => [
      ...new Map(
        [...initialPeople, ...hydrateMembers(initialMembers)].map((p) => [
          p.id,
          p,
        ]),
      ).values(),
    ]),
    [person, setPerson] = useState(initialPerson),
    [group, setGroup] = useState(original?.group ?? initialGroup),
    [chosen, setChosen] = useState(
      original?.shares.map((s) => s.id) ?? [
        "self",
        ...initialMembers.map((m) => m.id),
      ],
    ),
    [payer, setPayer] = useState(original?.payer ?? "self"),
    [method, setMethod] = useState<SplitMethod>(original ? "exact" : "equal");
  const people = peopleState.map((p) => {
    const fresh = state.dependencies?.people.find((d) => d.id === p.id);
    return fresh
      ? { ...p, display_name: fresh.name, archived_at: fresh.archived }
      : p;
  });
  const [ackGroupMembers, acknowledgeGroup] = useState(
    JSON.stringify(
      groups
        .find((g) => g.id === (original?.group ?? initialGroup))
        ?.members.map((m) => m.id) ?? [],
    ),
  );
  const [shareInputs, setShareInputs] = useState<Record<string, string>>(
      Object.fromEntries(original?.shares.map((s) => [s.id, s.amount]) ?? []),
    ),
    [newPeople, setNewPeople] = useState<{ id: string; name: string }[]>([]),
    [newName, setNewName] = useState("");
  const [debts, setDebts] = useState(initialDebts),
    [debtTotal, setDebtTotal] = useState(initialDebtTotal),
    [allocations, setAllocations] = useState<Record<string, string>>({}),
    [search, setSearch] = useState(""),
    [directoryError, setDirectoryError] = useState(""),
    [directoryBusy, setDirectoryBusy] = useState(false),
    [directoryOffset, setDirectoryOffset] = useState(20),
    [directoryMore, setDirectoryMore] = useState(initialPeople.length === 20);
  const settlement = ["receive", "repay", "net"].includes(kind),
    review =
      state.status === "pending" ||
      (state.status === "error" && Boolean(state.token));
  const dirty = Boolean(
    amount || description || note || newPeople.length || review,
  );
  useDiscardGuard(
    dirty && state.status !== "saved" && state.status !== "cancelled",
  );
  useEffect(() => {
    const node = modal.current;
    node?.showModal();
    return () => {
      node?.close();
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);
  const participants = [
    { id: "self", name: "Me" },
    ...people.map((p) => ({ id: p.id, name: p.display_name })),
    ...newPeople,
  ];
  const selected = chosen.flatMap((id) => {
    const p = participants.find((p) => p.id === id);
    return p ? [p] : [];
  });
  const personRow = people.find((p) => p.id === person),
    reviewBalance = review
      ? state.balances?.find((b) => b.id === person)
      : undefined,
    receivable = BigInt(
      reviewBalance?.receivable ?? personRow?.receivable_paise ?? "0",
    ),
    payable = BigInt(reviewBalance?.payable ?? personRow?.payable_paise ?? "0");
  let parsed = 0n,
    shares: bigint[] | null = null,
    warning = "",
    receiveTotal = 0n,
    payTotal = 0n;
  try {
    if (!settlement) {
      parsed = parsePaise(amount);
      if (kind === "shared") {
        if (
          chosen.length < 2 ||
          !chosen.includes("self") ||
          !chosen.includes(payer)
        )
          throw Error(
            "Include Me and a payer among at least two participants.",
          );
        if (selected.length !== chosen.length)
          throw Error(
            "Some participant names are unavailable. Reload before reviewing this split.",
          );
        if (people.some((p) => p.archived_at && chosen.includes(p.id)))
          throw Error(
            "Remove archived participants or choose active replacements. Historical records are preserved.",
          );
        const currentGroup = groups.find((g) => g.id === group);
        if (group && (!currentGroup || currentGroup.archived_at))
          throw Error(
            "The previous group is unavailable. Explicitly choose an active group or Individual participants.",
          );
        if (
          currentGroup &&
          ackGroupMembers !==
            JSON.stringify(currentGroup.members.map((m) => m.id))
        )
          throw Error(
            "Group membership changed. Refresh the selected group participants before reviewing again.",
          );
        shares = allocateShares(
          parsed,
          method,
          chosen.map((id) => splitValue(method, shareInputs[id] ?? "")),
        );
      }
    } else {
      const selectedDebts = debts.filter((d) => allocations[d.id]?.trim());
      if (!person || !selectedDebts.length)
        throw Error("Choose a person and enter explicit allocations.");
      for (const debt of selectedDebts) {
        const n = parsePaise(allocations[debt.id]);
        if (n > BigInt(debt.remaining_paise))
          throw Error("An allocation exceeds the outstanding debt.");
        if (debt.direction === "receivable") receiveTotal += n;
        else payTotal += n;
      }
      if (
        (kind === "receive" && payTotal > 0n) ||
        (kind === "repay" && receiveTotal > 0n)
      )
        throw Error("Select debts in the chosen payment direction.");
      if (kind === "net" && (receiveTotal !== payTotal || !receiveTotal))
        throw Error(
          "Netting requires equal positive allocations in both directions for this person.",
        );
    }
  } catch (e) {
    warning = e instanceof Error ? e.message : "Check the amounts.";
  }
  const meShare = shares?.[chosen.indexOf("self")] ?? 0n;
  const eligible = debts.filter(
    (d) =>
      kind === "net" ||
      d.direction === (kind === "receive" ? "receivable" : "payable"),
  );
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const native = event.nativeEvent as SubmitEvent,
      form = new FormData(
        event.currentTarget,
        native.submitter as HTMLButtonElement | null,
      );
    setBusy(true);
    try {
      const next = await submitStash(state, form);
      setState((previous) => ({ ...previous, ...next }));
      if (next.status === "saved") router.refresh();
    } catch {
      setState((previous) => ({
        ...previous,
        status: "error",
        message:
          "Connection interrupted. Your input and request identity are retained. Check the ledger before retrying.",
      }));
    } finally {
      setBusy(false);
    }
  }
  async function cancelCurrent() {
    setBusy(true);
    try {
      const form = new FormData();
      form.set("intent", "cancel");
      form.set("token", state.token!);
      form.set("kind", kind);
      return await submitStash(state, form);
    } catch {
      return {
        ...state,
        status: "error" as const,
        message:
          "Could not reach the server to cancel. Your draft and input are retained. Check the connection and retry.",
      };
    } finally {
      setBusy(false);
    }
  }
  async function close() {
    if (busy) return;
    if (
      dirty &&
      state.status !== "saved" &&
      state.status !== "cancelled" &&
      !window.confirm("Discard this unsaved transaction?")
    )
      return;
    if (
      state.token &&
      state.status !== "saved" &&
      state.status !== "cancelled"
    ) {
      const next = await cancelCurrent();
      if (
        next.status !== "cancelled" &&
        next.status !== "expired" &&
        next.status !== "closed" &&
        next.status !== "stale"
      ) {
        setState(next);
        return;
      }
    }
    modal.current?.close();
    router.push("/");
  }
  async function editDraft() {
    if (state.token) {
      const next = await cancelCurrent();
      if (next.status === "saved") {
        setState(next);
        return;
      }
      if (next.status === "error") {
        setState({ ...state, ...next });
        return;
      }
    }
    setState({ status: "editing", dependencies: state.dependencies });
    setRequest(crypto.randomUUID());
  }
  function selectGroup(id: string) {
    setGroup(id);
    const g = groups.find((g) => g.id === id);
    if (g) {
      const active = g.members.filter((m) => !m.archived);
      setPeople((old) => [
        ...new Map(
          [...old, ...hydrateMembers(active)].map((p) => [p.id, p]),
        ).values(),
      ]);
      setChosen(["self", ...active.map((m) => m.id)]);
      acknowledgeGroup(JSON.stringify(g.members.map((m) => m.id)));
    }
  }
  async function loadDirectory(query: string, offset = 0) {
    setDirectoryBusy(true);
    setDirectoryError("");
    try {
      const r = await fetch(
        "/api/stash/directory?" +
          new URLSearchParams({
            kind: "people",
            q: query,
            offset: String(offset),
            archived: String(settlement),
          }),
        { cache: "no-store" },
      );
      if (!r.ok) throw Error();
      const result = await r.json();
      setPeople((old) => [
        ...new Map([...old, ...result.items].map((p) => [p.id, p])).values(),
      ]);
      setDirectoryOffset(offset + 20);
      setDirectoryMore(result.total > offset + 20);
    } catch {
      setDirectoryError(
        "Contacts unavailable. Retry the search; no data was changed.",
      );
    } finally {
      setDirectoryBusy(false);
    }
  }
  async function selectPerson(id: string) {
    setPerson(id);
    setAllocations({});
    if (!settlement) return;
    setDirectoryBusy(true);
    setDirectoryError("");
    try {
      const r = await fetch(
        "/api/stash/directory?" +
          new URLSearchParams({ kind: "debts", person: id }),
        { cache: "no-store" },
      );
      if (!r.ok) throw Error();
      const result = await r.json();
      setDebts(result.items);
      setDebtTotal(result.total);
    } catch {
      setDebts([]);
      setDirectoryError(
        "Outstanding debts unavailable. Retry before recording a payment.",
      );
    } finally {
      setDirectoryBusy(false);
    }
  }
  async function moreDebts() {
    setDirectoryBusy(true);
    try {
      const r = await fetch(
        "/api/stash/directory?" +
          new URLSearchParams({
            kind: "debts",
            person,
            offset: String(debts.length),
          }),
        { cache: "no-store" },
      );
      if (!r.ok) throw Error();
      const result = await r.json();
      setDebts((old) => [
        ...new Map([...old, ...result.items].map((d) => [d.id, d])).values(),
      ]);
      setDebtTotal(result.total);
    } catch {
      setDirectoryError(
        "Could not load additional obligations. Existing allocations are retained.",
      );
    } finally {
      setDirectoryBusy(false);
    }
  }
  function addOneTime() {
    const name = newName.trim();
    if (!name || [...name].length > 80) return;
    if (
      participants.some((p) => normalizeLabel(p.name) === normalizeLabel(name))
    ) {
      setDirectoryError(
        "A name already matches. Choose the existing person explicitly.",
      );
      return;
    }
    const id = crypto.randomUUID();
    setNewPeople([...newPeople, { id, name }]);
    setChosen([...chosen, id]);
    setNewName("");
  }
  return (
    <dialog
      ref={modal}
      className="composer-dialog"
      aria-labelledby="composer-title"
      onCancel={(e) => {
        e.preventDefault();
        void close();
      }}
    >
      <header className="section-heading">
        <h2 id="composer-title">
          {original ? "Replace shared expense" : titles[kind]}
        </h2>
        <button
          type="button"
          className="icon-button"
          aria-label="Close transaction"
          onClick={() => void close()}
          disabled={busy}
        >
          <X />
        </button>
      </header>
      {hidden && (
        <p className="notice">
          Amounts you type stay visible in this editing form so you can check
          them. Saved summaries remain masked.
        </p>
      )}
      {state.status === "saved" ? (
        <section className="saved-state" role="status">
          <span className="success-orb">
            <Check size={30} />
          </span>
          <h3>Saved to your Stash</h3>
          <p>Your ledger confirmed this transaction.</p>
          <div className="button-row">
            <Link
              className="primary"
              href={`/transactions?month=${date.slice(0, 7)}&detail=${state.result?.id ?? state.result?.ids?.[0] ?? ""}`}
              onClick={() => modal.current?.close()}
            >
              View transaction
            </Link>
            <button className="secondary" onClick={() => void close()}>
              Done
            </button>
          </div>
        </section>
      ) : (
        <form onSubmit={submit}>
          <input type="hidden" name="kind" value={kind} />
          <input type="hidden" name="request" value={request} />
          {state.token && (
            <input type="hidden" name="token" value={state.token} />
          )}
          <input
            type="hidden"
            name="expected"
            value={JSON.stringify({
              replacement: original
                ? { id: original.id, version: original.version }
                : null,
              people: people
                .filter((p) =>
                  kind === "shared" ? chosen.includes(p.id) : p.id === person,
                )
                .map((p) => ({
                  id: p.id,
                  name: p.display_name,
                  archived: Boolean(p.archived_at),
                })),
              group: group
                ? {
                    id: group,
                    name: groups.find((g) => g.id === group)?.name ?? "",
                    members:
                      groups
                        .find((g) => g.id === group)
                        ?.members.map((m) => m.id) ?? [],
                  }
                : null,
            })}
          />
          {state.message && (
            <p className="notice" role="alert">
              {state.message}
            </p>
          )}
          {["cancelled", "expired", "stale", "closed"].includes(
            state.status,
          ) && (
            <div className="notice" role="status">
              {state.status === "stale"
                ? "The selected records changed. No transaction was saved. Refresh and review current balances."
                : "This draft is closed and cannot be saved."}
              <button
                type="button"
                onClick={() => void editDraft()}
                className="secondary"
              >
                Start a fresh review
              </button>
            </div>
          )}
          <fieldset disabled={busy || review} className="composer-fields">
            <legend className="sr-only">Transaction inputs</legend>
            {!settlement && (
              <label>
                Amount (₹)
                <input
                  name="amount"
                  inputMode="decimal"
                  className="amount-input"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  pattern="[0-9]{1,10}(\.[0-9]{1,2})?"
                  required
                />
              </label>
            )}
            <label>
              Description
              <input
                name="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                onBlur={() => {
                  if (!categoryChosen && kind === "personal_add") {
                    const suggestion = inferCategory(description, context);
                    if (suggestion) setCategory(suggestion.id);
                  }
                }}
                maxLength={200}
                placeholder={
                  settlement ? "e.g. Lunch repayment" : "e.g. Lunch, groceries"
                }
                required
              />
            </label>
            {(kind === "personal_add" || kind === "shared") && (
              <>
                <label>
                  Category
                  <select
                    name="category_id"
                    value={category}
                    onChange={(e) => {
                      setCategory(e.target.value);
                      setCategoryChosen(true);
                    }}
                    required
                  >
                    <option value="" disabled>
                      {original
                        ? "Previous category archived — choose an active category"
                        : "Choose a category"}
                    </option>
                    {context.categories
                      .filter((c) => !c.archived)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                </label>
                <div
                  className="category-chips"
                  aria-label="Quick category choice"
                >
                  {context.categories
                    .filter((c) => !c.archived)
                    .filter(
                      (c) =>
                        !categorySearch ||
                        normalizeLabel(c.name).includes(
                          normalizeLabel(categorySearch),
                        ),
                    )
                    .slice(0, categorySearch ? 20 : 8)
                    .map((c) => (
                      <button
                        type="button"
                        key={c.id}
                        className={category === c.id ? "chosen" : ""}
                        aria-pressed={category === c.id}
                        onClick={() => {
                          setCategory(c.id);
                          setCategoryChosen(true);
                        }}
                      >
                        <CategoryIcon name={c.name} />
                        <span>{c.name}</span>
                      </button>
                    ))}
                </div>
                <label className="category-find">
                  Find a category
                  <input
                    type="search"
                    value={categorySearch}
                    onChange={(e) => setCategorySearch(e.target.value)}
                    maxLength={80}
                    placeholder="Search all active categories"
                  />
                </label>
              </>
            )}
            {kind !== "personal_add" && (
              <>
                <label>
                  Find a contact
                  <input
                    type="search"
                    value={search}
                    maxLength={80}
                    placeholder="Search saved names and aliases"
                    onChange={(e) => {
                      const value = e.target.value;
                      setSearch(value);
                      if (timer.current) clearTimeout(timer.current);
                      timer.current = setTimeout(
                        () => void loadDirectory(value),
                        350,
                      );
                    }}
                  />
                </label>
                {directoryBusy && (
                  <p role="status" className="muted">
                    Loading contacts or debts…
                  </p>
                )}
                {directoryError && (
                  <p role="status" className="notice">
                    {directoryError}
                  </p>
                )}
                {directoryMore && (
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => void loadDirectory(search, directoryOffset)}
                  >
                    Load more contacts
                  </button>
                )}
              </>
            )}
            {kind === "shared" && (
              <>
                <input
                  type="hidden"
                  name="new_people"
                  value={JSON.stringify(
                    newPeople.filter((p) => chosen.includes(p.id)),
                  )}
                />
                <input
                  type="hidden"
                  name="replaces"
                  value={original?.id ?? ""}
                />
                <label>
                  Group (optional)
                  <select
                    name="group"
                    value={group}
                    onChange={(e) => selectGroup(e.target.value)}
                  >
                    {group && !groups.some((g) => g.id === group) && (
                      <option value={group} disabled>
                        Previous group unavailable — choose again
                      </option>
                    )}
                    <option value="">Individual participants</option>
                    {groups.map((g) => (
                      <option
                        key={g.id}
                        value={g.id}
                        disabled={Boolean(g.archived_at)}
                      >
                        {g.name}
                        {g.archived_at ? " (archived)" : ""}
                      </option>
                    ))}
                  </select>
                </label>
                {group && (
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => selectGroup(group)}
                  >
                    Refresh selected group participants
                  </button>
                )}
                <fieldset>
                  <legend>Participants · include Me and the payer</legend>
                  <div className="participant-grid">
                    {participants
                      .filter(
                        (p) =>
                          p.id === "self" ||
                          newPeople.some((n) => n.id === p.id) ||
                          !people.find((c) => c.id === p.id)?.archived_at ||
                          chosen.includes(p.id),
                      )
                      .map((p) => (
                        <label key={p.id}>
                          <input
                            type="checkbox"
                            value={p.id}
                            checked={chosen.includes(p.id)}
                            disabled={p.id === "self"}
                            onChange={(e) =>
                              setChosen(
                                e.target.checked
                                  ? [...chosen, p.id]
                                  : chosen.filter((id) => id !== p.id),
                              )
                            }
                          />
                          {p.name}
                        </label>
                      ))}
                  </div>
                  {chosen.map((id) => (
                    <input
                      key={id}
                      type="hidden"
                      name="participant"
                      value={id}
                    />
                  ))}
                </fieldset>
                <div className="one-time-entry">
                  <label>
                    One-time participant
                    <input
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      maxLength={80}
                      placeholder="Name — created only after Save"
                    />
                  </label>
                  <button
                    type="button"
                    className="secondary"
                    aria-label="Add one-time participant"
                    onClick={addOneTime}
                  >
                    <Plus size={19} />
                  </button>
                </div>
                <label>
                  Paid by
                  <select
                    name="payer"
                    value={payer}
                    onChange={(e) => setPayer(e.target.value)}
                  >
                    {selected.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Split method
                  <select
                    name="method"
                    value={method}
                    onChange={(e) => setMethod(e.target.value as SplitMethod)}
                  >
                    <option value="equal">Equal</option>
                    <option value="exact">Exact rupee amounts</option>
                    <option value="percent">Percentages (total 100%)</option>
                    <option value="weights">Positive integer weights</option>
                  </select>
                </label>
                <ul className="split-preview">
                  {selected.map((p, i) => (
                    <li key={p.id}>
                      <span>{p.name}</span>
                      {method !== "equal" && (
                        <label>
                          <span className="sr-only">
                            {p.name} {method} share
                          </span>
                          <input
                            name={"share_" + p.id}
                            inputMode={
                              method === "weights" ? "numeric" : "decimal"
                            }
                            value={shareInputs[p.id] ?? ""}
                            onChange={(e) =>
                              setShareInputs({
                                ...shareInputs,
                                [p.id]: e.target.value,
                              })
                            }
                            required
                          />
                        </label>
                      )}
                      {shares && (
                        <strong>
                          <Money value={shares[i]} />
                        </strong>
                      )}
                    </li>
                  ))}
                </ul>
                <small>
                  Extra paise go to the largest remainders; ties follow the
                  participant order above.
                </small>
              </>
            )}
            {(kind === "lend" || kind === "borrow" || settlement) && (
              <label>
                Person
                <select
                  name="person"
                  value={person}
                  onChange={(e) => void selectPerson(e.target.value)}
                  required
                >
                  <option value="" disabled>
                    Choose a person
                  </option>
                  {people
                    .filter((p) => settlement || !p.archived_at)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.display_name}
                        {p.archived_at ? " (archived · existing debts)" : ""}
                      </option>
                    ))}
                </select>
              </label>
            )}
            {settlement && (
              <>
                <div className="segmented" aria-label="Settlement direction">
                  {(["receive", "repay", "net"] as const).map((k) => (
                    <button
                      type="button"
                      key={k}
                      aria-pressed={kind === k}
                      onClick={() => {
                        setKind(k);
                        setAllocations({});
                      }}
                    >
                      {k === "receive"
                        ? "Receive"
                        : k === "repay"
                          ? "Pay"
                          : "Net"}
                    </button>
                  ))}
                </div>
                <p className="muted">
                  Enter each debt allocation explicitly. The tracker does not
                  move money or choose debts for you.
                </p>
                {!eligible.length && (
                  <p className="empty">
                    No eligible open obligations for this person/direction.
                  </p>
                )}
                <ul className="allocation-list">
                  {eligible.map((d) => (
                    <li key={d.id}>
                      <label>
                        {d.description}
                        <small>
                          {d.occurred_on} ·{" "}
                          {d.direction === "receivable"
                            ? "You are owed"
                            : "You owe"}{" "}
                          <Money value={d.remaining_paise} />
                        </small>
                        <input
                          name={"allocation_" + d.id}
                          value={allocations[d.id] ?? ""}
                          onChange={(e) =>
                            setAllocations({
                              ...allocations,
                              [d.id]: e.target.value,
                            })
                          }
                          inputMode="decimal"
                          placeholder="Allocate rupees (leave blank to skip)"
                        />
                      </label>
                    </li>
                  ))}
                </ul>
                {debtTotal > debts.length && (
                  <button
                    type="button"
                    className="secondary"
                    disabled={directoryBusy}
                    onClick={() => void moreDebts()}
                  >
                    Load more open obligations
                  </button>
                )}
              </>
            )}
            <label>
              Date
              <input
                name="date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </label>
            <div className="button-row">
              <button
                type="button"
                className="secondary"
                onClick={() => setDate(today)}
              >
                Today
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => setDate(shiftCalendarDay(today, -1))}
              >
                Yesterday
              </button>
            </div>
            <details
              className="optional-note"
              open={Boolean(note) || review || undefined}
            >
              <summary>Note {note ? "· added" : "(optional)"}</summary>
              <label>
                Note (optional)
                <textarea
                  name="note"
                  aria-label="Note (optional)"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={3}
                  aria-describedby="note-count"
                />
                <small id="note-count">{[...note].length}/500 characters</small>
              </label>
            </details>
            {kind === "personal_add" && (
              <label>
                Coverage (optional label)
                <input
                  name="coverage"
                  value={coverage}
                  onChange={(e) => setCoverage(e.target.value)}
                  maxLength={120}
                  placeholder="Does not schedule recurring payments"
                />
              </label>
            )}
          </fieldset>
          {!review && warning && (
            <p className="validation-message" role="status">
              {warning}
            </p>
          )}
          {review && (
            <section className="review-panel" aria-labelledby="review-title">
              <h3 id="review-title">
                {state.duplicates?.length
                  ? "Possible recent duplicate"
                  : "Review before saving"}
              </h3>
              <p>
                {description} · {date}
              </p>
              {state.duplicates?.map((d) => (
                <div key={d.id} className="duplicate-evidence">
                  <strong>
                    Existing: {d.description} · <Money value={d.paise} />
                  </strong>
                  <p>
                    {d.category} · {d.occurred_on}
                  </p>
                  <p>Existing note: {d.note ?? "(empty)"}</p>
                  <p>Incoming note: {note || "(empty)"}</p>
                </div>
              ))}
              <dl className="detail-values">
                <div>
                  <dt>Personal spending</dt>
                  <dd>
                    <Money
                      value={
                        kind === "personal_add"
                          ? parsed
                          : kind === "shared"
                            ? meShare
                            : 0n
                      }
                    />
                  </dd>
                </div>
                <div>
                  <dt>Cash paid</dt>
                  <dd>
                    <Money
                      value={
                        kind === "personal_add" || kind === "lend"
                          ? parsed
                          : kind === "shared" && payer === "self"
                            ? parsed
                            : kind === "repay"
                              ? payTotal
                              : 0n
                      }
                    />
                  </dd>
                </div>
                <div>
                  <dt>Cash received</dt>
                  <dd>
                    <Money
                      value={
                        kind === "borrow"
                          ? parsed
                          : kind === "receive"
                            ? receiveTotal
                            : 0n
                      }
                    />
                  </dd>
                </div>
              </dl>
              {kind === "shared" && (
                <div className="stack">
                  <h4>New owner obligations</h4>
                  {payer === "self" ? (
                    <ul className="data-list">
                      {selected.map(
                        (p, i) =>
                          p.id !== "self" && (
                            <li key={p.id}>
                              <span>{p.name} owes you</span>
                              <Money value={shares?.[i] ?? 0n} />
                            </li>
                          ),
                      )}
                    </ul>
                  ) : (
                    <p>
                      You owe {selected.find((p) => p.id === payer)?.name}{" "}
                      <Money value={meShare} />. Other participants’ debts to
                      each other are not tracked.
                    </p>
                  )}
                </div>
              )}
              {original && (
                <section className="stack">
                  <h4>Replacing version {original.version}</h4>
                  <p>
                    The previous bill is reversed only when this replacement
                    saves. Existing linked repayments must be reversed first.
                  </p>
                  <dl className="detail-values">
                    <div>
                      <dt>Previous full bill</dt>
                      <dd>
                        <Money value={parsePaise(original.amount)} />
                      </dd>
                    </div>
                    <div>
                      <dt>Replacement full bill</dt>
                      <dd>
                        <Money value={parsed} />
                      </dd>
                    </div>
                    <div>
                      <dt>Previous personal share</dt>
                      <dd>
                        <Money
                          value={splitValue(
                            "exact",
                            original.shares.find((s) => s.id === "self")
                              ?.amount ?? "0",
                          )}
                        />
                      </dd>
                    </div>
                    <div>
                      <dt>Replacement personal share</dt>
                      <dd>
                        <Money value={meShare} />
                      </dd>
                    </div>
                  </dl>
                  <p>
                    {original.description} · {original.date}
                  </p>
                </section>
              )}
              {kind === "shared" && (
                <ul className="data-list">
                  {selected.map((p, i) => (
                    <li key={p.id}>
                      {p.name}
                      <Money value={shares?.[i] ?? 0n} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
          {(kind === "lend" || kind === "borrow" || settlement) &&
            personRow && (
              <section className="balance-preview">
                <h3>{personRow.display_name}</h3>
                <div>
                  <span>Owes you now</span>
                  <Money value={receivable} />
                </div>
                <div>
                  <span>You owe now</span>
                  <Money value={payable} />
                </div>
                <div>
                  <strong>Owes you after this</strong>
                  <Money
                    value={
                      receivable +
                      (kind === "lend" ? parsed : 0n) -
                      receiveTotal
                    }
                  />
                </div>
                <div>
                  <strong>You owe after this</strong>
                  <Money
                    value={
                      payable + (kind === "borrow" ? parsed : 0n) - payTotal
                    }
                  />
                </div>
                <small>
                  Opposite balances stay separate. Netting creates no cash
                  movement.
                </small>
              </section>
            )}
          <div className="composer-footer">
            {review ? (
              <>
                <button
                  className="primary"
                  type="submit"
                  name="intent"
                  value="confirm"
                  disabled={busy}
                >
                  {busy
                    ? "Saving…"
                    : state.duplicates?.length
                      ? "Save anyway"
                      : "Confirm & save"}
                </button>
                <button
                  type="button"
                  className="secondary"
                  disabled={busy}
                  onClick={() => void editDraft()}
                >
                  <ArrowLeft size={17} />
                  Edit draft
                </button>
                <button
                  type="submit"
                  className="secondary"
                  name="intent"
                  value="cancel"
                  disabled={busy}
                >
                  Cancel draft
                </button>
              </>
            ) : (
              <button
                className="primary"
                type="submit"
                name="intent"
                value="prepare"
                disabled={
                  busy ||
                  Boolean(warning) ||
                  [...note].length > 500 ||
                  ["cancelled", "expired", "stale", "closed"].includes(
                    state.status,
                  )
                }
              >
                {busy
                  ? "Checking…"
                  : kind === "personal_add"
                    ? "Save expense"
                    : "Review transaction"}
              </button>
            )}
          </div>
        </form>
      )}
    </dialog>
  );
}
