"use client";
import { useEffect, useRef, useState } from "react";
type Choice = { id: string; name: string };
export function DirectorySelect({
  kind,
  name,
  value = "",
  options: initial,
}: {
  kind: "people" | "groups";
  name: string;
  value?: string;
  options: Choice[];
}) {
  const [options, setOptions] = useState(initial),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [query, setQuery] = useState(""),
    [offset, setOffset] = useState(0),
    [more, setMore] = useState(initial.length === 20),
    timer = useRef<ReturnType<typeof setTimeout> | null>(null),
    sequence = useRef(0);
  const [seen, setSeen] = useState(value),
    [selected, setSelected] = useState(value);
  if (seen !== value) {
    setSeen(value);
    setSelected(value);
    setOptions(initial);
  }
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  async function find(q: string, next = 0) {
    const seq = ++sequence.current;
    setBusy(true);
    setError("");
    try {
      const r = await fetch(
        "/api/stash/directory?" +
          new URLSearchParams({
            kind,
            q,
            offset: String(next),
            archived: "true",
          }),
        { cache: "no-store" },
      );
      if (!r.ok) throw Error();
      const data = await r.json();
      if (sequence.current !== seq) return;
      setOptions((old) => [
        ...new Map(
          [
            ...old,
            ...data.items.map(
              (x: { id: string; name?: string; display_name?: string }) => ({
                id: x.id,
                name: x.display_name ?? x.name ?? "",
              }),
            ),
          ].map((p) => [p.id, p]),
        ).values(),
      ]);
      setOffset(next + 20);
      setMore(data.total > next + 20);
    } catch {
      if (sequence.current === seq)
        setError("Search unavailable. Your selected filter is retained.");
    } finally {
      if (sequence.current === seq) setBusy(false);
    }
  }
  return (
    <div className="directory-select">
      <label>
        {kind === "people" ? "Person" : "Group"}
        <select
          name={name}
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
        >
          <option value="">
            {kind === "people" ? "All people" : "All groups"}
          </option>
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
      </label>
      <label className="directory-search-label">
        Find {kind}
        <input
          type="search"
          value={query}
          maxLength={80}
          placeholder="Search names or aliases"
          onChange={(e) => {
            const q = e.target.value;
            setQuery(q);
            if (timer.current) clearTimeout(timer.current);
            timer.current = setTimeout(() => void find(q), 350);
          }}
        />
      </label>
      {busy && <small role="status">Searching…</small>}
      {error && <small role="alert">{error}</small>}
      {more && (
        <button
          className="text-link"
          type="button"
          onClick={() => void find(query, offset)}
          disabled={busy}
        >
          More {kind}
        </button>
      )}
    </div>
  );
}
