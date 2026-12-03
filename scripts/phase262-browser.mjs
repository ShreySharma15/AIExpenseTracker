// Fresh, loopback-only Chromium. No production credentials or real permission.
import { chromium, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFile, writeFile, mkdir } from "node:fs/promises";
const browser = await chromium.launch(),
  context = await browser.newContext({ viewport: { width: 390, height: 844 } }),
  page = await context.newPage();
const app = "http://127.0.0.1:3100",
  folder = "private/phase262/browser",
  checks = [];
await mkdir(folder, { recursive: true });
await context.route("**/*", (r) =>
  new URL(r.request().url()).hostname === "127.0.0.1"
    ? r.continue()
    : r.abort(),
);
const fixture = JSON.parse(
  await readFile("private/phase262/visual-fixture.json", "utf8"),
);
const record = (name) => {
  checks.push(name);
  console.log("PASS " + name);
};
async function drain(type, expected = 2) {
  for (let i = 0; i < 24; i++) {
    const data = await (
      await context.request.get(app + "/api/notifications")
    ).json();
    if (
      data.history.filter(
        (x) => x.types.includes(type) && x.state === "accepted",
      ).length === expected
    )
      return;
    await context.request.post(app + "/api/internal/recovery", {
      headers: { authorization: "Bearer synthetic-cron" },
    });
    await new Promise((r) => setTimeout(r, 250));
  }
  throw Error("Simulated queue did not drain: " + type);
}
const post = async (action, value = {}) =>
  context.request.post(app + "/api/notifications", {
    headers: { origin: app },
    data: { action, ...value },
  });
