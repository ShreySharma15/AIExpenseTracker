import assert from "node:assert/strict";
import { test } from "node:test";
import { parseFinancialIntent25 } from "../src/domain/phase25-intents.ts";
import { allocateShares } from "../src/domain/splits.ts";
const now = new Date("2026-11-29T10:00:00Z");
const valid = (input: string) => {
  const result = parseFinancialIntent25(input, now);
  assert.equal(result?.status, "valid", result?.status === "valid" ? input : result?.message);
  if (result?.status !== "valid") throw Error("Invalid fixture"); return result.value;
};

test("all approved simplified and legacy shared grammars conserve paise and keep notes separate", () => {
  const examples = ["900 dinner split Rahul, Karan", "900 dinner split 3 with Rahul, Karan", "Rahul paid 900 dinner split me, Rahul, Karan",
    "900 dinner, me 300, Rahul 400, Karan 200", "900 dinner split exact me 300, Rahul 400, Karan 200",
    "1000 dinner split percent me 50%, Rahul 30%, Karan 20%", "600 dinner split weights me 1, Rahul 2",
    "Paid 1200 for dinner split equally between me, Rahul, and Karan", "yesterday 900 dinner split Rahul, Karan: birthday"];
  for (const text of examples) {
    const result = valid(text); assert.equal(result.kind, "shared");
    if (result.kind === "shared") assert.equal(allocateShares(BigInt(result.amount), result.method, result.participants.map(p => BigInt(p.value))).reduce((a,b)=>a+b,0n), BigInt(result.amount));
  }
  const group = valid("1200 dinner split Roommates"); assert.equal(group.kind === "shared" && group.target, "Roommates");
  const tiny = valid("1 dinner split Rahul, Karan");
  assert.deepEqual(tiny.kind === "shared" && allocateShares(BigInt(tiny.amount), tiny.method, tiny.participants.map(p=>BigInt(p.value))), [34n,33n,33n]);
  const note = valid('900 dinner split Rahul, Karan: "birthday; borrowed 500, and split: literal"');
  assert.equal(note.note, "birthday; borrowed 500, and split: literal");
  assert.equal(valid("2026-11-29 900 dinner, me 300, Rahul 400, Karan 200").kind, "shared");
  const zeroShare = valid("1 dinner split exact me 0, Rahul 1");
  assert.equal(zeroShare.kind === "shared" && zeroShare.participants[0].value, "0");
});

test("simplified debts and read intents preserve direction, dates and explicit intent", () => {
  for (const [text,kind,amount] of [["lent Rahul 500","lend","50000"],["Rahul borrowed 500","lend","50000"],
    ["borrowed 500 from Rahul","borrow","50000"],["Rahul returned 200","receive","20000"],
    ["repaid Rahul 200","repay","20000"],["Rahul paid me 300","receive","30000"],
    ["I lent 500 to Rahul","lend","50000"],["I borrowed 500 from Rahul","borrow","50000"],
    ["I returned 200 to Rahul","repay","20000"]]) {
    const result = valid(text); assert.equal(result.kind,kind); assert.equal("amount" in result && result.amount,amount);
  }
  assert.equal(valid("balance Rahul").kind,"balance"); assert.equal(valid("settle Rahul: cash").kind,"settle");
  const note=valid("yesterday lent Rahul 500: travel advance"); assert.equal("date" in note && note.date,"2026-11-28");assert.equal(note.note,"travel advance");
  assert.equal(parseFinancialIntent25("300 my share dinner",now),null);
  assert.equal(parseFinancialIntent25("200 groceries: borrowed 500 and split",now),null);
  assert.equal(parseFinancialIntent25("/add 10 lunch",now),null);
  for(const text of ["900 dinner split 4 with Rahul, Karan","900 dinner split exact me 300, Rahul 400, Karan 100",
    "1000 dinner split percent me 50%, Rahul 20%","600 dinner split weights me 0, Rahul 2","1 dinner split me, me, Rahul",
    "borrowed money","2026-02-30 lent Rahul 500","lent Rahul 0","lent Rahul 500; 10 tea",
    "Paid 900 for dinner split equally between Rahul and Karan", "900 dinner split 0 with Roommates"]){
    assert.equal(parseFinancialIntent25(text,now)?.status,"ambiguous",text);
  }
});
