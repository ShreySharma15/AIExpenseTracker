import test from "node:test";
import assert from "node:assert/strict";
import { entryReadiness } from "../src/domain/entry-readiness.ts";

const valid = {
  kind: "personal_add" as const,
  amount: "250",
  description: "Lunch",
  date: "2026-12-01",
  category: true,
  person: false,
  note: "",
  coverage: "",
};
test("all entry kinds explain missing requirements and become ready without optional fields", () => {
  assert.equal(entryReadiness(valid).ready, true);
  for (const kind of [
    "personal_add",
    "shared",
    "lend",
    "borrow",
    "receive",
    "repay",
    "net",
  ] as const) {
    const input = { ...valid, kind, person: true };
    assert.equal(entryReadiness(input).ready, true, kind);
    assert.match(
      entryReadiness({ ...input, description: " " }).summary,
      /description/,
    );
    assert.match(
      entryReadiness({ ...input, date: "2026-02-30" }).summary,
      /date/,
    );
    if (kind !== "net")
      for (const amount of ["", "0", "-1", "1.001", "10000000000"])
        assert.equal(entryReadiness({ ...input, amount }).ready, false);
  }
});
test("contact/category, allocation, loading, overpay, note and stale-read errors keep review disabled explicitly", () => {
  assert.match(
    entryReadiness({ ...valid, category: false }).summary,
    /category/,
  );
  assert.match(
    entryReadiness({ ...valid, kind: "repay", person: false }).summary,
    /contact/,
  );
  for (const reason of [
    "Allocate the remaining amount.",
    "Allocation exceeds the outstanding debt.",
    "Netting needs equal positive amounts.",
  ]) {
    const state = entryReadiness({
      ...valid,
      kind: "receive",
      person: true,
      financialWarning: reason,
    });
    assert.equal(state.ready, false);
    assert.equal(state.fields.allocations, reason);
  }
  assert.match(entryReadiness({ ...valid, loading: true }).summary, /Loading/);
  assert.equal(
    entryReadiness({
      ...valid,
      dependencyError: "Refresh outstanding amounts.",
    }).ready,
    false,
  );
  assert.match(
    entryReadiness({ ...valid, note: "a".repeat(501) }).summary,
    /500/,
  );
  assert.match(
    entryReadiness({ ...valid, coverage: "a".repeat(121) }).summary,
    /120/,
  );
});
