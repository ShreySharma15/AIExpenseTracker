"use server";
import { randomUUID } from "node:crypto";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ownerSession } from "@/lib/supabase/server";
import { phase25Enabled } from "@/server/phase25";
export async function saveStyle(form: FormData) {
  const { db, owner } = await ownerSession();
  let failed = false;
  const kind =
    z.enum(["category", "group"]).safeParse(form.get("kind")).data ??
    "category";
  const id = z.uuid().safeParse(form.get("id")).data;
  try {
    if (!phase25Enabled() || !id) throw Error();
    const { error } = await db.rpc("phase26_style", {
      p_owner: owner,
      p_source: "style:" + z.uuid().parse(form.get("request")),
      p_kind: kind,
      p_id: id,
      p_icon: z.string().max(20).parse(form.get("icon")),
      p_color: z.string().max(20).parse(form.get("color")),
    });
    failed = Boolean(error);
  } catch {
    failed = true;
  }
  revalidatePath("/");
  revalidatePath("/categories");
  revalidatePath("/people");
  return {
    status: failed ? "error" : "saved",
    message: failed
      ? "Could not save appearance. Your choices are retained. Reload the record if it was archived."
      : "Appearance saved.",
  };
}
export async function saveCatalog(form: FormData) {
  const { db, owner } = await ownerSession();
  let failed = false;
  try {
    if (!phase25Enabled()) throw Error();
    const op = z
      .enum(["add", "rename", "alias", "archive", "forget"])
      .parse(form.get("op"));
    const { error } = await db.rpc("phase25_category", {
      p_owner: owner,
      p_op: op,
      p_id:
        op === "forget"
          ? null
          : op === "add"
            ? z.uuid().parse(form.get("id") ?? randomUUID())
            : z.uuid().parse(form.get("id")),
      p_name:
        op === "archive"
          ? null
          : z
              .string()
              .trim()
              .min(1)
              .max(op === "forget" ? 200 : 80)
              .parse(form.get("name")),
    });
    failed = Boolean(error);
  } catch {
    failed = true;
  }
  revalidatePath("/");
  revalidatePath("/categories");
  return {
    status: failed ? "error" : "saved",
    message: failed
      ? "Could not save. Your fields are retained. Check for an existing name/alias or protected default category."
      : "Saved.",
  };
}
