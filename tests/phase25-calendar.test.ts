import assert from "node:assert/strict";
import { test } from "node:test";
import { formatISTInstant, reportWindow, shiftCalendarDay } from "../src/domain/reporting.ts";

test("deterministic report periods use IST midnight, Monday weeks and actual calendar months", () => {
  assert.equal(reportWindow("today", new Date("2026-11-28T18:29:59Z")).start, "2026-11-28");
  assert.equal(reportWindow("today", new Date("2026-11-28T18:30:00Z")).start, "2026-11-29");
  assert.deepEqual(reportWindow("week", new Date("2026-11-29T10:00:00Z")), {
    start: "2026-11-23", end: "2026-11-30", previousStart: "2026-11-16", previousEnd: "2026-11-23", label: "This week (Monday–Sunday)",
  });
  assert.deepEqual(reportWindow("month", new Date("2024-02-29T10:00Z")), {
    start: "2024-02-01", end: "2024-03-01", previousStart: "2024-01-01", previousEnd: "2024-02-01", label: "This calendar month",
  });
  assert.equal(reportWindow("yesterday", new Date("2027-01-01T10:00Z")).start, "2026-12-31");
  assert.equal(shiftCalendarDay("2024-03-01", -1), "2024-02-29");
  assert.throws(() => shiftCalendarDay("2026-02-30", 1));
});

test("quota reset displays IST from the real LA reset instant across US daylight changes", () => {
  assert.match(formatISTInstant("2026-03-09T07:00:00Z"), /12:30/);
  assert.match(formatISTInstant("2026-11-02T08:00:00Z"), /1:30/);
  assert.match(formatISTInstant("2026-11-02T08:00:00Z"), /IST$/);
  assert.throws(() => formatISTInstant("invalid"));
});
