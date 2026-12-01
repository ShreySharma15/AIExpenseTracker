"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { ownerSession } from "@/lib/supabase/server";
import {
  categoryContext,
  personalForm,
  phase25Enabled,
} from "@/server/phase25";
export async function editPersonal(form: FormData): Promise<{
  status: "saved" | "stale" | "error";
  message: string;
  version?: number;
}> {
  const { db, owner } = await ownerSession();
  try {
    if (!phase25Enabled())
      return {
        status: "error",
        message:
          "Enhanced editing is paused. Your draft is retained; wait for the workspace to be enabled before editing custom categories or notes.",
      };
    const id = z.uuid().parse(form.get("id")),
      version = z.coerce.number().int().positive().parse(form.get("version")),
      context = await categoryContext(db, owner),
      patch = personalForm(form, context);
    const result = await db.rpc("phase26_personal_edit", {
      p_owner: owner,
      p_id: id,
      p_version: version,
      p_patch: patch,
    });
    if (!result.error && result.data?.status === "stale")
      return {
        status: "stale",
        message:
          "This expense changed or was voided. Your draft is retained. Load the current version before preparing another correction.",
      };
    if (result.error)
      return {
        status: result.error.code === "40001" ? "stale" : "error",
        message:
          result.error.code === "40001"
            ? "The expense changed while saving. Your draft is retained; review the current version."
            : "Could not save. Your draft and request identity are retained. Check the ledger before retrying.",
      };
    for (const path of ["/", "/transactions", "/insights", "/reports"])
      revalidatePath(path);
    return {
      status: "saved",
      message: "Correction recorded. Audit history is retained.",
      version: result.data?.version,
    };
  } catch {
    return {
      status: "error",
      message:
        "Check the amount, date, active category and note length. Your draft is retained.",
    };
  }
}
