import test from "node:test";
import assert from "node:assert/strict";
import { bubbleLayout } from "../src/domain/bubble-layout.ts";
test("Organic bubble packing preserves relative areas, boundaries and non-overlap; tiny categories stay in ranked breakdown", () => {
  for (const amounts of [
    [100],
    [968, 32],
    [40, 30, 20, 6, 3, 1],
    [100, 100, 100, 100, 100, 100],
    [999999999999, 1],
  ]) {
    const categories = amounts.map((n, i) => ({
        category_id: `26000000-0000-4000-8000-${String(i).padStart(12, "0")}`,
        name: "Category " + i,
        personal_paise: String(n),
      })),
      total = amounts.reduce((a, b) => a + BigInt(b), 0n).toString(),
      layout = bubbleLayout(categories, total);
    for (const c of layout.circles) {
      assert.ok(
        c.x - c.r >= 0 &&
          c.x + c.r <= layout.width + 0.01 &&
          c.y - c.r >= 0 &&
          c.y + c.r <= layout.height + 0.01,
      );
      assert.ok(
        Math.abs(
          (c.r * c.r) / layout.circles[0].r ** 2 -
            Number(c.category.personal_paise) /
              Number(layout.circles[0].category.personal_paise),
        ) < 1e-10,
      );
      for (const other of layout.circles)
        if (c !== other)
          assert.ok(Math.hypot(c.x - other.x, c.y - other.y) >= c.r + other.r);
    }
    assert.ok(
      layout.width / layout.height > 0.6 && layout.width / layout.height < 3,
    );
  }
  assert.equal(
    bubbleLayout(
      [{ category_id: null, name: "Tiny", personal_paise: "1" }],
      "10000",
    ).circles.length,
    0,
  );
});
