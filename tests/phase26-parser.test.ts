import test from "node:test";
import assert from "node:assert/strict";
import { parsePersonalInput } from "../src/domain/expense-parser.ts";
import {
  inferCategory,
  type CategoryContext,
} from "../src/domain/categories.ts";
const now = new Date("2026-11-30T10:00:00Z"),
  context: CategoryContext = {
    categories: [
      { id: "food", name: "Food", aliases: ["meals"] },
      { id: "flat", name: "Flat", aliases: ["Rent & Housing"] },
      { id: "custom", name: "Hobbies", aliases: ["crafts"] },
      { id: "other", name: "Other", aliases: [] },
      {
        id: "archived",
        name: "Old hobbies",
        aliases: ["old crafts"],
        archived: true,
      },
    ],
    learned: { food: "custom", unknown: "custom" },
  };
test("Exact active category shorthand preserves description and note, beats learning, and never overrides explicit/routed intent", () => {
  const parse = (text: string) => {
    const p = parsePersonalInput(text, now, context);
    if (p.status !== "valid") throw Error(p.message);
    return p.value;
  };
  const food = parse("10 food: biscuit")[0];
  assert.deepEqual(
    {
      description: food.description,
      note: food.note,
      category: food.category,
      explicit: food.explicit_category,
    },
    { description: "food", note: "biscuit", category: "Food", explicit: true },
  );
  assert.equal(parse("10 FLAT: wifi")[0].category, "Flat");
  assert.equal(parse("10 meals: literal note")[0].category, "Food");
  assert.equal(parse("10 crafts")[0].category, "Hobbies");
  assert.equal(
    parse("10 food, Hobbies: explicit override")[0].category,
    "Hobbies",
  );
  assert.equal(parse("10 unknown: food")[0].category, "Hobbies");
  assert.equal(parse("10 completely unknown: food")[0].category, "Other");
  assert.equal(parse("10 Old hobbies")[0].category, "Other");
  assert.equal(
    parsePersonalInput("10 biscuit, Old hobbies", now, context).status,
    "ambiguous",
  );
  assert.equal(
    parse('10 food: "biscuit; 20 bus and 30 lunch"; 20 flat').length,
    2,
  );
  assert.equal(
    parse("/add yesterday 10 food | Food | coverage: literal")[0].coverage,
    "coverage: literal",
  );
  assert.equal(
    parsePersonalInput("lent food 10", now, context).status,
    "unsupported",
  );
  assert.equal(
    parsePersonalInput("10 USD food", now, context).status,
    "invalid",
  );
  const ambiguous = {
    ...context,
    categories: [
      ...context.categories,
      { id: "ambiguous", name: "Meals", aliases: [] },
    ],
  };
  assert.equal(
    parsePersonalInput("10 meals: note", now, ambiguous).status,
    "ambiguous",
  );
  assert.equal(inferCategory("meals", ambiguous), undefined);
});
