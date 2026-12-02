import { isCalendarDate, localDate } from "./dates.ts";
import { parsePaise } from "./money.ts";
import { categoryMatches, defaultCategoryContext, inferCategory, resemblesCategory, normalizeLabel, type CategoryContext } from "./categories.ts";
import { extractNote, splitOutsideQuotes } from "./notes.ts";
import { assertINRClause } from "./currency.ts";

export type ParsedExpense = {
  occurred_on: string; paise: string; description: string; category: string; category_id: string;
  coverage: string | null; note: string | null; explicit_category: boolean;
};
export type ParseResult<T> = { status: "valid"; value: T }
  | { status: "ambiguous" | "invalid" | "unsupported"; message: string };

class Clarification extends Error {}
const debtIntent = /\b(?:split|borrow(?:ed|ing)?|lent|lend(?:ing)?|repay(?:ment|ing)?|repaid|returned|settle(?:ment)?|balance|paid\s+me|i\s+paid|owes?|owed)\b/i;
const numeric = "₹?\\s*\\d[\\d,]*(?:\\.\\d+)?";

export function parseGroupedMoney(raw: string) {
  const amount = raw.replace(/^₹\s*/u, "").trim();
  const integer = amount.split(".")[0];
  if (integer.includes(",") && !/^[1-9]\d{0,2}(?:,\d{3})+$/u.test(integer)
    && !/^[1-9]\d?(?:,\d{2})+,\d{3}$/u.test(integer)) throw new Error("Check the thousands separators.");
  return parsePaise(amount.replace(/,/gu, ""));
}

function parseOne(financial: string, date: string, context: CategoryContext, note: string | null): ParsedExpense {
  assertINRClause(financial);
  const fields = financial.split("|").map(s => s.trim());
  if (fields.length > 3) throw new Error("Use description | category | coverage.");
  let clause = fields[0].replace(/^spent\s+/iu, "");
  const first = new RegExp("^(" + numeric + ")\\s+(?:on\\s+)?(.+)$", "iu").exec(clause);
  const last = first ? null : new RegExp("^(.+?)\\s+(" + numeric + ")$", "iu").exec(clause);
  if (!first && !last) throw new Error("Enter an amount and description, for example 150 lunch.");
  const amount = first ? first[1] : last![2];
  clause = (first ? first[2] : last![1]).trim();
  let explicit = fields[1] || undefined;
  if (!explicit) {
    const comma = clause.lastIndexOf(",");
    if (comma >= 0) {
      const suffix = clause.slice(comma + 1).trim(), matches = categoryMatches(suffix, context);
      if (matches.length === 1) { explicit = suffix; clause = clause.slice(0, comma).trim(); }
      else if (matches.length > 1 || resemblesCategory(suffix, context)||context.categories.some(c=>c.archived&&[c.name,...c.aliases].some(label=>normalizeLabel(label)===normalizeLabel(suffix)))) throw new Clarification("Clarify the category after the comma; choose an active category.");
    }
  }
  if (!clause || [...clause].length > 200 || clause.includes('"')) throw new Error("Enter a description of at most 200 characters.");
  if (/\b\d+(?:[.,-]\d+)*\b/u.test(clause)) throw new Clarification("There is more than one possible amount or date. Use a complete separate entry for each purchase.");
  if(!explicit){const exact=categoryMatches(clause,context);if(exact.length>1)throw new Clarification("This description matches more than one category. Choose one explicitly.");if(exact.length===1)explicit=clause;}
  const matches = explicit ? categoryMatches(explicit, context) : [];
  if (explicit && matches.length !== 1) throw new Clarification("Choose one active category name or alias.");
  const category = explicit ? matches[0] : inferCategory(clause, context);
  if (!category) throw new Clarification("No active category is available; check /categories.");
  const coverage = fields[2] || null;
  if (coverage && coverage.length > 120) throw new Error("Coverage has at most 120 characters.");
  return { occurred_on: date, paise: parseGroupedMoney(amount).toString(), description: clause,
    category: category.name, category_id: category.id, coverage, note, explicit_category: !!explicit };
}

export function parsePersonalInput(input: string, instant: Date, context = defaultCategoryContext): ParseResult<ParsedExpense[]> {
  try {
    if ([...input].length > 1000) throw new Error("Send at most 1,000 characters.");
    const explicit = /^\/add(?:@\w+)?\s+/iu.test(input);
    const text = input.trim().replace(/^\/add(?:@\w+)?\s+/iu, "");
    if (text.startsWith("/")) return { status: "unsupported", message: "Use a supported command or an expense such as 150 lunch." };
    const batches = splitOutsideQuotes(text, c => c === ";" || c === "\n").map(s => s.trim());
    if (batches.some(s => !s)) throw new Error("Remove empty entries from the batch.");
    let day = localDate(instant);
    const result: ParsedExpense[] = [];
    for (const batch of batches) {
      const extracted = extractNote(batch);
      if (!explicit && debtIntent.test(extracted.financial)) return { status: "unsupported", message: "This is a split or debt action. Clarify its people, amount and direction before saving." };
      // No 'and' splitting after a note starts; quoted/unquoted note content is metadata.
      const clauses = extracted.note !== null || batch.includes(":") ? [extracted.financial]
        : extracted.financial.split(/\s+and\s+(?=(?:(?:today|yesterday|\d{4}-\d{2}-\d{2})\s+)?(?:spent\s+)?₹?\s*\d)/iu);
      for (let clause of clauses) {
        const prefix = /^(today|yesterday|\d{4}-\d{2}-\d{2})\s+/iu.exec(clause);
        if (prefix) {
          const word = prefix[1].toLowerCase();
          day = word === "today" ? localDate(instant) : word === "yesterday" ? localDate(new Date(instant.valueOf() - 86400000)) : word;
          if (!isCalendarDate(day)) throw new Error("Enter a valid calendar date.");
          clause = clause.slice(prefix[0].length).trim();
          if (/^(today|yesterday|\d{4}-\d{2}-\d{2})\b/iu.test(clause)) throw new Clarification("Choose one date per entry.");
        }
        result.push(parseOne(clause, day, context, extracted.note));
        if (result.length > 12) throw new Error("Enter at most 12 expenses per batch.");
      }
    }
    return { status: "valid", value: result };
  } catch (error) {
    return { status: error instanceof Clarification ? "ambiguous" : "invalid", message: error instanceof Error ? error.message : "Check the entry." };
  }
}
