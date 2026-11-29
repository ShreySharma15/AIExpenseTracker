import "server-only";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { CategoryContext } from "@/domain/categories";
import { categoryMatches } from "@/domain/categories";
import { isCalendarDate } from "@/domain/dates";
import { parsePaise } from "@/domain/money";
import { normalizeNote } from "@/domain/notes";

export const phase25Enabled = () => process.env.EXPENSE_PHASE_2_5_ENABLED === "true";
const contextSchema = z.object({
  categories: z.array(z.object({ id: z.uuid(), name: z.string().min(1).max(80), aliases: z.array(z.string()), archived: z.boolean() })),
  learned: z.record(z.string(), z.uuid()),
});

export async function categoryContext(db: SupabaseClient, owner: string): Promise<CategoryContext> {
  const { data, error } = await db.rpc("phase25_context", { p_owner: owner });
  if (error) throw new Error("Category catalog unavailable. Check Phase 2.5 migrations.");
  return contextSchema.parse(data);
}

export function personalForm(form: FormData, context: CategoryContext) {
  const description = z.string().trim().min(1).max(200).parse(form.get("description"));
  const occurred_on = z.string().refine(isCalendarDate).parse(form.get("occurred_on"));
  const category = categoryMatches(z.string().parse(form.get("category")), context);
  if (category.length !== 1) throw new Error("Choose one active category.");
  return { description, occurred_on, category: category[0].name, category_id: category[0].id,
    paise: parsePaise(z.string().parse(form.get("amount"))).toString(),
    coverage: z.string().trim().max(120).parse(form.get("coverage") ?? "") || null,
    note: normalizeNote(form.get("note")),
  };
}

export async function mutate25(db: SupabaseClient, owner: string, source: string, action: string, payload: unknown) {
  return db.rpc("phase25_mutate", { p_owner: owner, p_source: source, p_action: action, p_payload: payload });
}
