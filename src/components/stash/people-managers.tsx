import { RetainedForm } from "@/components/stash/retained-form";
import { randomUUID } from "node:crypto";
import { savePhase2Inline } from "@/app/people/actions";
import { saveStyle } from "@/app/settings/actions";
import { SubmitButton } from "./submit-button";
import { StylePicker } from "./style-picker";

export type PersonInfo = {
  id: string;
  display_name: string;
  is_saved: boolean;
  archived_at: string | null;
  aliases?: { id: string; alias: string }[];
  receivable_paise: string;
  payable_paise: string;
};
export function ContactManager({ person }: { person: PersonInfo }) {
  if (person.archived_at)
    return (
      <p className="notice">
        This contact is archived. Existing debts remain payable and are
        available in Settle up. Archive does not forgive a balance.
      </p>
    );
  return (
    <details className="manage-panel">
      <summary>Manage contact &amp; aliases</summary>

      <div className="stack">
        <RetainedForm action={savePhase2Inline} className="form-grid">
          <input type="hidden" name="op" value="person_edit" />
          <input type="hidden" name="id" value={person.id} />
          <label className="full-width">
            Name
            <input
              name="name"
              defaultValue={person.display_name}
              maxLength={80}
              required
            />
          </label>
          <label className="check-label full-width">
            <input
              type="checkbox"
              name="saved"
              defaultChecked={person.is_saved}
            />
            Save to address book
          </label>
          <SubmitButton>Update person</SubmitButton>
        </RetainedForm>
        <RetainedForm action={savePhase2Inline} className="form-grid">
          <input type="hidden" name="op" value="alias_add" />
          <input type="hidden" name="id" value={randomUUID()} />
          <input type="hidden" name="person" value={person.id} />
          <label>
            New alias
            <input name="name" maxLength={80} required />
          </label>
          <SubmitButton variant="outline">Add alias</SubmitButton>
        </RetainedForm>
        <ul className="alias-list">
          {person.aliases?.map((a) => (
            <li key={a.id}>
              <span>{a.alias}</span>
              <RetainedForm action={savePhase2Inline}>
                <input type="hidden" name="op" value="alias_remove" />
                <input type="hidden" name="id" value={a.id} />
                <input type="hidden" name="person" value={person.id} />
                <SubmitButton variant="outline">Remove alias</SubmitButton>
              </RetainedForm>
            </li>
          ))}
        </ul>
        <details>
          <summary>Archive contact</summary>
          <p className="muted">
            The contact disappears from new loan choices. Existing debts and
            history stay available.
          </p>
          <RetainedForm action={savePhase2Inline}>
            <input type="hidden" name="op" value="person_archive" />
            <input type="hidden" name="id" value={person.id} />
            <SubmitButton variant="destructive">Archive person</SubmitButton>
          </RetainedForm>
        </details>
      </div>
    </details>
  );
}
export function StyleForm({
  kind,
  id,
  icon,
  color,
}: {
  kind: "category" | "group";
  id: string;
  icon?: string | null;
  color?: string | null;
}) {
  return (
    <RetainedForm action={saveStyle} className="form-grid">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="request" value={randomUUID()} />
      <StylePicker
        kind={kind}
        icon={icon ?? (kind === "group" ? "house" : "other")}
        color={color ?? "blue"}
      />
      <SubmitButton variant="outline">Save appearance</SubmitButton>
    </RetainedForm>
  );
}
