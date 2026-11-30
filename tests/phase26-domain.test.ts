import test from "node:test";
import assert from "node:assert/strict";
import {stashRange,stashFilters,ratio,changeMonth,dayLabel} from "../src/domain/stash.ts";
test("Stash reporting windows are inclusive, Monday-first, leap-safe and bounded; geometry keeps exact paise sources",()=>{
  assert.deepEqual(stashRange({period:"week",day:"2026-11-29"},"2026-11-30").start,"2026-11-23");
  const custom=stashRange({period:"custom",from:"2024-02-28",to:"2024-02-29"},"2026-11-30");
  assert.equal(custom.end,"2024-03-01");assert.equal(custom.previousStart,"2024-02-26");
  assert.equal(changeMonth("2026-01",-1),"2025-12");assert.equal(changeMonth("2026-12",1),"2027-01");
  assert.equal(dayLabel("2026-11-29","2026-11-30"),"Yesterday");
  assert.throws(()=>stashRange({period:"custom",from:"2026-12-01",to:"2026-11-01"}));
  assert.throws(()=>stashFilters({category:"Food"}));
  assert.equal(ratio("999999999999","999999999999"),1);assert.equal(ratio("1","0"),0);assert.equal(ratio("1","3"),.3333);
});
