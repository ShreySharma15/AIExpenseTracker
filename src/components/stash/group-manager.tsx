"use client";
import { RetainedForm } from "@/components/stash/retained-form";

import { useState } from "react";
import { savePhase2Inline } from "@/app/people/actions";
import { SubmitButton } from "./submit-button";

type Member = {
  id: string;
  display_name: string;
  archived_at: string | null;
  is_saved: boolean;
};
export function GroupManager({
  id,
  name = "",
  members = [],
  people: initialPeople,
}: {
  id: string;
  name?: string;
  members?: string[];
  people: Member[];
}) {
  const [people, setPeople] = useState(initialPeople),
    [query, setQuery] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function search() {
    setBusy(true);
    setError("");
    try {
      const r = await fetch(
        "/api/stash/directory?" +
          new URLSearchParams({ kind: "people", q: query }),
        { cache: "no-store" },
      );
      if (!r.ok) throw Error();
      const result = await r.json();
      setPeople((old) => [
        ...new Map([...old, ...result.items].map((p) => [p.id, p])).values(),
      ]);
    } catch {
      setError("Contact search unavailable. Your selections are retained.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <RetainedForm action={savePhase2Inline} className="stack">
      <input type="hidden" name="op" value="group" />
      <input type="hidden" name="id" value={id} />
      <label>
        Group name
        <input name="name" defaultValue={name} maxLength={80} required />
      </label>
      <div className="one-time-entry">
        <label>
          Find saved members
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            maxLength={80}
          />
        </label>
        <button
          type="button"
          className="secondary"
          onClick={() => void search()}
          disabled={busy}
        >
          {busy ? "Searching…" : "Find"}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      <fieldset>
        <legend>Members · Me is always included</legend>
        <div className="participant-grid">
          {people
            .filter(
              (p) => (p.is_saved && !p.archived_at) || members.includes(p.id),
            )
            .map((p) => (
              <label key={p.id}>
                <input
                  type="checkbox"
                  name="member"
                  value={p.id}
                  defaultChecked={members.includes(p.id)}
                />
                {p.display_name}
                {p.archived_at
                  ? " (archived — remove before saving)"
                  : !p.is_saved
                    ? " (save this contact first)"
                    : ""}
              </label>
            ))}
        </div>
      </fieldset>
      <small>
        Membership changes affect future bills only. Historical participant
        snapshots and debts stay unchanged.
      </small>
      <SubmitButton>{name ? "Update group" : "Save group"}</SubmitButton>
    </RetainedForm>
  );
}
