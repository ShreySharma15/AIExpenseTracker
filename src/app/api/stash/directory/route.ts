import { NextResponse } from "next/server";
import { z } from "zod";
import { sessionClient } from "@/lib/supabase/server";
import { phase2Enabled } from "@/server/phase2";
const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
export async function GET(request: Request) {
  const db = await sessionClient(),
    auth = await db.auth.getUser();
  if (auth.error || auth.data.user?.id !== process.env.APP_OWNER_USER_ID)
    return new NextResponse(null, { status: 401, headers });
  if (!phase2Enabled()) return new NextResponse(null, { status: 404, headers });
  const params = new URL(request.url).searchParams;
  if ([...params.keys()].some((k) => params.getAll(k).length !== 1))
    return new NextResponse(null, { status: 400, headers });
  const input = z
    .object({
      kind: z.enum(["people", "groups", "debts"]),
      q: z.string().max(80).default(""),
      person: z.uuid().optional(),
      offset: z.coerce.number().int().min(0).max(100000).default(0),
      archived: z.enum(["true", "false"]).default("false"),
    })
    .strict()
    .safeParse(Object.fromEntries(params));
  if (!input.success) return new NextResponse(null, { status: 400, headers });
  const p = input.data;
  if (p.kind === "debts" && !p.person)
    return new NextResponse(null, { status: 400, headers });
  const result = await db.rpc(
    p.kind === "debts" ? "phase25_debts" : "phase25_directory",
    {
      p_owner: auth.data.user!.id,
      p_limit: 20,
      p_offset: p.offset,
      ...(p.kind === "debts"
        ? { p_person: p.person }
        : { p_kind: p.kind, p_query: p.q, p_archived: p.archived === "true" }),
    },
  );
  let balance;
  if (p.kind === "debts" && !result.error) {
    const fresh = await db
      .from("phase2_balances")
      .select("receivable_paise,payable_paise")
      .eq("owner_id", auth.data.user!.id)
      .eq("person_id", p.person!)
      .maybeSingle();
    if (fresh.error)
      return new NextResponse(
        "Outstanding amounts unavailable. Retry safely.",
        { status: 503, headers },
      );
    balance = fresh.data ?? { receivable_paise: "0", payable_paise: "0" };
  }
  return result.error
    ? new NextResponse("Directory unavailable. Retry safely.", {
        status: 503,
        headers,
      })
    : NextResponse.json(
        { ...result.data, ...(balance ? { balance } : {}) },
        { headers },
      );
}
