import { z } from "zod";
import { isCalendarDate } from "./dates.ts";
import { parsePaise, maxPaise } from "./money.ts";
import { normalizeNote } from "./notes.ts";
import { allocateShares, splitMethods, splitValue } from "./splits.ts";
import type { CategoryContext } from "./categories.ts";

export const webKinds = [
  "personal_add",
  "shared",
  "lend",
  "borrow",
  "receive",
  "repay",
  "net",
] as const;
export type WebKind = (typeof webKinds)[number];
export type WebDependencies = {
  obligations?: { id: string; remaining: string | number }[];
  category?: { id: string; name: string; archived: string | null } | null;
  personal_categories?: { id: string; name: string; archived: string | null }[];
  people: { id: string; name: string; archived: string | null }[];
  group: {
    id: string;
    name: string;
    archived: string | null;
    members: { id: string; name: string; archived: boolean }[];
  } | null;
};
export type WebState = {
  status:
    | "editing"
    | "pending"
    | "saved"
    | "cancelled"
    | "expired"
    | "stale"
    | "closed"
    | "error";
  token?: string;
  message?: string;
  result?: { id?: string; ids?: string[] };
  dependencies?: WebDependencies;
  balances?: { id: string; receivable: string; payable: string }[];
  duplicates?: {
    id: string;
    description: string;
    note: string | null;
    category: string;
    occurred_on: string;
    paise: string;
  }[];
};
export function webPayload(form: FormData, context: CategoryContext) {
  const kind = z.enum(webKinds).parse(form.get("kind"));
  const description = z
      .string()
      .trim()
      .min(1)
      .max(200)
      .parse(form.get("description")),
    date = z.string().refine(isCalendarDate).parse(form.get("date")),
    note = normalizeNote(form.get("note"));
  const category = context.categories.find(
    (c) => !c.archived && c.id === form.get("category_id"),
  );
  const amount = () =>
    parsePaise(z.string().parse(form.get("amount"))).toString();
  const expected = z
    .object({
      people: z
        .array(
          z.object({
            id: z.uuid(),
            name: z.string().max(80),
            archived: z.boolean(),
          }),
        )
        .max(20),
      group: z
        .object({
          id: z.uuid(),
          name: z.string().max(80),
          members: z.array(z.uuid()).max(20),
        })
        .nullable(),
      replacement: z
        .object({ id: z.uuid(), version: z.number().int().positive() })
        .nullable()
        .optional(),
    })
    .parse(
      JSON.parse(
        z.string().parse(form.get("expected") ?? '{"people":[],"group":null}'),
      ),
    );
  const nullableId = (value: unknown) =>
    value === "self" || value === "" || value === null
      ? null
      : z.uuid().parse(value);
  if (kind === "personal_add") {
    if (!category) throw Error("Choose an active category.");
    return {
      kind,
      payload: {
        items: [
          {
            description,
            occurred_on: date,
            paise: amount(),
            category: category.name,
            category_id: category.id,
            note,
            coverage:
              z
                .string()
                .trim()
                .max(120)
                .parse(form.get("coverage") ?? "") || null,
          },
        ],
      },
    };
  }
  if (kind === "shared") {
    if (!category) throw Error("Choose an active category.");
    const participants = z
      .array(z.string())
      .min(2)
      .max(20)
      .parse(form.getAll("participant"));
    if (
      new Set(participants).size !== participants.length ||
      !participants.includes("self")
    )
      throw Error("Include Me once and choose unique participants.");
    const method = z.enum(splitMethods).parse(form.get("method")),
      payer = nullableId(form.get("payer")),
      total = amount();
    if (!participants.includes(payer ?? "self"))
      throw Error("Choose a payer from these participants.");
    const values = participants.map((id) =>
      splitValue(method, z.string().parse(form.get("share_" + id) ?? "")),
    );
    allocateShares(BigInt(total), method, values);
    const newPeople = z
      .array(
        z
          .object({ id: z.uuid(), name: z.string().trim().min(1).max(80) })
          .strict(),
      )
      .max(19)
      .parse(JSON.parse(z.string().parse(form.get("new_people") ?? "[]")));
    if (
      newPeople.some((p) => !participants.includes(p.id)) ||
      new Set(newPeople.map((p) => p.id)).size !== newPeople.length
    )
      throw Error("Choose only participating one-time contacts.");
    return {
      kind,
      payload: {
        description,
        date,
        amount: total,
        category: category.name,
        category_id: category.id,
        note,
        coverage:
          z
            .string()
            .trim()
            .max(120)
            .parse(form.get("coverage") ?? "") || null,
        payer,
        group: nullableId(form.get("group")),
        replaces: nullableId(form.get("replaces")),
        method,
        shares: participants.map((id, i) => ({
          person_id: nullableId(id),
          value: values[i].toString(),
        })),
        new_people: newPeople,
        expected,
      },
    };
  }
  if (kind === "lend" || kind === "borrow")
    return {
      kind,
      payload: {
        description,
        date,
        amount: amount(),
        person: z.uuid().parse(form.get("person")),
        note,
        expected,
      },
    };
  const allocations = [...form]
    .filter(
      ([key, value]) =>
        key.startsWith("allocation_") &&
        typeof value === "string" &&
        value.trim(),
    )
    .map(([key, value]) => ({
      obligation_id: z.uuid().parse(key.slice(11)),
      paise: parsePaise(z.string().parse(value)).toString(),
    }));
  if (
    allocations.length < 1 ||
    allocations.length > 20 ||
    new Set(allocations.map((a) => a.obligation_id)).size !== allocations.length
  )
    throw Error("Choose one to twenty distinct allocations.");
  if (
    allocations.reduce((n, a) => n + BigInt(a.paise), 0n) >
    maxPaise * (kind === "net" ? 2n : 1n)
  )
    throw Error(
      "Selected allocations exceed the supported per-transaction amount.",
    );
  return {
    kind,
    payload: {
      description,
      date,
      note,
      person: z.uuid().parse(form.get("person")),
      allocations,
      expected,
    },
  };
}
