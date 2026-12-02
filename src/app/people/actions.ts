"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isCalendarDate } from "@/domain/dates";
import { categories } from "@/domain/expense";
import { parsePaise } from "@/domain/money";
import { allocateShares, splitMethods, splitValue } from "@/domain/splits";
import { phase2Session } from "@/server/phase2";
import { categoryContext, mutate25, phase25Enabled } from "@/server/phase25";
import { categoryMatches } from "@/domain/categories";
import { normalizeNote } from "@/domain/notes";

const name = z.string().trim().min(1).max(80);
const description = z.string().trim().min(1).max(200);
const date = z.string().refine(isCalendarDate);
const uuid = z.uuid();
const maybeId = (input: FormDataEntryValue | null) =>
  input ? uuid.parse(input) : null;
const personId = (input: unknown) =>
  input === "self" ? null : uuid.parse(input);

async function performPhase2(form: FormData) {
  const { db, owner } = await phase2Session();
  let result: string = "saved";
  try {
    const op = form.get("op");
    const enhanced = phase25Enabled();
    if (op === "shared_metadata" && enhanced) {
      const id=uuid.parse(form.get('id')),version=z.coerce.number().int().positive().parse(form.get('version'));
      const patch={description:description.parse(form.get('description')),category_id:uuid.parse(form.get('category_id')),
        occurred_on:date.parse(form.get('date')),note:normalizeNote(form.get('note')),
        coverage:z.string().trim().max(120).parse(form.get('coverage')??'')||null};
      const {error}=await mutate25(db,owner,`web261:metadata:${id}:${version}`,'shared_metadata',{id,version,patch});
      if(error)result=error.code==='40001'?'stale':'failed';
    } else if (op === "note" && enhanced) {
      const id = uuid.parse(form.get("id")),
        version = z.coerce.number().int().positive().parse(form.get("version"));
      const { error } = await mutate25(
        db,
        owner,
        `web25:note:${id}:${version}`,
        "note",
        { id, version, note: normalizeNote(form.get("note")) },
      );
      if (error) result = error.code === "40001" ? "stale" : "failed";
    } else if (op === "person") {
      const { error } = await db.from("people").upsert(
        {
          owner_id: owner,
          id: uuid.parse(form.get("id")),
          display_name: name.parse(form.get("name")),
          is_saved: form.get("saved") === "on",
        },
        { onConflict: "id", ignoreDuplicates: true },
      );
      if (error) result = "failed";
    } else if (op === "person_edit") {
      const { error } = await db
        .from("people")
        .update({
          display_name: name.parse(form.get("name")),
          is_saved: form.get("saved") === "on",
        })
        .eq("owner_id", owner)
        .eq("id", uuid.parse(form.get("id")))
        .is("archived_at", null);
      if (error) result = "failed";
    } else if (op === "person_archive") {
      const { error } = await db
        .from("people")
        .update({ archived_at: new Date().toISOString() })
        .eq("owner_id", owner)
        .eq("id", uuid.parse(form.get("id")))
        .is("archived_at", null);
      if (error) result = "failed";
    } else if (op === "alias_add" || op === "alias_remove") {
      const id = uuid.parse(form.get("id"));
      const { error } =
        op === "alias_add"
          ? await db.from("person_aliases").upsert(
              {
                id,
                owner_id: owner,
                person_id: uuid.parse(form.get("person")),
                alias: name.parse(form.get("name")),
              },
              { onConflict: "id", ignoreDuplicates: true },
            )
          : await db
              .from("person_aliases")
              .delete()
              .eq("owner_id", owner)
              .eq("id", id);
      if (error) result = "failed";
    } else if (op === "group" || op === "group_archive") {
      const archive = op === "group_archive";
      const { error } = await db.rpc("save_expense_group", {
        p_id: uuid.parse(form.get("id")),
        p_name: archive ? null : name.parse(form.get("name")),
        p_members: archive
          ? []
          : z.array(uuid).min(1).max(20).parse(form.getAll("member")),
        p_archived: archive,
      });
      if (error) result = "failed";
    } else if (op === "shared") {
      if (form.get("replaces"))
        throw new Error("Use the versioned replacement review in Add expense.");
      const method = z.enum(splitMethods).parse(form.get("method"));
      const inputs = z
        .array(z.string())
        .min(2)
        .max(20)
        .parse(form.getAll("participant"));
      const total = parsePaise(z.string().parse(form.get("amount")));
      const values = inputs.map((id) =>
        splitValue(method, z.string().parse(form.get("share_" + id) ?? "")),
      );
      allocateShares(total, method, values);
      const context = enhanced ? await categoryContext(db, owner) : undefined;
      const selectedId = form.get("category_id");
      const categoryText =
        selectedId === null ? z.string().parse(form.get("category")) : "";
      const choices = enhanced
        ? selectedId === null
          ? categoryMatches(categoryText, context!)
          : context!.categories.filter(
              (c) => !c.archived && c.id === selectedId,
            )
        : [];
      if (enhanced && choices.length !== 1)
        throw new Error("Choose an active category");
      const args = {
        p_source: "dashboard:" + uuid.parse(form.get("request")),
        p_date: date.parse(form.get("date")),
        p_description: description.parse(form.get("description")),
        p_category: enhanced
          ? choices[0].name
          : z.enum(categories).parse(categoryText),
        p_total: total.toString(),
        p_payer: personId(form.get("payer")),
        p_group: maybeId(form.get("group")),
        p_replaces: maybeId(form.get("replaces")),
        p_method: method,
        p_shares: inputs.map((id, i) => ({
          person_id: personId(id),
          value: values[i].toString(),
        })),
      };
      const { error } = enhanced
        ? await mutate25(db, owner, args.p_source, "shared", {
            date: args.p_date,
            description: args.p_description,
            category: args.p_category,
            amount: args.p_total,
            payer: args.p_payer,
            group: args.p_group,
            replaces: args.p_replaces,
            method: args.p_method,
            shares: args.p_shares,
            note: normalizeNote(form.get("note")),
          })
        : await db.rpc("record_shared_expense", args);
      if (error)
        result =
          error.code === "23514"
            ? "linked"
            : error.code === "40001"
              ? "stale"
              : "failed";
    } else if (op === "loan") {
      const args = {
        p_source: "dashboard:" + uuid.parse(form.get("request")),
        p_date: date.parse(form.get("date")),
        p_description: description.parse(form.get("description")),
        p_kind: z.enum(["lend", "borrow"]).parse(form.get("kind")),
        p_person: uuid.parse(form.get("person")),
        p_amount: parsePaise(z.string().parse(form.get("amount"))).toString(),
      };
      const { error } = enhanced
        ? await mutate25(db, owner, args.p_source, args.p_kind, {
            date: args.p_date,
            description: args.p_description,
            person: args.p_person,
            amount: args.p_amount,
            note: normalizeNote(form.get("note")),
          })
        : await db.rpc("record_phase2_loan", args);
      if (error) result = "failed";
    } else if (op === "settlement") {
      const allocations = [...form].filter(
        ([key, value]) =>
          key.startsWith("allocation_") &&
          typeof value === "string" &&
          value.trim() !== "",
      );
      if (allocations.length < 1 || allocations.length > 20)
        throw new Error("Choose allocations.");
      const args = {
        p_source: "dashboard:" + uuid.parse(form.get("request")),
        p_date: date.parse(form.get("date")),
        p_description: description.parse(form.get("description")),
        p_kind: z.enum(["receive", "repay", "net"]).parse(form.get("kind")),
        p_allocations: allocations.map(([key, value]) => ({
          obligation_id: uuid.parse(key.slice("allocation_".length)),
          paise: parsePaise(z.string().parse(value)).toString(),
        })),
      };
      const { error } = enhanced
        ? await mutate25(db, owner, args.p_source, args.p_kind, {
            date: args.p_date,
            description: args.p_description,
            allocations: args.p_allocations,
            note: normalizeNote(form.get("note")),
          })
        : await db.rpc("record_phase2_settlement", args);
      if (error) result = "allocation";
    } else if (op === "void") {
      const id = uuid.parse(form.get("id"));
      const { error } = enhanced
        ? await mutate25(db, owner, "web25:void:" + id, "void", { id })
        : await db.rpc("void_phase2_event", { p_id: id });
      if (error) result = error.code === "23514" ? "linked" : "failed";
    } else {
      result = "invalid";
    }
  } catch {
    result = "invalid";
  }
  const op = form.get("op");
  const person = z
    .uuid()
    .safeParse(
      op === "person" || op === "person_edit" || op === "person_archive"
        ? form.get("id")
        : form.get("person"),
    ).data;
  const group = z.uuid().safeParse(op === "group" ? form.get("id") : null).data;
  return { result, person, group };
}
export async function savePhase2(form: FormData) {
  const { result, person, group } = await performPhase2(form);
  redirect(
    "/people?" +
      (person
        ? "person=" + person + "&"
        : group
          ? "group=" + group + "&"
          : "") +
      "status=" +
      result,
  );
}
export async function savePhase2Inline(form: FormData) {
  if (
    ![
      "person",
      "person_edit",
      "person_archive",
      "alias_add",
      "alias_remove",
      "group",
      "group_archive",
      "note",
      "shared_metadata",
    ].includes(String(form.get("op")))
  )
    return {
      status: "error",
      message:
        "Use the reviewed financial form for this operation. Your fields are retained.",
    };
  const { result } = await performPhase2(form);
  if (result === "saved") {
    revalidatePath("/people");
    revalidatePath("/");
    revalidatePath("/transactions");
    revalidatePath("/insights");
    revalidatePath("/reports");
    revalidatePath("/search");
    return { status: "saved", message: "Saved." };
  }
  return {
    status: "error",
    message:
        "Could not save. Your fields are retained. Check the current version, unique names/aliases, active saved members and connection, then retry.",
  };
}
