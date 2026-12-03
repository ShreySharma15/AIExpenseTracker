import test from "node:test";
import assert from "node:assert/strict";
import { isolatedDatabase } from "./helpers/isolated-db.ts";
import { stashRange, monthlyAverage } from "../src/domain/stash.ts";
import { shiftCalendarDay } from "../src/domain/reporting.ts";
test("all-time ignores stale month/year, requires real bounds and labels partial-month averages", () => {
  const r = stashRange(
    { period: "alltime", month: "2020-02", from: "2001-01-01" },
    "2026-12-03",
    "2024-01-15",
  );
  assert.equal(r.start, "2024-01-15");
  assert.equal(r.end, "2026-12-04");
  assert.equal(r.month, "2026-12");
  assert.match(r.label, /All time/u);
  assert.throws(() => stashRange({ period: "alltime" }, "2026-12-03"));
  assert.equal(
    stashRange({ period: "alltime" }, "2026-12-03", null).start,
    "2026-12-03",
  );
  assert.deepEqual(monthlyAverage("101", "2026-01-15", "2026-02-03"), {
    months: 2,
    paise: "51",
  });
});
test("isolated all-time owner bounds exclude future and default voids, keep exact shared/cash/category totals and reject cross-owner access", async () => {
  const owner = "26210000-0000-4000-8000-000000000001",
    other = "26210000-0000-4000-8000-000000000002",
    db = await isolatedDatabase([owner, other]);
  try {
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
      owner,
    ]);
    const invoke = async (name: string, args: unknown[]) =>
      (
        await db.query<{ v: Record<string, unknown> }>(
          `select public.${name}(${args.map((_, i) => "$" + (i + 1)).join(",")}) v`,
          args,
        )
      ).rows[0].v;
    const bounds = await invoke("phase262_ledger_bounds", [owner]);
    const today = String(bounds.today);
    assert.equal(bounds.first, null);
    await invoke("phase25_mutate", [
      owner,
      "alltime-fictional-old",
      "personal_add",
      JSON.stringify({
        items: [
          {
            occurred_on: "2024-01-15",
            paise: "101",
            description: "Fictional historical tea",
            category: "Food",
          },
        ],
      }),
    ]);
    await invoke("phase25_mutate", [
      owner,
      "alltime-fictional-future",
      "personal_add",
      JSON.stringify({
        items: [
          {
            occurred_on: shiftCalendarDay(today, 1),
            paise: "999999",
            description: "Fictional future tea",
            category: "Food",
          },
        ],
      }),
    ]);
    const current = await invoke("phase262_ledger_bounds", [owner]);
    assert.equal(current.first, "2024-01-15");
    const result = await invoke("phase26_read", [
      owner,
      current.first,
      shiftCalendarDay(today, 1),
      "{}",
      25,
      0,
    ]);
    assert.equal(result.personal_paise, "101");
    assert.equal(result.paid_paise, "101");
    assert.equal(result.total, 1);
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
      other,
    ]);
    await assert.rejects(() => invoke("phase262_ledger_bounds", [owner]));
  } finally {
    await db.close();
  }
});

test("all-time retains the complete finite ledger scope across centuries and safe unused comparison dates", () => {
  const q = {
    period: "alltime",
    group: "26210000-0000-4000-8000-000000000003",
  };
  const first = stashRange(q, "2026-12-03", "1900-01-01");
  assert.equal(first.start, "1900-01-01");
  assert.equal(
    stashRange({ ...q, month: "2020-01" }, "2026-12-03", "1900-01-01").start,
    first.start,
  );
  assert.equal(
    stashRange(q, "2026-12-03", "0001-01-01").previousStart,
    "0001-01-01",
  );
  assert.throws(() =>
    stashRange(
      { period: "custom", from: "1900-01-01", to: "2026-12-03" },
      "2026-12-03",
    ),
  );
});
