import assert from "node:assert/strict";
import { test } from "node:test";
import { defaultCategoryContext } from "../src/domain/categories.ts";
import { configuredAiLimit, interpretExpense25 } from "../src/server/ai/gemini.ts";

test("explicit AI notes/custom categories remain local and structured notes are validated", async () => {
  const context = { categories: [...defaultCategoryContext.categories, { id: "custom", name: "Office Meals", aliases: ["workfood"] }] };
  const request = (category: string, note?: string) => async (_url: Parameters<typeof fetch>[0], init?: RequestInit) => {
    const sent = JSON.parse(JSON.parse(String(init?.body)).contents[0].parts[0].text).message;
    assert.doesNotMatch(sent, /Office Meals|Private metadata|split 900|workfood/);
    return Response.json({ candidates: [{ finishReason: "STOP", content: { parts: [{ text: JSON.stringify({ clarification: "", expenses: [
      { amount: "10.00", description: "lunch", occurred_on: "2026-11-29", category, ...(note === undefined ? {} : { note }) },
    ] }) }] } }] });
  };
  const result = await interpretExpense25("I spent 10 on lunch, workfood: Private metadata split 900", "2026-11-29", context, request("Food", "Model note"));
  assert.equal(result.kind, "expenses");
  if (result.kind === "expenses") {
    assert.equal(result.items[0].note, "Private metadata split 900"); assert.equal(result.items[0].category_id, "custom");
    assert.equal(result.items[0].paise, "1000");
  }
  const clear = await interpretExpense25("I spent 10 on lunch: ", "2026-11-29", context, request("Food", "Should not override an explicitly empty note"));
  assert.equal(clear.kind === "expenses" && clear.items[0].note, null);
  const expanded = await interpretExpense25("I paid 10 rent", "2026-11-29", context, request("Rent & Housing"));
  assert.equal(expanded.kind === "expenses" && expanded.items[0].category, "Rent & Housing");
  await assert.rejects(interpretExpense25("I spent 10 on lunch", "2026-11-29", context, request("Food", "😀".repeat(501))));
  let called = false;
  const denied = await interpretExpense25("Borrowed 10 from a person: locally kept", "2026-11-29", context, async () => { called = true; throw Error("Unexpected provider call"); });
  assert.equal(denied.kind, "manual"); assert.equal(called, false);
});

test("configured Gemini path pins the approved model and fails closed above the application cap", () => {
  process.env.AI_PROVIDER = "gemini"; process.env.AI_FREE_TIER_ONLY = "true";
  process.env.GEMINI_TEXT_MODEL = "gemini-3.5-flash-lite"; process.env.GEMINI_API_KEY = "synthetic-test-key";
  process.env.GEMINI_DAILY_REQUEST_LIMIT = "10"; assert.equal(configuredAiLimit(), 10);
  process.env.GEMINI_DAILY_REQUEST_LIMIT = "11"; assert.equal(configuredAiLimit(), 0);
  process.env.GEMINI_DAILY_REQUEST_LIMIT = "10"; process.env.GEMINI_TEXT_MODEL = "unapproved"; assert.equal(configuredAiLimit(), 0);
});
