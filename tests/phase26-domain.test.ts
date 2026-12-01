import test from "node:test";
import assert from "node:assert/strict";
import {
  stashRange,
  stashFilters,
  ratio,
  changeMonth,
  dayLabel,
} from "../src/domain/stash.ts";
import { webPayload } from "../src/domain/web-entry.ts";
import { allocateShares } from "../src/domain/splits.ts";
test("Stash reporting windows are inclusive, Monday-first, leap-safe and bounded; geometry keeps exact paise sources", () => {
  assert.deepEqual(
    stashRange({ period: "week", day: "2026-11-29" }, "2026-11-30").start,
    "2026-11-23",
  );
  const custom = stashRange(
    { period: "custom", from: "2024-02-28", to: "2024-02-29" },
    "2026-11-30",
  );
  assert.equal(custom.end, "2024-03-01");
  assert.equal(custom.previousStart, "2024-02-26");
  assert.equal(changeMonth("2026-01", -1), "2025-12");
  assert.equal(changeMonth("2026-12", 1), "2027-01");
  assert.equal(dayLabel("2026-11-29", "2026-11-30"), "Yesterday");
  assert.throws(() =>
    stashRange({ period: "custom", from: "2026-12-01", to: "2026-11-01" }),
  );
  assert.throws(() => stashFilters({ category: "Food" }));
  assert.equal(ratio("999999999999", "999999999999"), 1);
  assert.equal(ratio("1", "0"), 0);
  assert.equal(ratio("1", "3"), 0.3333);
});
test("Web entry preserves explicit participant order, all exact split methods and currency/duplicate participant validation", () => {
  const cat = "26000000-0000-4000-8000-000000000021",
    a = "26000000-0000-4000-8000-000000000022",
    b = "26000000-0000-4000-8000-000000000023";
  const context = { categories: [{ id: cat, name: "Food", aliases: [] }] };
  const form = new FormData();
  for (const [k, v] of Object.entries({
    kind: "shared",
    description: "Synthetic split",
    amount: "1.00",
    date: "2026-11-30",
    category_id: cat,
    payer: "self",
    method: "equal",
  }))
    form.set(k, v);
  for (const id of ["self", a, b]) form.append("participant", id);
  const parsed = webPayload(form, context);
  assert.equal(parsed.kind, "shared");
  if (parsed.kind !== "shared" || !("shares" in parsed.payload))
    throw Error("Missing shares");
  const shares = parsed.payload.shares;
  assert.deepEqual(
    shares.map((s) => s.person_id),
    [null, a, b],
  );
  assert.deepEqual(
    allocateShares(
      100n,
      "equal",
      shares.map((s) => BigInt(s.value)),
    ),
    [34n, 33n, 33n],
  );
  form.append("participant", a);
  assert.throws(() => webPayload(form, context));
  form.delete("participant");
  for (const id of ["self", a, b]) form.append("participant", id);
  form.set("amount", "$1");
  assert.throws(() => webPayload(form, context));
  form.set("amount", "1.00");
  for (const [method, values] of [
    ["exact", ["0.34", "0.33", "0.33"]],
    ["percent", ["50", "30", "20"]],
    ["weights", ["1", "2", "3"]],
  ] as const) {
    form.set("method", method);
    ["self", a, b].forEach((id, i) => form.set("share_" + id, values[i]));
    const p = webPayload(form, context);
    if (!("shares" in p.payload) || !p.payload.shares) throw Error();
    assert.equal(
      allocateShares(
        100n,
        method,
        p.payload.shares.map((s) => BigInt(s.value)),
      ).reduce((n, x) => n + x, 0n),
      100n,
    );
  }
});
