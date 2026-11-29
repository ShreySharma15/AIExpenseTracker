"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { expenseItem } from "@/domain/expense";
import { ownerSession } from "@/lib/supabase/server";
import { categoryContext, mutate25, personalForm, phase25Enabled } from "@/server/phase25";

export async function saveExpense(form: FormData) {
  const { db, owner } = await ownerSession();
  const month = String(form.get("month") ?? "");
  const path = /^\d{4}-(0[1-9]|1[0-2])$/.test(month) ? "/?month=" + month : "/?";
  const back = (flag: string) => path + (path.endsWith("?") ? "" : "&") + flag + "=1";
  let error;
  if (phase25Enabled()) {
    try {
      const action = form.get("action");
      const context = await categoryContext(db, owner);
      if (action === "create") {
        const request = z.uuid().parse(form.get("request"));
        ({ error } = await mutate25(db, owner, "web25:" + request, "personal_add", { items: [personalForm(form, context)] }));
      } else if (action === "edit" || action === "void") {
        const id = z.uuid().parse(form.get("id")), version = z.coerce.number().int().positive().parse(form.get("version"));
        const { data: original } = await db.from("active_expenses").select("category,category_id").eq("id", id).maybeSingle();
        const formContext = original?.category === form.get("category") ? { ...context,
          categories: context.categories.map(c => c.id === original.category_id ? { ...c, archived: false } : c),
        } : context;
        const patch=action==="edit"?personalForm(form,formContext):null;
        ({ error } = await mutate25(db, owner, `web25:${action}:${id}:${version}`, action === "edit" ? "personal_edit" : "personal_void", {
          id, version, ...(patch ? { patch, learn:original?.category_id!==patch.category_id } : {}),
        }));
      } else throw new Error("Invalid action");
    } catch { redirect(back("invalid")); }
    if (error) redirect(back(error.code === "40001" ? "stale" : "failed"));
    redirect(back("saved"));
  }
  try {
    const action = form.get("action");
    const item = action === "void" ? null : expenseItem(Object.fromEntries(form));
    if (action === "create" && item) {
      const request = z.uuid().parse(form.get("request"));
      ({ error } = await db.rpc("add_expenses", { p_owner: owner, p_source: "dashboard:" + request, p_items: [item] }));
    } else if (action === "edit" || action === "void") {
      const id = z.uuid().parse(form.get("id"));
      const version = z.coerce.number().int().positive().parse(form.get("version"));
      ({ error } = await db.rpc("change_expense", { p_owner: owner, p_id: id, p_version: version, p_item: item }));
    } else {
      throw new Error("Invalid action");
    }
  } catch {
    redirect(back("invalid"));
  }
  if (error) redirect(back(error.code === "40001" ? "stale" : "failed"));
  redirect(back("saved"));
}
