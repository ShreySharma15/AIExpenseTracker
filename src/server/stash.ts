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
import { stashFilterOptions } from "@/server/stash-filter-options";
import { comparablePeriods } from "@/domain/insights";
import { cache } from "react";
export const resolvedStashRange = cache(async (query: Query) => {
  if (query.period !== "alltime") return stashRange(query);
  const { db, owner } = await ownerSession();
  const bounds = await db.rpc("phase262_ledger_bounds", {
    p_owner: owner,
    p_status: stashFilters(query).status,
  });
  if (bounds.error)
    throw Error("All-time dates unavailable. Check migration 021 and retry.");
  const v = z
    .object({ first: z.string().nullable(), today: z.string() })
    .parse(bounds.data);
  return stashRange(query, v.today, v.first);
});

export async function stashData(
  query: Query = {},
  profile: "home" | "ledger" | "insights" | "reports" = "home",
) {
  const session = await ownerSession(),
    { db, owner } = session;
  const range = await resolvedStashRange(query),
    filter = stashFilters(query);
  const shared = phase2Enabled();
  if (!shared) filter.type = "personal";
  const page =
    typeof query.page === "string" && /^\d{1,4}$/u.test(query.page)
      ? Math.min(Number(query.page), 4000)
      : 0;
  const [result, previous, context, balances, groups, options, detailResult] =
    await Promise.all([
      db.rpc("phase26_read", {
        p_owner: owner,
        p_start: range.start,
        p_end: range.end,
        p_filter: filter,
        p_limit: 25,
        p_offset: page * 25,
      }),
      (profile === "home" || profile === "insights") &&
      range.period !== "alltime"
        ? db.rpc("phase26_read", {
            p_owner: owner,
            p_start: range.previousStart,
            p_end: range.previousEnd,
            p_filter: filter,
            p_limit: 1,
          })
        : null,
      profile !== "home"
        ? categoryContext(db, owner)
        : { categories: [], learned: {} },
      shared && profile === "home"
        ? db.rpc("phase25_balances", { p_owner: owner, p_limit: 5 })
        : null,
      shared && profile === "home"
        ? db.rpc("phase26_groups", {
            p_owner: owner,
            p_start: range.start,
            p_end: range.end,
            p_limit: 3,
          })
        : null,
      profile !== "home"
        ? stashFilterOptions(db, owner, filter)
        : { people: [], groups: [] },
      profile === "ledger" && z.uuid().safeParse(query.detail).success
        ? db.rpc("phase26_detail", { p_owner: owner, p_id: query.detail })
        : null,
    ]);
  if (result.error)
    throw Error(
      "Stash data is unavailable. The reviewed additive migration must be installed before release.",
    );
  const data = readSchema.parse(result.data),
    prior =
      !previous || previous.error ? null : readSchema.parse(previous.data);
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
    options,
    detailResult,
    groups:
      groups && !groups.error
        ? z.array(groupSchema).parse(groups.data.items)
        : [],
    balances:
      !balances || balances.error ? null : balanceSchema.parse(balances.data),
  };
}

/** Independent reporting reads start alongside the main read, not after it. */
export async function stashInsightReads(query: Query) {
  const { db, owner } = await ownerSession(),
    range = await resolvedStashRange(query),
    filter = stashFilters(query);
  if (!phase2Enabled()) filter.type = "personal";
  const year = range.month.slice(0, 4),
    yearEnd = (Number(year) + 1).toString().padStart(4, "0") + "-01-01";
  const windows = comparablePeriods(
    range.start,
    range.end,
    range.previousStart,
    range.previousEnd,
    range.today,
  );
  const groupPage =
    typeof query.group_page === "string" && /^\d{1,4}$/u.test(query.group_page)
      ? Math.min(Number(query.group_page), 4000)
      : 0;
  return Promise.all([
    range.period !== "alltime"
      ? db.rpc("phase26_read", {
          p_owner: owner,
          p_start: year + "-01-01",
          p_end: yearEnd,
          p_filter: filter,
          p_limit: 1,
        })
      : null,
    db.rpc("phase26_group_reports", {
      p_owner: owner,
      p_start: range.start,
      p_end: range.end,
      p_filter: filter,
      p_limit: 20,
      p_offset: groupPage * 20,
    }),
    windows.partial && range.period !== "alltime"
      ? db.rpc("phase26_read", {
          p_owner: owner,
          p_start: windows.start,
          p_end: windows.end,
          p_filter: filter,
          p_limit: 1,
        })
      : null,
    windows.partial && range.period !== "alltime"
      ? db.rpc("phase26_read", {
          p_owner: owner,
          p_start: windows.previousStart,
          p_end: windows.previousEnd,
          p_filter: filter,
          p_limit: 1,
        })
      : null,
  ] as const);
}
