import test from "node:test";
import assert from "node:assert/strict";
import { maximumNetDraft } from "../src/domain/settlement-draft.ts";
test("maximum net suggestions preserve exact paise and never silently allocate among ambiguous larger debts", () => {
  const d = (id: string, direction: string, n: string) => ({
    id,
    direction,
    remaining_paise: n,
  });
  const debts = [
    d("a", "receivable", "2000"),
    d("b", "receivable", "2500"),
    d("c", "payable", "8000"),
    d("d", "payable", "131000"),
  ];
  const draft = maximumNetDraft(debts);
  assert.equal(draft.amount, 4500n);
  assert.deepEqual(draft.allocations, { a: "20.00", b: "25.00" });
  assert.equal(draft.complete, false);
  assert.match(draft.reason, /no debt was chosen automatically/u);
  const single = maximumNetDraft(debts.slice(0, 3));
  assert.equal(single.complete, true);
  assert.equal(single.allocations.c, "45.00");
  const exact = maximumNetDraft([
    d("a", "receivable", "1"),
    d("b", "receivable", "2"),
    d("c", "payable", "3"),
  ]);
  assert.equal(exact.amount, 3n);
  assert.equal(exact.allocations.c, "0.03");
  assert.equal(maximumNetDraft([d("a", "receivable", "100")]).complete, false);
  const reverse = maximumNetDraft([
    d("a", "payable", "1"),
    d("b", "receivable", "2"),
  ]);
  assert.deepEqual(reverse.allocations, { a: "0.01", b: "0.01" });
});

test("aggregate maximum never proposes a transaction above the canonical cap", () => {
  const debts = [
    { id: "a", direction: "receivable", remaining_paise: "999999999999" },
    { id: "b", direction: "receivable", remaining_paise: "999999999999" },
    { id: "c", direction: "payable", remaining_paise: "999999999999" },
    { id: "d", direction: "payable", remaining_paise: "999999999999" },
  ];
  const d = maximumNetDraft(debts);
  assert.equal(d.complete, false);
  assert.deepEqual(d.allocations, {});
  assert.match(d.reason, /supported per-transaction/u);
});
