import { isCalendarDate } from "./dates.ts";
import { parsePaise } from "./money.ts";
import type { WebKind } from "./web-entry.ts";

export type EntryField =
  | "amount"
  | "description"
  | "date"
  | "category"
  | "person"
  | "allocations"
  | "note"
  | "coverage"
  | "participants";
export function entryReadiness(input: {
  kind: WebKind;
  amount: string;
  description: string;
  date: string;
  category: boolean;
  person: boolean;
  note: string;
  coverage: string;
  financialWarning?: string;
  loading?: boolean;
  dependencyError?: string;
}) {
  const fields: Partial<Record<EntryField, string>> = {};
  if (input.kind !== "net") {
    try {
      parsePaise(input.amount);
    } catch {
      fields.amount = input.amount.trim()
        ? "Use a positive rupee amount, with at most two decimal places (maximum ₹9,99,99,99,999.99)."
        : "Enter the amount in rupees.";
    }
  }
  if (!input.description.trim())
    fields.description = "Add a short description.";
  else if (input.description.trim().length > 200)
    fields.description = "Keep the description within 200 characters.";
  if (!isCalendarDate(input.date)) fields.date = "Choose a valid date.";
  if (["personal_add", "shared"].includes(input.kind) && !input.category)
    fields.category = "Choose an active category.";
  if (
    ["lend", "borrow", "receive", "repay", "net"].includes(input.kind) &&
    !input.person
  )
    fields.person = "Choose a contact.";
  if ([...input.note].length > 500)
    fields.note = "Keep the optional note within 500 characters.";
  if (input.coverage.trim().length > 120)
    fields.coverage = "Keep the optional coverage label within 120 characters.";
  if (input.financialWarning && !fields.amount)
    fields[
      ["receive", "repay", "net"].includes(input.kind)
        ? "allocations"
        : "participants"
    ] = input.financialWarning;
  const summary = input.loading
    ? "Loading current contacts and outstanding amounts…"
    : input.dependencyError || Object.values(fields)[0] || "";
  return { ready: !summary, summary, fields };
}
