"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { ownerSession } from "@/lib/supabase/server";
import { categoryContext, phase25Enabled } from "@/server/phase25";
import { phase2Enabled } from "@/server/phase2";
import { webPayload, type WebState } from "@/domain/web-entry";

export async function submitStash(
  _previous: WebState,
  form: FormData,
): Promise<WebState> {
  const { db, owner } = await ownerSession();
  try {
    const intent = z
      .enum(["prepare", "confirm", "cancel"])
      .parse(form.get("intent") ?? "prepare");
    if (!phase25Enabled() && intent !== "cancel")
      return {
        status: "error",
        message:
          "Enhanced entry is paused. Cancel this draft; no changes were made.",
      };
    let response;
    if (intent !== "prepare") {
      const token = z.uuid().parse(form.get("token"));
      if (!phase2Enabled() && intent !== "cancel") {
        const row = await db.rpc("phase26_web_status", {
          p_owner: owner,
          p_token: token,
        });
        if (row.error || row.data?.action !== "personal_add")
          return {
            status: "error",
            message: "Shared expenses and debts are paused. Cancel this draft.",
          };
      }
      response =
        intent === "cancel"
          ? await db.rpc("phase26_web_finish", {
              p_owner: owner,
              p_token: token,
              p_cancel: true,
            })
          : await db.rpc("phase26_web_confirm", {
              p_owner: owner,
              p_token: token,
              p_cancel: false,
              p_duplicate_ids: z
                .array(z.uuid())
                .max(1)
                .parse(JSON.parse(String(form.get("duplicate_ids") ?? "[]"))),
            });
    } else {
      const parsed = webPayload(form, await categoryContext(db, owner));
      if (parsed.kind === "personal_add") {
        const policy = await db.rpc("phase26_review_policy", {
          p_owner: owner,
        });
        if (policy.error || policy.data !== 2)
          return {
            status: "error",
            message:
              "Personal expense confirmation is unavailable in this environment. No expense was saved. Please contact the owner before retrying.",
          };
      }
      if (parsed.kind !== "personal_add" && !phase2Enabled())
        return {
          status: "error",
          message: "Shared expenses and debts are paused.",
        };
      response = await db.rpc("phase26_web_prepare", {
        p_owner: owner,
        p_source: "web26:" + z.uuid().parse(form.get("request")),
        p_action: parsed.kind,
        p_payload: parsed.payload,
      });
    }
    if (response.error)
      return {
        status: "error",
        message:
          response.error.code === "40001"
            ? "A selected record changed. Cancel and review the current values."
            : response.error.code === "23514"
              ? "Check allocations, outstanding balances and linked repayments. No partial transaction was saved."
              : "Could not save. Your input is retained. Check the selected records and connection before retrying.",
      };
    const result = response.data as WebState;
    if (result.status === "saved")
      for (const path of [
        "/",
        "/transactions",
        "/people",
        "/insights",
        "/reports",
      ])
        revalidatePath(path);
    return result;
  } catch {
    return {
      status: "error",
      message:
        "Check the required fields, date, category, amounts and allocations. Your input is retained.",
    };
  }
}
