import assert from "node:assert/strict";
import { test } from "node:test";
import { parsePersonalInput, parseGroupedMoney } from "../src/domain/expense-parser.ts";
import { defaultCategoryContext, normalizeLabel } from "../src/domain/categories.ts";
import { extractNote, normalizeNote } from "../src/domain/notes.ts";

const now = new Date("2026-11-29T00:00:00Z");
function valid(input: string, context = defaultCategoryContext) {
  const result = parsePersonalInput(input, now, context);
  assert.equal(result.status, "valid", result.status === "valid" ? "" : result.message);
  if (result.status !== "valid") throw Error("Invalid fixture");
  return result.value;
}

test("Phase 2.5 deterministic parser covers every approved personal example without AI", () => {
  for (const [input, paise, category] of [
    ["150 lunch", "15000", "Food"], ["150 lunch, food", "15000", "Food"],
    ["200 groceries: bread", "20000", "Groceries"], ["200 bread, groceries: bought for home", "20000", "Groceries"],
    ["200 groceries: bread and milk", "20000", "Groceries"], ["80 auto", "8000", "Transport"],
    ["12.50 tea", "1250", "Food"], ["0.05 tea", "5", "Food"], ["₹500 groceries", "50000", "Groceries"],
    ["lunch 150", "15000", "Food"], ["yesterday 200 dinner", "20000", "Food"],
    ["today 500 groceries", "50000", "Groceries"], ["2026-11-29 150 lunch", "15000", "Food"],
    ["1500 rent", "150000", "Rent & Housing"], ["300 my share dinner", "30000", "Food"],
    ["/add 150 lunch | Food", "15000", "Food"], ["spent 150 on lunch | Food", "15000", "Food"],
  ]) {
    const row = valid(input)[0]; assert.equal(row.paise, paise, input); assert.equal(row.category, category, input);
  }
  assert.equal(valid("yesterday 200 dinner")[0].occurred_on, "2026-11-28");
  for (const input of ["150 lunch; 80 auto", "150 lunch and 80 auto", "/add 150 lunch | Food\n80 auto | Transport"]) {
    assert.deepEqual(valid(input).map(r => r.paise), ["15000", "8000"]);
  }
  assert.equal(valid("10 bread and butter").length, 1);
  assert.equal(valid("/add yesterday 10 tea | Food; 20 bus | Transport | November")[1].occurred_on, "2026-11-28");
  assert.equal(valid("/add 10 tea | Food | 10:00 coverage")[0].coverage, "10:00 coverage");
});

test("notes preserve literal financial words, Unicode and quoted separators independently", () => {
  const rows = valid('200 groceries: "bread; milk: split 900 and borrowed 2, home"; 80 auto: office');
  assert.equal(rows.length, 2); assert.equal(rows[0].description, "groceries");
  assert.equal(rows[0].note, "bread; milk: split 900 and borrowed 2, home");
  assert.equal(rows[0].category, "Groceries"); assert.equal(rows[1].note, "office");
  assert.equal(valid('10 tea: "first\nsecond"')[0].note, "first\nsecond");
  assert.equal(valid('10 tea: "say \\"hello\\" at C:\\\\test"')[0].note, 'say "hello" at C:\\test');
  assert.equal(valid("200 groceries: bread and milk and 80 auto").length, 1);
  assert.equal(valid("200 groceries: bread and milk and 80 auto")[0].note, "bread and milk and 80 auto");
  assert.equal(valid("10 tea: ")[0].note, null);
  assert.equal(normalizeNote("  Mixed CASE, : 12 and split  "), "Mixed CASE, : 12 and split");
  assert.equal(normalizeNote("😀".repeat(500))?.length, 1000);
  assert.equal(valid("10 tea: " + "😀".repeat(500))[0].note, "😀".repeat(500));
  assert.throws(() => normalizeNote("😀".repeat(501)));
  assert.throws(() => normalizeNote("\u0000"));
  assert.equal(extractNote("/ai lunch today: locally private").financial, "/ai lunch today");
  for (const text of ['10 tea: "open', '10 tea: "bad\\n"', '10 tea: bad "quote"', '10 tea: "ok" trailing']) {
    assert.notEqual(parsePersonalInput(text, now).status, "valid", text);
  }
});

test("categories use explicit override, exact learned mapping, conservative keywords and active aliases", () => {
  const context = { categories: [...defaultCategoryContext.categories,
    { id: "custom", name: "Office Meals", aliases: ["workfood"] },
    { id: "archived", name: "Retired", aliases: [], archived: true }],
    learned: { [normalizeLabel("  TEA ")]: "custom" } };
  assert.equal(valid("10 tea", context)[0].category_id, "custom");
  assert.equal(valid("10 tea, food", context)[0].category, "Food");
  assert.equal(valid("10 tea, WorkFood", context)[0].category_id, "custom");
  assert.equal(valid("10 milk tea")[0].category, "Food");
  assert.equal(valid("10 bread and milk")[0].category, "Groceries");
  assert.equal(valid("10 lunch petrol")[0].category, "Other");
  assert.equal(valid("10 unknown purchase")[0].category, "Other");
  assert.equal(valid("10 lunch, near office")[0].description, "lunch, near office");
  assert.equal(parsePersonalInput("10 tea, foood", now).status, "ambiguous");
  assert.equal(parsePersonalInput("10 tea | Retired", now, context).status, "ambiguous");
  assert.equal(valid("10 tea: borrowed 900 petrol", context)[0].category, "Office Meals");
  const collision = { categories: [...context.categories, { id: "other", name: "Duplicate", aliases: ["workfood"] }] };
  assert.equal(parsePersonalInput("10 tea, workfood", now, collision).status, "ambiguous");
});

test("grouped rupees, dates, ambiguity and batches fail atomically before any persistence", () => {
  assert.equal(parseGroupedMoney("₹1,23,456.78"), 12345678n);
  assert.equal(parseGroupedMoney("1,234,567.89"), 123456789n);
  assert.equal(valid("1,234 lunch, food")[0].paise, "123400");
  for (const input of ["0 tea", "-1 tea", "12.501 tea", "1e3 tea", "1,2,34 tea", "123,45,678 tea", "USD 10 tea", "$10 tea",
    "10", "10 lunch 20", "2026-02-30 10 lunch", "today yesterday 10 lunch", "10 tea; invalid", "10 tea;", "10 tea; "+"10 tea; ".repeat(12)+"10 tea"]) {
    const result = parsePersonalInput(input, now); assert.notEqual(result.status, "valid", input);
    assert.equal("value" in result, false, "No partial batch returned");
  }
  assert.equal(parsePersonalInput("lent Rahul 500", now).status, "unsupported");
  assert.equal(parsePersonalInput("900 dinner split Rahul, Karan", now).status, "unsupported");
  assert.equal(parsePersonalInput("/quota", now).status, "unsupported");
  assert.equal(valid("10 tea: I lent Rahul 500")[0].paise, "1000");
  assert.equal(valid(Array(12).fill("10 tea").join(";")).length, 12);
  const atBoundary = parsePersonalInput("yesterday 10 tea", new Date("2026-11-28T19:00:00Z"));
  assert.equal(atBoundary.status === "valid" && atBoundary.value[0].occurred_on, "2026-11-28");
});
