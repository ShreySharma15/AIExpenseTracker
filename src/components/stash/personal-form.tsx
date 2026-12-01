import { randomUUID } from "node:crypto";
import { saveExpense } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { NoteField } from "@/components/note-field";
import type { Entry } from "@/domain/stash";
import { PersonalEditor } from "./personal-editor";
export function PersonalForm({
  month,
  today,
  categories,
  row,
}: {
  month: string;
  today: string;
  categories: readonly { id: string; name: string; archived?: boolean }[];
  row?: Entry;
}) {
  if (row)
    return <PersonalEditor key={row.id} row={row} categories={categories} />;
  return (
    <form action={saveExpense} className="form-grid">
      <input type="hidden" name="month" value={month} />
      <input type="hidden" name="request" value={randomUUID()} />
      <label className="full-width">
        Amount (₹)
        <input
          className="amount-input"
          name="amount"
          inputMode="decimal"
          pattern="[0-9]{1,10}(\.[0-9]{1,2})?"

          placeholder="0.00"
          required
        />
      </label>
      <label className="full-width">
        Description
        <input
          name="description"

          placeholder="e.g. Lunch, groceries"
          maxLength={200}
          required
        />
      </label>
      <label>
        Category
        <select name="category" defaultValue="Other">
          {[
            ...new Set([
              ...categories.filter((c) => !c.archived).map((c) => c.name),
            ]),
          ].map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </label>
      <label>
        Date
        <input name="occurred_on" type="date" defaultValue={today} required />
      </label>
      <label className="full-width">
        Coverage (optional)
        <input
          name="coverage"
          defaultValue=""
          maxLength={120}
          placeholder="A label, not a recurring payment"
        />
      </label>
      <NoteField wide />
      <Button type="submit" name="action" value="create" className="full-width">
        Add expense
      </Button>
    </form>
  );
}
