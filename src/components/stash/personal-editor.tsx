"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { editPersonal } from "@/app/transactions/edit-action";
import { decimalPaise, parsePaise } from "@/domain/money";
import { normalizeNote } from "@/domain/notes";
import type { Entry } from "@/domain/stash";
import { Money, usePreferences } from "./preferences";
import { useDiscardGuard } from "./use-discard-guard";
export function PersonalEditor({
  row: incoming,
  categories,
}: {
  row: Entry;
  categories: readonly { id: string; name: string; archived?: boolean }[];
}) {
  const [row] = useState(incoming);
  const router = useRouter(),
    { hidden } = usePreferences(),
    [open, setOpen] = useState(false),
    [review, setReview] = useState(false),
    [busy, setBusy] = useState(false),
    [status, setStatus] = useState<"saved" | "stale" | "error" | null>(null),
    [message, setMessage] = useState("");
  const [description, setDescription] = useState(row.description),
    [amount, setAmount] = useState(decimalPaise(row.amount_paise)),
    [date, setDate] = useState(row.occurred_on),
    [category, setCategory] = useState(
      categories.some((c) => !c.archived && c.id === row.category_id)
        ? categories.find((c) => c.id === row.category_id)!.name
        : "",
    ),
    [coverage, setCoverage] = useState(row.coverage ?? ""),
    [note, setNote] = useState(row.note ?? "");
  const dirty =
    open &&
    status !== "saved" &&
    (description !== row.description ||
      amount !== decimalPaise(row.amount_paise) ||
      date !== row.occurred_on ||
      category !== row.category ||
      coverage !== (row.coverage ?? "") ||
      note !== (row.note ?? ""));
  useDiscardGuard(dirty);
  function discard() {
    if (dirty && !window.confirm("Discard this unsaved correction?")) return;
    setOpen(false);
    setReview(false);
    setStatus(null);
    setMessage("");
    setDescription(row.description);
    setAmount(decimalPaise(row.amount_paise));
    setDate(row.occurred_on);
    setCategory(
      categories.find((c) => c.id === row.category_id && !c.archived)?.name ??
        "",
    );
    setCoverage(row.coverage ?? "");
    setNote(row.note ?? "");
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    try {
      parsePaise(amount);
      normalizeNote(note);
    } catch {
      setStatus("error");
      setMessage("Check amount precision and the 500-character note limit.");
      return;
    }
    if (!review) {
      setReview(true);
      setMessage("");
      return;
    }
    const form = new FormData(event.currentTarget);
    setBusy(true);
    try {
      const result = await editPersonal(form);
      setStatus(result.status);
      setMessage(result.message);
      if (result.status === "saved") router.refresh();
    } catch {
      setStatus("error");
      setMessage(
        "Connection interrupted. Your correction is retained; retry with the same version after checking the ledger.",
      );
    } finally {
      setBusy(false);
    }
  }
  if (!open)
    return (
      <div className="stack">
        <small>
          {hidden
            ? "Editing intentionally reveals this transaction’s fields, including its amount."
            : "Corrections are versioned and reviewed before saving."}
        </small>
        <button
          className="secondary"
          type="button"
          onClick={() => setOpen(true)}
        >
          {hidden ? "Reveal editing fields" : "Edit personal expense"}
        </button>
      </div>
    );
  return (
    <form onSubmit={submit} className="stack personal-editor">
      <input type="hidden" name="id" value={row.id} />
      <input type="hidden" name="version" value={row.version} />
      {hidden && (
        <p className="notice">
          Editing fields show actual values. Saved summaries and review amounts
          remain masked.
        </p>
      )}
      {message && (
        <p role={status === "saved" ? "status" : "alert"} className="notice">
          {message}
        </p>
      )}
      <fieldset
        disabled={busy || status === "saved"}
        className="composer-fields"
      >
        <legend className="sr-only">Personal correction</legend>
        <label>
          Description
          <input
            name="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={200}
            required
            readOnly={review}
          />
        </label>
        <label>
          Amount (₹)
          <input
            name="amount"
            value={amount}
            inputMode="decimal"
            onChange={(e) => setAmount(e.target.value)}
            required
            readOnly={review}
          />
        </label>
        <label>
          Date
          <input
            name="occurred_on"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            readOnly={review}
          />
        </label>
        <label>
          Category
          <select
            name="category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            required
            disabled={review}
          >
            <option value="" disabled>
              Choose an active category
            </option>
            {categories
              .filter((c) => !c.archived)
              .map((c) => (
                <option key={c.id}>{c.name}</option>
              ))}
          </select>
        </label>
        {review && <input type="hidden" name="category" value={category} />}
        <label>
          Coverage
          <input
            name="coverage"
            value={coverage}
            onChange={(e) => setCoverage(e.target.value)}
            maxLength={120}
            readOnly={review}
          />
        </label>
        <label>
          Note
          <textarea
            name="note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            readOnly={review}
          />
        </label>
      </fieldset>
      {review && (
        <section className="review-panel">
          <h3>Before &amp; after · v{row.version}</h3>
          <dl className="edit-comparison">
            <div>
              <dt>Before</dt>
              <dd>
                {row.description}
                <br />
                <Money value={row.amount_paise} />
                <br />
                {row.occurred_on} · {row.category}
                <p className="preserve-note">{row.note ?? "No note"}</p>
              </dd>
            </div>
            <div>
              <dt>Your correction</dt>
              <dd>
                {description}
                <br />
                <Money value={parsePaise(amount)} />
                <br />
                {date} · {category}
                <p className="preserve-note">{note || "No note"}</p>
              </dd>
            </div>
          </dl>
        </section>
      )}
      <div className="button-row">
        {status !== "saved" && (
          <button
            className="primary"
            type="submit"
            disabled={busy || status === "stale"}
          >
            {busy
              ? "Saving…"
              : review
                ? "Confirm correction"
                : "Review correction"}
          </button>
        )}
        {review && status !== "saved" && (
          <button
            className="secondary"
            type="button"
            onClick={() => setReview(false)}
            disabled={busy}
          >
            Keep editing
          </button>
        )}
        <button
          type="button"
          className="secondary"
          onClick={discard}
          disabled={busy}
        >
          {status === "saved" ? "Close editor" : "Discard correction"}
        </button>
        {status === "stale" && (
          <button
            className="secondary"
            type="button"
            onClick={() => {
              if (
                window.confirm(
                  "Load the current version? Your unsaved draft will be replaced.",
                )
              )
                window.location.reload();
            }}
          >
            Load current version
          </button>
        )}
      </div>
    </form>
  );
}
