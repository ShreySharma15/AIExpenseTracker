"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "@/components/stash/pending-link";
import { useRouter } from "next/navigation";
import { X, Plus, Check, ArrowLeft } from "lucide-react";
import { submitStash } from "@/app/add/actions";
import { allocateShares, splitValue, type SplitMethod } from "@/domain/splits";
import {
  parsePaise,
  decimalPaise,
  maxPaise,
  formatPaise,
} from "@/domain/money";
import { shiftCalendarDay } from "@/domain/reporting";
import {
  inferCategory,
  normalizeLabel,
  type CategoryContext,
} from "@/domain/categories";
import { maximumNetDraft } from "@/domain/settlement-draft";
import type { WebKind, WebState } from "@/domain/web-entry";
import { Money, usePreferences } from "./preferences";
import { MobileDetails } from "./mobile-details";
import { CategoryIcon } from "./category-icon";
import { entryReadiness, type EntryField } from "@/domain/entry-readiness";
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
  cash: string;
  payerName: string;
  coverage?: string | null;
  groupName: string | null;
  method: SplitMethod | null;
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
  const [touched, setTouched] = useState<Partial<Record<EntryField, boolean>>>(
    {},
  );
  const wasReview = useRef(false);
  const debtRequest = useRef(0),
    directoryRequest = useRef(0),
    amountExplicit = useRef(false);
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
    [coverage, setCoverage] = useState(original?.coverage ?? "");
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
    [allocationHint, setAllocationHint] = useState(""),
    [search, setSearch] = useState(""),
    [directoryError, setDirectoryError] = useState(""),
    [directoryBusy, setDirectoryBusy] = useState(false),
    [directoryOffset, setDirectoryOffset] = useState(20),
    [directoryMore, setDirectoryMore] = useState(initialPeople.length === 20);
  const settlement = ["receive", "repay", "net"].includes(kind),
    review =
      state.status === "pending" ||
      (state.status === "error" && Boolean(state.token));
  const initialChosen = original?.shares.map((s) => s.id) ?? [
    "self",
    ...initialMembers.map((m) => m.id),
  ];
  const dirty = Boolean(
    review ||
    amount !== (original?.amount ?? "") ||
    description !== (original?.description ?? "") ||
    note !== (original?.note ?? "") ||
    coverage !== (original?.coverage ?? "") ||
    newName ||
    newPeople.length ||
    Object.values(allocations).some((v) => v.trim()) ||
    person !== initialPerson ||
    kind !== initialKind ||
    date !== (original?.date ?? today) ||
    group !== (original?.group ?? initialGroup) ||
    payer !== (original?.payer ?? "self") ||
    method !== (original ? "exact" : "equal") ||
    JSON.stringify(chosen) !== JSON.stringify(initialChosen) ||
    JSON.stringify(shareInputs) !==
      JSON.stringify(
        Object.fromEntries(original?.shares.map((s) => [s.id, s.amount]) ?? []),
      ) ||
    category !==
      (original
        ? (originalCategory?.id ?? "")
        : (context.categories.find((c) => c.name === "Other" && !c.archived)
            ?.id ?? "")),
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
          chosen.length > 20 ||
          !chosen.includes("self") ||
          !chosen.includes(payer)
        )
          throw Error(
            "Choose 2 to 20 participants, including Me and the payer.",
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
      if (selectedDebts.length > 20)
        throw Error(
          "Choose up to 20 debts per transaction. Record another payment for the rest.",
        );
      if (!person || !selectedDebts.length)
        throw Error(
          person
            ? "Enter how much to apply to the debts below."
            : "Choose a contact to see outstanding amounts.",
        );
      for (const debt of selectedDebts) {
        const n = parsePaise(allocations[debt.id]);
        if (n > BigInt(debt.remaining_paise))
          throw Error(
            "A payment is larger than the remaining amount on a selected debt. Reduce that allocation or refresh outstanding amounts.",
          );
        if (debt.direction === "receivable") receiveTotal += n;
        else payTotal += n;
      }
      if (receiveTotal > maxPaise || payTotal > maxPaise)
        throw Error(
          "Selected allocations exceed the supported per-transaction amount. Choose smaller partial allocations.",
        );
      if (
        kind !== "net" &&
        amount.trim() &&
        parsePaise(amount) !== (kind === "receive" ? receiveTotal : payTotal)
      )
        throw Error(
          "The amounts applied to debts must add up to the payment amount.",
        );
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
  const eligible = debts
    .filter(
      (d) =>
        kind === "net" ||
        d.direction === (kind === "receive" ? "receivable" : "payable"),
    )
    .sort((a, b) =>
      kind === "net"
        ? (a.direction === "receivable" ? 0 : 1) -
          (b.direction === "receivable" ? 0 : 1)
        : 0,
    );
  const readiness = entryReadiness({
    kind,
    amount,
    description,
    date,
    category: Boolean(
      context.categories.find((c) => c.id === category && !c.archived),
    ),
    person: Boolean(personRow && (settlement || !personRow.archived_at)),
    note,
    coverage,
    financialWarning: warning,
    loading: directoryBusy,
    dependencyError: settlement ? directoryError : undefined,
  });
  const fieldError = (field: EntryField) =>
    touched[field] && readiness.fields[field] ? (
      <small id={"error-" + field} className="field-error">
        {readiness.fields[field]}
      </small>
    ) : null;
  const terminal = ["cancelled", "expired", "stale", "closed"].includes(
    state.status,
  );
  const selectedAllocations = debts.filter((d) => allocations[d.id]?.trim());
  const reviewedAllocations = selectedAllocations.map((d) => ({
    ...d,
    current: state.dependencies?.obligations?.find((o) => o.id === d.id)
      ?.remaining,
  }));
  const missingReviewAmount =
    review &&
    settlement &&
    reviewedAllocations.some(
      (d) => d.current == null || !/^\d+$/.test(String(d.current)),
    );
  function changeAllocation(id: string, value: string) {
    const next = { ...allocations, [id]: value };
    setAllocations(next);
    if (kind !== "net" && (!amountExplicit.current || eligible.length === 1)) {
      try {
        const total = eligible.reduce(
          (n, d) => n + (next[d.id]?.trim() ? parsePaise(next[d.id]) : 0n),
          0n,
        );
        setAmount(total ? decimalPaise(total) : "");
      } catch {
        /* Keep entered allocation visible for inline correction. */
      }
    }
  }
  function changeAmount(value: string) {
    setAmount(value);
    amountExplicit.current = true;
    if (settlement && kind !== "net" && eligible.length === 1)
      setAllocations({ [eligible[0].id]: value });
  }
  function fullSettlement() {
    if (
      directoryBusy ||
      kind === "net" ||
      debtTotal > debts.length ||
      eligible.length > 20
    )
      return;
    setAllocations(
      Object.fromEntries(
        eligible.map((d) => [d.id, decimalPaise(d.remaining_paise)]),
      ),
    );
    setAmount(
      decimalPaise(
        eligible.reduce((n, d) => n + BigInt(d.remaining_paise), 0n),
      ),
    );
    amountExplicit.current = false;
  }
  function clearAllocations() {
    setAllocations({});
    setAmount("");
    amountExplicit.current = false;
    setAllocationHint("");
  }
  function proposeMaximumNet() {
    if (debtTotal > debts.length || directoryBusy) return;
    const draft = maximumNetDraft(eligible);
    setAllocations(draft.allocations);
    setAllocationHint(draft.reason);
  }
  useEffect(() => {
    if (!review && wasReview.current) {
      modal.current?.scrollTo({ top: 0 });
      modal.current
        ?.querySelector<HTMLElement>("#composer-title")
        ?.focus({ preventScroll: true });
    }
    wasReview.current = review;
    if (review || state.status === "saved") {
      modal.current?.scrollTo({ top: 0 });
      modal.current
        ?.querySelector<HTMLElement>(
          review ? "#review-title" : ".saved-state h3",
        )
        ?.focus({ preventScroll: true });
    }
  }, [review, state.status]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || (!review && !readiness.ready)) return;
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
    if (settlement && person) await selectPerson(person, true);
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
    const sequence = ++directoryRequest.current;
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
      if (sequence !== directoryRequest.current) return;
      setPeople((old) => [
        ...new Map([...old, ...result.items].map((p) => [p.id, p])).values(),
      ]);
      setDirectoryOffset(offset + 20);
      setDirectoryMore(result.total > offset + 20);
    } catch {
      if (sequence !== directoryRequest.current) return;
      setDirectoryError(
        "Contacts unavailable. Retry the search; no data was changed.",
      );
    } finally {
      if (sequence === directoryRequest.current) setDirectoryBusy(false);
    }
  }
  async function selectPerson(id: string, preserve = false) {
    setPerson(id);
    if (settlement && !preserve) {
      setAllocations({});
      setAmount("");
      amountExplicit.current = false;
    }
    if (!settlement) return;
    const sequence = ++debtRequest.current;
    setDebts([]);
    setDebtTotal(0);
    if (!id) {
      setDirectoryBusy(false);
      return;
    }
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
      if (sequence !== debtRequest.current) return;
      setDebts(result.items);
      if (result.balance)
        setPeople((old) =>
          old.map((p) => (p.id === id ? { ...p, ...result.balance } : p)),
        );
      setDebtTotal(result.total);
    } catch {
      if (sequence !== debtRequest.current) return;
      setDebts([]);
      setDirectoryError(
        "Outstanding debts unavailable. Retry before recording a payment.",
      );
    } finally {
      if (sequence === debtRequest.current) setDirectoryBusy(false);
    }
  }
  async function moreDebts() {
    const sequence = debtRequest.current;
    setDirectoryBusy(true);
    setDirectoryError("");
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
      if (sequence !== debtRequest.current) return;
      setDebts((old) => [
        ...new Map([...old, ...result.items].map((d) => [d.id, d])).values(),
      ]);
      setDebtTotal(result.total);
    } catch {
      if (sequence !== debtRequest.current) return;
      setDirectoryError(
        "Could not load additional obligations. Existing allocations are retained.",
      );
    } finally {
      if (sequence === debtRequest.current) setDirectoryBusy(false);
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
      data-step={
        state.status === "saved" ? "saved" : review ? "review" : "entry"
      }
      aria-labelledby="composer-title"
      onCancel={(e) => {
        e.preventDefault();
        void close();
      }}
    >
      <header className="section-heading">
        <h2 id="composer-title" tabIndex={-1}>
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
          <h3 tabIndex={-1}>Saved to your Stash</h3>
          <p>
            <Money
              value={
                settlement
                  ? kind === "repay"
                    ? payTotal
                    : receiveTotal
                  : parsed
              }
            />
            <br />
            {description}
          </p>
          <small>Your ledger confirmed this transaction.</small>
          <div className="button-row">
            <Link
              className="primary"
              href={`/transactions?month=${date.slice(0, 7)}&detail=${state.result?.id ?? state.result?.ids?.[0] ?? ""}`}
              onClick={() => modal.current?.close()}
            >
              View transaction
            </Link>
            <Link
              className="secondary"
              href={`/transactions?month=${date.slice(0, 7)}&detail=${state.result?.id ?? state.result?.ids?.[0] ?? ""}&undo=1#void-transaction`}
              onClick={() => modal.current?.close()}
            >
              Undo
            </Link>
            <button className="secondary" onClick={() => void close()}>
              Done
            </button>
          </div>
        </section>
      ) : (
        <form
          onSubmit={submit}
          onBlurCapture={(event) => {
            const target = event.target;
            if (!(
              target instanceof HTMLInputElement ||
              target instanceof HTMLSelectElement ||
              target instanceof HTMLTextAreaElement
            ))
              return;
            const key = target.name?.startsWith("allocation_")
              ? "allocations"
              : target.name === "category_id"
                ? "category"
                : target.name;
            if (key) setTouched((old) => ({ ...old, [key]: true }));
          }}
        >
          <input
            type="hidden"
            name="duplicate_ids"
            value={JSON.stringify(state.duplicates?.map((d) => d.id) ?? [])}
          />
          {!review && (
            <p className="form-guidance">
              Required fields are shown below. Notes and coverage are optional.
            </p>
          )}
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
            {kind !== "net" && (
              <label>
                Amount (₹)
                <input
                  name="amount"
                  inputMode="decimal"
                  className="amount-input"
                  value={amount}
                  onChange={(e) => changeAmount(e.target.value)}
                  placeholder="0.00"
                  pattern="[0-9]{1,10}(\.[0-9]{1,2})?"
                  required
                  aria-invalid={Boolean(
                    touched.amount && readiness.fields.amount,
                  )}
                  aria-describedby={
                    touched.amount && readiness.fields.amount
                      ? "error-amount"
                      : undefined
                  }
                />
                {fieldError("amount")}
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
                aria-invalid={Boolean(
                  touched.description && readiness.fields.description,
                )}
                aria-describedby={
                  touched.description && readiness.fields.description
                    ? "error-description"
                    : undefined
                }
                maxLength={200}
                placeholder={
                  settlement ? "e.g. Lunch repayment" : "e.g. Lunch, groceries"
                }
                required
              />
            </label>
            {fieldError("description")}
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
                  {fieldError("category")}
                </label>
                <details className="category-picker">
                  <summary>Browse or search categories</summary>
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
                </details>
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
                <MobileDetails
                  title={`Participants · ${chosen.length} selected`}
                >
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
                </MobileDetails>
                <details className="optional-participant">
                  <summary>Add a one-time participant (optional)</summary>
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
                </details>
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
                {fieldError("person")}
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
                        setAmount("");
                        amountExplicit.current = false;
                      }}
                    >
                      {k === "receive"
                        ? "They pay me"
                        : k === "repay"
                          ? "I pay them"
                          : "Net balances"}
                    </button>
                  ))}
                </div>
                <p className="muted">
                  {kind === "net"
                    ? "Choose equal amounts from both directions. No money moves."
                    : eligible.length === 1
                      ? "One debt: your payment is applied to it below."
                      : "Choose how much of this payment applies to each debt below. Use checkboxes for full amounts, or enter a partial amount."}
                </p>
                {personRow && (
                  <div
                    className={
                      "settlement-summary " +
                      (kind === "receive"
                        ? "financial-incoming"
                        : kind === "repay"
                          ? "financial-outgoing"
                          : "")
                    }
                  >
                    <strong>
                      {kind === "net"
                        ? "Balances available to net"
                        : kind === "receive"
                          ? "They owe you"
                          : "You owe them"}
                    </strong>
                    <Money
                      value={
                        kind === "net"
                          ? receivable < payable
                            ? receivable
                            : payable
                          : kind === "receive"
                            ? receivable
                            : payable
                      }
                    />
                    {kind !== "net" && eligible.length > 0 && (
                      <button
                        type="button"
                        className="secondary"
                        onClick={fullSettlement}
                        disabled={
                          directoryBusy ||
                          debtTotal > debts.length ||
                          eligible.length > 20
                        }
                      >
                        Use full outstanding
                      </button>
                    )}
                    <button
                      type="button"
                      className="text-link"
                      disabled={directoryBusy}
                      onClick={() => void selectPerson(person, true)}
                    >
                      Refresh outstanding amounts
                    </button>
                  </div>
                )}
                {!eligible.length && !directoryBusy && (
                  <p className="empty">
                    {person
                      ? "Nothing is outstanding in this direction. Try another direction or contact."
                      : "Choose a contact to see their outstanding debts."}
                  </p>
                )}
                <div className="button-row allocation-shortcuts">
                  {kind === "net" && (
                    <button
                      type="button"
                      className="secondary"
                      disabled={
                        directoryBusy ||
                        debtTotal > debts.length ||
                        eligible.length > 20
                      }
                      onClick={proposeMaximumNet}
                    >
                      Use maximum nettable amount
                    </button>
                  )}
                  <button
                    type="button"
                    className="secondary"
                    disabled={
                      directoryBusy ||
                      debtTotal > debts.length ||
                      eligible.length > 20
                    }
                    onClick={() => {
                      if (kind !== "net") fullSettlement();
                      else {
                        setAllocations(
                          Object.fromEntries(
                            eligible.map((d) => [
                              d.id,
                              decimalPaise(d.remaining_paise),
                            ]),
                          ),
                        );
                        setAllocationHint(
                          "All obligations selected. Both directions must total the same amount before Review.",
                        );
                      }
                    }}
                  >
                    Select all
                  </button>
                  <button
                    type="button"
                    className="text-link"
                    onClick={clearAllocations}
                  >
                    Clear selection
                  </button>
                </div>
                {allocationHint && (
                  <p role="status" className="notice">
                    {allocationHint}
                  </p>
                )}
                <div className="allocation-totals" aria-live="polite">
                  <span className="financial-incoming">
                    Selected owed to you <Money value={receiveTotal} />
                  </span>
                  <span className="financial-outgoing">
                    Selected you owe <Money value={payTotal} />
                  </span>
                  <small>
                    After this draft: owed to you{" "}
                    <Money value={receivable - receiveTotal} /> · you owe{" "}
                    <Money value={payable - payTotal} />.{" "}
                    {kind === "net"
                      ? "Cash movement ₹0.00 · personal spending ₹0.00."
                      : "Repayment changes cash and outstanding debts, not personal spending."}
                  </small>
                </div>
                <ul className="allocation-list">
                  {eligible.map((d, index) => (
                    <li
                      key={d.id}
                      className={
                        d.direction === "receivable"
                          ? "allocation-incoming"
                          : "allocation-outgoing"
                      }
                    >
                      {kind === "net" &&
                        (index === 0 ||
                          eligible[index - 1].direction !== d.direction) && (
                          <h3>
                            {d.direction === "receivable"
                              ? "Owed to you"
                              : "You owe"}
                          </h3>
                        )}
                      <label className="allocation-check">
                        <input
                          type="checkbox"
                          checked={Boolean(allocations[d.id]?.trim())}
                          onChange={(e) =>
                            changeAllocation(
                              d.id,
                              e.target.checked
                                ? decimalPaise(d.remaining_paise)
                                : "",
                            )
                          }
                          aria-label={
                            "Select full amount: " +
                            d.description +
                            ", " +
                            d.occurred_on +
                            ", " +
                            (d.direction === "receivable"
                              ? "owed to you"
                              : "you owe") +
                            ", remaining " +
                            formatPaise(BigInt(d.remaining_paise))
                          }
                        />
                        <span>
                          <strong>{d.description}</strong>
                          <small>
                            {d.occurred_on} ·{" "}
                            {d.direction === "receivable"
                              ? "You are owed"
                              : "You owe"}{" "}
                            <Money value={d.remaining_paise} />
                          </small>
                        </span>
                      </label>
                      <div className="allocation-entry">
                        <label>
                          Apply rupees
                          <input
                            name={"allocation_" + d.id}
                            value={allocations[d.id] ?? ""}
                            onChange={(e) =>
                              changeAllocation(d.id, e.target.value)
                            }
                            aria-label={
                              "Partial amount for " +
                              d.description +
                              ", " +
                              d.occurred_on +
                              ", " +
                              (d.direction === "receivable"
                                ? "owed to you"
                                : "you owe")
                            }
                            aria-invalid={Boolean(
                              touched.allocations &&
                              readiness.fields.allocations,
                            )}
                            aria-describedby={
                              touched.allocations &&
                              readiness.fields.allocations
                                ? "error-allocations"
                                : undefined
                            }
                            inputMode="decimal"
                            placeholder="Partial amount"
                          />
                        </label>
                        <button
                          type="button"
                          className="secondary"
                          aria-label={
                            "Use full outstanding for " +
                            d.description +
                            ", " +
                            d.occurred_on +
                            ", " +
                            (d.direction === "receivable"
                              ? "owed to you"
                              : "you owe")
                          }
                          onClick={() =>
                            changeAllocation(
                              d.id,
                              decimalPaise(d.remaining_paise),
                            )
                          }
                        >
                          Full
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
                {fieldError("allocations")}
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
              {fieldError("date")}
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
                {fieldError("note")}
                <small id="note-count">{[...note].length}/500 characters</small>
              </label>
            </details>
            {(kind === "personal_add" || kind === "shared") && (
              <details className="optional-coverage">
                <summary>Coverage (optional)</summary>
                <label>
                  Coverage (optional label)
                  <input
                    name="coverage"
                    value={coverage}
                    onChange={(e) => setCoverage(e.target.value)}
                    maxLength={120}
                    placeholder="Does not schedule recurring payments"
                  />
                  {fieldError("coverage")}
                </label>
              </details>
            )}
          </fieldset>
          {review && (
            <section className="review-panel" aria-labelledby="review-title">
              <h3 id="review-title" tabIndex={-1}>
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
              <dl className="detail-values review-basics">
                <div>
                  <dt>
                    {kind === "shared"
                      ? "Total bill"
                      : kind === "net"
                        ? "Amount netted each way"
                        : "Amount"}
                  </dt>
                  <dd>
                    <Money
                      value={
                        settlement
                          ? kind === "repay"
                            ? payTotal
                            : receiveTotal
                          : parsed
                      }
                    />
                  </dd>
                </div>
                {(kind === "personal_add" || kind === "shared") && (
                  <div>
                    <dt>Category</dt>
                    <dd>
                      {state.dependencies?.personal_categories?.find(
                        (c) => c.id === category,
                      )?.name ??
                        state.dependencies?.category?.name ??
                        context.categories.find((c) => c.id === category)?.name}
                    </dd>
                  </div>
                )}
                {personRow && (
                  <div>
                    <dt>Contact</dt>
                    <dd>{personRow.display_name}</dd>
                  </div>
                )}
                {kind === "shared" && (
                  <>
                    <div>
                      <dt>Paid by</dt>
                      <dd>{selected.find((p) => p.id === payer)?.name}</dd>
                    </div>
                    <div>
                      <dt>Split</dt>
                      <dd>
                        {
                          {
                            equal: "Equal",
                            exact: "Exact amounts",
                            percent: "Percentages",
                            weights: "Weights",
                          }[method]
                        }
                      </dd>
                    </div>
                  </>
                )}
                <div>
                  <dt>Transaction</dt>
                  <dd>{titles[kind]}</dd>
                </div>
              </dl>
              {note && <p className="review-note">Note: {note}</p>}
              {coverage && (kind === "personal_add" || kind === "shared") && (
                <p>Coverage: {coverage}</p>
              )}
              {missingReviewAmount && (
                <p role="alert">
                  Current amounts for one or more debts are unavailable. Edit
                  details and refresh outstanding amounts before confirming.
                </p>
              )}
              {settlement && (
                <ul className="review-allocations">
                  {reviewedAllocations
                    .filter(
                      (d) =>
                        d.current != null && /^\d+$/.test(String(d.current)),
                    )
                    .map((d) => (
                      <li key={d.id}>
                        <strong>{d.description}</strong>
                        <span>
                          {d.direction === "receivable"
                            ? "They owe you"
                            : "You owe them"}{" "}
                          · remaining <Money value={String(d.current)} />
                        </span>
                        <span>
                          Apply <Money value={parsePaise(allocations[d.id])} />{" "}
                          → left{" "}
                          <Money
                            value={
                              BigInt(d.current!) - parsePaise(allocations[d.id])
                            }
                          />
                        </span>
                      </li>
                    ))}
                </ul>
              )}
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
                  <h4>Who owes whom</h4>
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
                    <div>
                      <dt>Previous cash movement</dt>
                      <dd>
                        <Money value={original.cash} />
                      </dd>
                    </div>
                    <div>
                      <dt>Replacement cash movement</dt>
                      <dd>
                        <Money value={payer === "self" ? -parsed : 0n} />
                      </dd>
                    </div>
                  </dl>
                  <p>
                    {original.description} · {original.date} · Paid by{" "}
                    {original.payerName}
                  </p>
                  <dl className="detail-values">
                    <div>
                      <dt>Previous group</dt>
                      <dd>{original.groupName ?? "Unassigned"}</dd>
                    </div>
                    <div>
                      <dt>Replacement group</dt>
                      <dd>
                        {groups.find((g) => g.id === group)?.name ??
                          "Unassigned"}
                      </dd>
                    </div>
                    <div>
                      <dt>Previous split method</dt>
                      <dd>
                        {original.method ??
                          "Not recorded (saved shares retained)"}
                      </dd>
                    </div>
                    <div>
                      <dt>Replacement split method</dt>
                      <dd>{method}</dd>
                    </div>
                    <div>
                      <dt>Previous payer</dt>
                      <dd>{original.payerName}</dd>
                    </div>
                    <div>
                      <dt>Replacement payer</dt>
                      <dd>
                        {selected.find((p) => p.id === payer)?.name ?? "Me"}
                      </dd>
                    </div>
                  </dl>
                  <h4>Affected participants and balances</h4>
                  <ul className="data-list">
                    {[
                      ...new Set([
                        ...original.shares.map((s) => s.id),
                        ...selected.map((p) => p.id),
                      ]),
                    ].map((id) => {
                      const oldShare = splitValue(
                        "exact",
                        original.shares.find((s) => s.id === id)?.amount ?? "0",
                      );
                      const nextIndex = selected.findIndex((p) => p.id === id),
                        nextShare =
                          nextIndex < 0 ? 0n : (shares?.[nextIndex] ?? 0n);
                      const name =
                        id === "self"
                          ? "Me"
                          : (people.find((p) => p.id === id)?.display_name ??
                            newPeople.find((p) => p.id === id)?.name ??
                            "Contact");
                      const oldMe = splitValue(
                        "exact",
                        original.shares.find((s) => s.id === "self")?.amount ??
                          "0",
                      );
                      const oldReceivable =
                          original.payer === "self" ? oldShare : 0n,
                        oldPayable = original.payer === id ? oldMe : 0n;
                      const newReceivable = payer === "self" ? nextShare : 0n,
                        newPayable = payer === id ? meShare : 0n;
                      const balances = state.balances?.find((b) => b.id === id),
                        contact = people.find((p) => p.id === id);
                      const beforeR = BigInt(
                          balances?.receivable ??
                            contact?.receivable_paise ??
                            "0",
                        ),
                        beforeP = BigInt(
                          balances?.payable ?? contact?.payable_paise ?? "0",
                        );
                      return (
                        <li key={id} className="stack">
                          <strong>{name}</strong>
                          <span>
                            Share: <Money value={oldShare} /> →{" "}
                            <Money value={nextShare} />
                          </span>
                          {id !== "self" && (
                            <>
                              <span className="financial-incoming">
                                Owes you: <Money value={beforeR} /> →{" "}
                                <Money
                                  value={
                                    beforeR - oldReceivable + newReceivable
                                  }
                                />
                              </span>
                              <span className="financial-outgoing">
                                You owe: <Money value={beforeP} /> →{" "}
                                <Money
                                  value={beforeP - oldPayable + newPayable}
                                />
                              </span>
                            </>
                          )}
                        </li>
                      );
                    })}
                  </ul>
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
                  <span className="financial-incoming">Owes you now</span>
                  <Money value={receivable} />
                </div>
                <div>
                  <span className="financial-outgoing">You owe now</span>
                  <Money value={payable} />
                </div>
                <div className="financial-incoming">
                  <strong>Owes you after this</strong>
                  <Money
                    value={
                      receivable +
                      (kind === "lend" ? parsed : 0n) -
                      receiveTotal
                    }
                  />
                </div>
                <div className="financial-outgoing">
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
            {!review && (
              <p id="review-readiness" className="readiness-hint" role="status">
                {busy
                  ? "Checking your details…"
                  : terminal
                    ? "This review is closed. Start a fresh review above."
                    : readiness.summary ||
                      "Ready to review. Nothing is saved until you confirm."}
              </p>
            )}
            {review ? (
              <>
                <button
                  className="primary"
                  type="submit"
                  name="intent"
                  value="confirm"
                  disabled={busy || missingReviewAmount}
                >
                  {busy
                    ? "Saving…"
                    : state.duplicates?.length
                      ? "Save anyway"
                      : "Confirm transaction"}
                </button>
                <button
                  type="button"
                  className="secondary"
                  disabled={busy}
                  onClick={() => void editDraft()}
                >
                  <ArrowLeft size={17} />
                  Edit details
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
                disabled={busy || !readiness.ready || terminal}
                aria-describedby="review-readiness"
              >
                {busy ? "Checking…" : "Review transaction"}
              </button>
            )}
          </div>
        </form>
      )}
    </dialog>
  );
}
