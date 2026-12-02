import assert from "node:assert/strict";
import test from "node:test";
import { parseFinancialIntent25 } from "../src/domain/phase25-intents.ts";
import { parsePersonalInput } from "../src/domain/expense-parser.ts";
import { type CategoryContext } from "../src/domain/categories.ts";
import { allocateShares } from "../src/domain/splits.ts";
import { telegramFixture } from "./helpers/telegram-fixture.ts";

const now = new Date("2026-11-29T06:00:00Z");
const context: CategoryContext = { categories: [
  { id: "food", name: "Food", aliases: ["meals"] },
  { id: "flat", name: "Flat", aliases: ["housing"] },
  { id: "hobby", name: "Hobbies", aliases: ["crafts"] },
  { id: "old", name: "Old", aliases: [], archived: true },
  { id: "other", name: "Other", aliases: [] },
], learned: { dinner: "hobby" } };

test("shared explicit categories preserve grammar, paise and notes without inference or provider calls", () => {
  for (const [input, name, method] of [
    ["80 vim+scrubber split W103, flat", "Flat", "equal"],
    ["80 vim+scrubber, FLAT split W103", "Flat", "equal"],
    ["900 dinner split Rahul, Karan, food: birthday dinner", "Food", "equal"],
    ["Rahul paid 900 dinner, housing split me, Rahul, Karan", "Flat", "equal"],
    ["900 dinner split exact me 300, Rahul 400, Karan 200, meals", "Food", "exact"],
    ["1000 dinner, crafts split percent me 50%, Rahul 30%, Karan 20%", "Hobbies", "percent"],
    ["600 dinner split weights me 1, Rahul 2 | Flat", "Flat", "weights"],
    ["Paid 1200 for dinner, Flat split equally between me, Rahul, and Karan", "Flat", "equal"],
    ['yesterday 900 dinner split Rahul, Karan, food: "birthday; borrowed 500"', "Food", "equal"],
  ]) {
    const parsed = parseFinancialIntent25(input, now, context);
    assert.equal(parsed?.status, "valid", input + ": " + (parsed?.status !== "valid" && parsed?.message));
    if (parsed?.status !== "valid" || parsed.value.kind !== "shared") throw Error("Fixture must split");
    const p = parsed.value;
    assert.equal(p.category?.name, name); assert.equal(p.method, method);
    if (p.participants.length) assert.equal(allocateShares(BigInt(p.amount), p.method, p.participants.map(p => BigInt(p.value))).reduce((a,b)=>a+b,0n), BigInt(p.amount));
    assert.ok(!p.participants.some(p => ["food", "flat", "meals"].includes(p.name?.toLowerCase() ?? "")));
    if (input.includes("birthday")) assert.ok(p.note?.includes("birthday"));
  }
  for (const input of ["80 item, Old split W103", "80 item split W103 | unknown", "80 item, Food split W103 | Flat", "80 item split W103, food; 10 tea"]) {
    assert.notEqual(parseFinancialIntent25(input, now, context)?.status, "valid", input);
  }
  const suspicious = parseFinancialIntent25("80 item split W103, foood", now, context);
  assert.ok(suspicious?.status === "valid" && suspicious.value.kind === "shared" && suspicious.value.categoryCheck === "foood");
  const collision = { categories: [...context.categories, { id: "x", name: "Meals", aliases: [] }] };
  assert.equal(parseFinancialIntent25("80 item split W103, meals", now, collision)?.status, "ambiguous");
  const personal = parsePersonalInput('10 food: "biscuit; split 900"; 20 housing', now, context);
  assert.equal(personal.status, "valid");
  if (personal.status === "valid") assert.deepEqual(personal.value.map(p=>p.category), ["Food", "Flat"]);
  assert.equal(parseFinancialIntent25("10 food: biscuit", now, context), null);
});

