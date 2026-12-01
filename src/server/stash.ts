import "server-only";
import { z } from "zod";
import { ownerSession } from "@/lib/supabase/server";
import {
  readSchema,
  stashFilters,
  stashRange,
  type Query,
} from "@/domain/stash";
import { categoryContext } from "@/server/phase25";
import { phase2Enabled } from "@/server/phase2";

export async function stashData(query: Query = {}) {
  const session = await ownerSession(),
    { db, owner } = session;
  const range = stashRange(query),
    filter = stashFilters(query);
  const shared = phase2Enabled();
  if (!shared) filter.type = "personal";
  const page =
    typeof query.page === "string" && /^\d{1,4}$/u.test(query.page)
      ? Math.min(Number(query.page), 4000)
      : 0;
  const [result, previous, context, balances, groups] = await Promise.all([
    db.rpc("phase26_read", {
      p_owner: owner,
      p_start: range.start,
      p_end: range.end,
      p_filter: filter,
      p_limit: 25,
      p_offset: page * 25,
    }),
    db.rpc("phase26_read", {
      p_owner: owner,
      p_start: range.previousStart,
      p_end: range.previousEnd,
      p_filter: filter,
      p_limit: 1,
    }),
    categoryContext(db, owner),
    shared ? db.rpc("phase25_balances", { p_owner: owner, p_limit: 5 }) : null,
    shared
      ? db.rpc("phase26_groups", {
          p_owner: owner,
          p_start: range.start,
          p_end: range.end,
          p_limit: 3,
        })
      : null,
  ]);
  if (result.error)
    throw Error(
      "Stash data is unavailable. The reviewed additive migration must be installed before release.",
    );
  const data = readSchema.parse(result.data),
    prior = previous.error ? null : readSchema.parse(previous.data);
  const balanceSchema = z.object({
    receivable_paise: z.string(),
    payable_paise: z.string(),
    items: z.array(
      z.object({
        person_id: z.uuid(),
        display_name: z.string(),
        receivable_paise: z.string(),
        payable_paise: z.string(),
        archived_at: z.string().nullable(),
      }),
    ),
  });
  const groupSchema = z.object({
    id: z.uuid(),
    name: z.string(),
    style_icon: z.string().nullable(),
    style_color: z.string().nullable(),
    members: z.array(z.unknown()),
  });
  return {
    ...session,
    range,
    filter,
    page,
    data,
    prior,
    context,
    shared,
    groups:
      groups && !groups.error
        ? z.array(groupSchema).parse(groups.data.items)
        : [],
    balances:
      !balances || balances.error ? null : balanceSchema.parse(balances.data),
  };
}
