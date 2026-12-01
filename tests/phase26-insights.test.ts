import test from "node:test";
import assert from "node:assert/strict";
import {
  calendarCells,
  cumulativePoints,
  comparablePeriods,
  percentageChange,
  transactionFilterQuery,
} from "../src/domain/insights.ts";
import { readSchema, ratio, stashRange } from "../src/domain/stash.ts";
import { spendingBuckets, categoryChartColor } from "../src/domain/insights.ts";
test("Insight geometry/calendar/comparisons preserve source paise, leap dates and zero denominators", () => {
  const catA = {
      category_id: "26000000-0000-4000-8000-000000000001",
      name: "Food",
    },
    catB = {
      category_id: "26000000-0000-4000-8000-000000000002",
      name: "Flat",
    };
  const mapping = new Map(
    [catA, catB].map((c) => [c.category_id, categoryChartColor(c)]),
  );
  for (const c of [catB, catA])
    assert.equal(categoryChartColor(c), mapping.get(c.category_id));
  assert.equal(
    categoryChartColor({ ...catA, style_color: "violet" }),
    "var(--chart-3)",
  );
  const cells = calendarCells("2026-11");
  assert.equal(cells.length, 42);
  assert.equal(cells[0].day, "2026-10-26");
  assert.equal(cells.filter((c) => c.inMonth).length, 30);
  assert.equal(calendarCells("2024-02").filter((c) => c.inMonth).length, 29);
  const data = readSchema.parse({
    start: "2026-11-01",
    end: "2026-11-04",
    days: 3,
    total: 2,
    personal_paise: "101",
    paid_paise: "101",
    received_paise: "0",
    average_paise: "34",
    entries: [],
    categories: [],
    daily: [
      {
        day: "2026-11-01",
        personal_paise: "1",
        paid_paise: "1",
        received_paise: "0",
        entries: 1,
      },
      {
        day: "2026-11-03",
        personal_paise: "100",
        paid_paise: "100",
        received_paise: "0",
        entries: 1,
      },
    ],
    monthly: [],
    largest: [],
  });
  assert.deepEqual(
    cumulativePoints(data).map((p) => p.paise),
    ["1", "1", "101"],
  );
  assert.equal(percentageChange("1", "0"), null);
  assert.equal(percentageChange("101", "100"), "+1.00%");
  assert.equal(percentageChange("50", "100"), "−50.00%");
  const window = comparablePeriods(
    "2026-12-01",
    "2027-01-01",
    "2026-11-01",
    "2026-12-01",
    "2026-12-03",
  );
  assert.equal(window.end, "2026-12-04");
  assert.equal(window.previousEnd, "2026-11-04");
  assert.equal(ratio("1", "999999999999999999", 10n ** 30n) > 0, true);
  assert.equal(
    transactionFilterQuery({ status: "all", type: "all" }).status,
    "all",
  );
  assert.equal(
    stashRange({ period: "year", month: "2025-06" }).previousStart,
    "2024-01-01",
  );
  assert.equal(
    stashRange({ period: "year", month: "2024-06" }).previousStart,
    "2023-01-01",
  );
  assert.equal(
    stashRange({ period: "day", day: "2024-02-29" }).month,
    "2024-02",
  );
  assert.equal(
    stashRange({ period: "custom", from: "2023-08-14", to: "2024-09-19" })
      .month,
    "2023-08",
  );
  const long = {
    ...data,
    start: "2024-01-01",
    end: "2025-03-01",
    monthly: [
      { month: "2024-01", personal_paise: "100" },
      { month: "2025-02", personal_paise: "1" },
    ],
  };
  const cumulative = cumulativePoints(long);
  assert.equal(cumulative.length, 14);
  assert.equal(cumulative[7].paise, "100");
  assert.equal(cumulative.at(-1)?.paise, "101");
  const buckets = spendingBuckets(long);
  assert.equal(buckets.length, 14);
  assert.equal(buckets[7].personal_paise, "0");
  assert.equal(buckets.at(-1)?.unit, "month");
});