test("real Telegram routing resolves actual groups/categories, confirms exactly once and clarifies category/contact collisions", async () => {
  const f = await telegramFixture();
  try {
    const save = async (text: string) => {
      const draft = await f.send(text); return f.click(draft, "Save");
    };
    for (const name of ["Rahul", "Karan", "Asha", "Neha"]) await save("/people add " + name);
    await save("/groups add W103 | Rahul, Karan, Asha, Neha");
    await save("/categories rename Rent & Housing | Flat");
    let draft = await f.send("80 vim+scrubber split W103, flat");
    draft = await f.click(draft, "Group: W103");
    assert.match(f.text(draft), /Flat · Paid by Me/u);
    assert.match(f.text(draft), /Me: ₹16\.00/u);
    assert.match(f.text(draft), /Personal share: ₹16\.00 · Cash paid: ₹80\.00/u);
    assert.equal((await f.admin<{n:number}>("select count(*)::int n from public.phase2_events")).rows[0].n, 0);
    const saved = await f.click(draft, "Save"); assert.match(f.text(saved), /Saved/u);
    await f.click(draft, "Save");
    const rows = await f.admin<{n:number; amount:string; category:string; receivable:string}>(`select
      (select count(*)::int from public.phase2_events) n,
      (select amount_paise::text from public.phase2_events limit 1) amount,
      (select category from public.phase2_events limit 1) category,
      (select sum(paise)::text from public.phase2_obligations) receivable`);
    assert.deepEqual(rows.rows[0], { n:1, amount:"8000", category:"Flat", receivable:"6400" });
    draft = await f.send("80 vim+scrubber, FLAT split W103");
    draft = await f.click(draft, "Group: W103"); await f.click(draft, "Cancel");
    await save("/people add Food");
    await save("/categories add Food 1");
    const before = (await f.admin<{n:number}>("select count(*)::int n from public.phase2_events")).rows[0].n;
    const ambiguous = await f.send("900 dinner split Rahul, Karan, Food");
    assert.match(f.text(ambiguous), /matches a category and a saved contact or group/u);
    draft = await f.send("900 dinner, Food split Rahul, Karan");
    assert.match(f.text(draft), /Food · Paid by Me/u); await f.click(draft, "Cancel");
    draft = await f.send("900 dinner split Rahul, Food | Flat");
    assert.match(f.text(draft), /Food: ₹300\.00/u); await f.click(draft, "Cancel");
    for (const input of ["2 dinner split exact me 1, Food 1", "2 dinner split weights me 1, Food 1", "2 dinner split percent me 50%, Food 50%"]) {
      draft = await f.send(input); assert.match(f.text(draft), /Food: ₹1\.00/u); await f.click(draft,"Cancel");
    }
    draft = await f.send("3 dinner split weights me 1, Rahul 1, Food 1");
    assert.match(f.text(draft),/Me: ₹1\.00/u); assert.match(f.text(draft),/Food: ₹1\.00/u); await f.click(draft,"Cancel");
    assert.equal((await f.admin<{n:number}>("select count(*)::int n from public.phase2_events")).rows[0].n, before);
    await save("/people add Rene");
    draft = await f.send("900 dinner split Rahul, Rene");
    assert.match(f.text(draft), /Rene: ₹300\.00/u); await f.click(draft,"Cancel");
    assert.match(f.text(await f.send("900 dinner split Rahul, foood")),/resembles a category/u);
    await save("/people add Foods");
    draft = await f.send("900 dinner split Rahul, Foods");
    assert.match(f.text(draft), /Foods: ₹300\.00/u); await f.click(draft,"Cancel");
    await save("/categories add Fresh category");
    const category = (await f.admin<{id:string}>("select id from public.expense_categories where owner_id=$1 and name='Fresh category'",[f.owner])).rows[0].id;
    draft = await f.send("10 dinner split Rahul, Karan | Fresh category");
    await f.rpc("phase25_category",{p_op:"rename",p_id:category,p_name:"New category"});
    assert.match(f.text(await f.click(draft,"Save")),/changed/u); await f.click(draft,"Cancel");
    draft = await f.send("10 dinner split Rahul, Karan | New category");
    await f.rpc("phase25_category",{p_op:"archive",p_id:category});
    assert.match(f.text(await f.click(draft,"Save")),/changed/u); await f.click(draft,"Cancel");
    assert.equal((await f.admin<{n:number}>("select count(*)::int n from public.phase2_events")).rows[0].n, before);
    assert.equal(f.aiCalls(),0);
  } finally { await f.close(); }
});
