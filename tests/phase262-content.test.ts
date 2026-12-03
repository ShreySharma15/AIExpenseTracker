import test from "node:test";
import assert from "node:assert/strict";
import {
  notificationTemplates,
  notificationContent,
} from "../src/domain/notification-content.ts";
import {
  notificationPreferences,
  type SpendingContext,
} from "../src/domain/notifications.ts";
test("72 original templates rotate by provider-accepted history and default payloads disclose no financial facts", () => {
  assert.equal(notificationTemplates.length, 72);
  assert.equal(new Set(notificationTemplates.map((t) => t.id)).size, 72);
  const c: SpendingContext = {
    today: "2026-12-06",
    first: "2026-11-01",
    days: [
      { day: "2026-11-30", paise: "4500", entries: 1 },
      { day: "2026-12-06", paise: "30000", entries: 1 },
    ],
    categories: [{ name: "Food", paise: "34500" }],
    digest: "synthetic",
  };
  const p = notificationPreferences.parse({ enabled: true });
  const first = notificationContent(p, c, ["daily"], "synthetic");
  const next = notificationContent(p, c, ["daily"], "synthetic", [
    first.template,
  ]);
  assert.notEqual(first.template, next.template);
  for (let i = 0; i < 100; i++) {
    const v = notificationContent(p, c, ["daily", "weekly"], String(i));
    assert.doesNotMatch(JSON.stringify(v), /300|345|Food|entries|₹/u);
  }
  const detailed = notificationContent(
    { ...p, financial_details: true },
    c,
    ["daily", "weekly"],
    "synthetic",
  );
  assert.match(detailed.body, /₹300\.00/u);
  assert.match(detailed.body, /Week so far/u);
  assert.match(detailed.body, /above your 30-completed-calendar-day average/u);
  assert.match(detailed.body, /Largest category: Food/u);
  assert.match(detailed.url, /day=2026-12-06/u);
  const empty = notificationContent(
    { ...p, financial_details: true },
    { ...c, days: [], categories: [] },
    ["daily"],
    "synthetic",
  );
  assert.match(empty.body, /does not establish no actual spending/u);
  assert.doesNotMatch(
    notificationContent(
      { ...p, financial_details: true },
      c,
      ["weekly"],
      "synthetic",
    ).body,
    /NaN|Infinity/u,
  );
});