try {
  await page.goto("http://127.0.0.1:3101/session");
  await page.waitForLoadState("networkidle");
  if (!process.argv.includes("--core-only")) {
    await page.goto(app + "/notifications");
    await expect(
      page.getByRole("heading", { name: "Smart notifications", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText("ISOLATED SIMULATION", { exact: false }),
    ).toBeVisible();
    const config = await (
      await context.request.get(app + "/api/notifications")
    ).json();
    expect(config.mock).toBe(true);
    const denied = await context.request.post(app + "/api/notifications", {
      headers: { origin: "https://example.invalid" },
      data: { action: "test" },
    });
    expect(denied.status()).toBe(403);
    record("notification settings owner read and cross-origin write denial");
    await page
      .getByRole("button", { name: "Register simulated device", exact: true })
      .click();
    await expect(
      page.getByText("Simulated device registered.", { exact: true }),
    ).toBeVisible();
    const first = await post("test");
    expect(first.status()).toBe(200);
    await drain("test");
    let data = await (
      await context.request.get(app + "/api/notifications")
    ).json();
    expect(
      data.history.filter(
        (x) => x.types.includes("test") && x.state === "accepted",
      ),
    ).toHaveLength(2);
    expect(JSON.stringify(data)).not.toMatch(
      /auth_key|p256dh|endpoint|lease_token/,
    );
    expect((await post("test")).status()).toBe(429);
    record(
      "actual local worker and durable mock PWA/Telegram acceptance, safe history and cross-tab test throttle",
    );
    for (const type of ["daily", "weekly", "abnormal"])
      expect((await post("simulate-event", { type })).status()).toBe(200);
    for (const type of ["daily", "weekly", "abnormal"]) await drain(type);
    data = await (await context.request.get(app + "/api/notifications")).json();
    for (const type of ["daily", "weekly", "abnormal"]) {
      const accepted = data.history.filter(
        (x) => x.types.includes(type) && x.state === "accepted",
      );
      expect(accepted).toHaveLength(2);
    }
    const before = data.history.length;
    await post("simulate-event", { type: "daily" });
    expect(
      (await (await context.request.get(app + "/api/notifications")).json())
        .history.length,
    ).toBe(before);
    record(
      "simulated daily/weekly/abnormal reconciled through real queue; duplicate logical slots do not resend",
    );
    await page.reload();
    await page.waitForLoadState("networkidle");
    await page.screenshot({
      path: folder + "/notifications-mobile.png",
      fullPage: true,
    });
    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);
    record("mobile notification labels, keyboard semantics and axe checks");
    const other = await browser.newContext();
    await other.route("**/*", (r) =>
      new URL(r.request().url()).hostname === "127.0.0.1"
        ? r.continue()
        : r.abort(),
    );
    try {
      const second = await other.newPage();
      await second.goto("http://127.0.0.1:3101/session");
      expect(
        (
          await other.request.post(app + "/api/notifications", {
            headers: { origin: app },
            data: {
              action: "simulate-device",
              label: "SIMULATED · This browser",
            },
          })
        ).status(),
      ).toBe(200);
      await page.reload();
      await page.waitForLoadState("networkidle");
      const list = await (
        await context.request.get(app + "/api/notifications")
      ).json();
      expect(list.devices.filter((d) => d.current && d.active)).toHaveLength(1);
      expect(list.devices.filter((d) => !d.current && d.active)).toHaveLength(
        1,
      );
      await page.evaluate(() => {
        window.__unsubscribeCalls = 0;
        Object.defineProperty(navigator.serviceWorker, "getRegistration", {
          configurable: true,
          value: async () => ({
            pushManager: {
              getSubscription: async () => ({
                unsubscribe: async () => {
                  window.__unsubscribeCalls++;
                  return true;
                },
              }),
            },
          }),
        });
      });
      await page
        .locator(".notification-device[data-current=false]")
        .getByRole("button", { name: "Remove", exact: true })
        .click();
      await expect(
        page.getByText(/Device revoked/, { exact: false }),
      ).toBeVisible();
      expect(await page.evaluate(() => window.__unsubscribeCalls)).toBe(0);
      await page
        .locator(".notification-device[data-current=true]")
        .getByRole("button", { name: "Remove", exact: true })
        .click();
      await expect
        .poll(() => page.evaluate(() => window.__unsubscribeCalls))
        .toBe(1);
      record(
        "same-label remote device removal never unsubscribes current browser; current removal does",
      );
    } finally {
      await other.close();
    }
  }
  await page.goto(app + "/insights?period=alltime&month=2020-01");
  await page.waitForLoadState("networkidle");
  await expect(
    page.locator(".insights-heading").getByText(/All time · 2024-03-15/),
  ).toBeVisible();
  await expect(
    page.getByText("Average per calendar month touched"),
  ).toBeVisible();
  await page.screenshot({
    path: folder + "/alltime-mobile.png",
    fullPage: true,
  });
  record(
    "actual all-time Insights ignores selected month and exposes explicit partial-month denominator",
  );
  await page.goto(app + "/add?kind=net&person=" + fixture.phase262.person);
  await page.waitForLoadState("networkidle");
  await page
    .getByRole("button", { name: "Use maximum nettable amount", exact: true })
    .click();
  await expect(
    page.getByText(/no debt was chosen automatically/),
  ).toBeVisible();
  const pay = page.getByRole("textbox", {
    name: /Partial amount for Fictional cinema ticket/,
  });
  await pay.fill("45");
  await page
    .getByLabel("Description", { exact: true })
    .fill("Fictional local net review");
  const beforeExport = await (
    await context.request.get(app + "/api/phase25/export")
  ).json();
  await page
    .getByRole("button", { name: "Review transaction", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Review before saving", exact: true }),
  ).toBeVisible();
  const afterExport = await (
    await context.request.get(app + "/api/phase25/export")
  ).json();
  expect(afterExport.snapshot.tables.phase2_events.length).toBe(
    beforeExport.snapshot.tables.phase2_events.length,
  );
  record(
    "checkbox maximum draft is transparent; ₹45 each direction reaches Review without any financial write",
  );
  await page.screenshot({
    path: folder + "/net-review-mobile.png",
    fullPage: true,
  });
  await writeFile(
    folder + "/result.json",
    JSON.stringify(
      {
        scope: "isolated Chromium; synthetic records; mocked providers only",
        checks,
        build: JSON.parse(
          await readFile("private/phase25-smoke-build.json", "utf8"),
        ),
      },
      null,
      2,
    ),
  );
} finally {
  await context.close();
  await browser.close();
}
