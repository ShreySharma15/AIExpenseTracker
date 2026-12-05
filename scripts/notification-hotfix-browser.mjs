// Built loopback app only. Real browser fetch/SW; synthetic PushManager and providers.
import { chromium, devices, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { createECDH, randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
const app = "http://127.0.0.1:3100",
  folder = "private/phase262/hotfix";
await mkdir(folder, { recursive: true });
const browser = await chromium.launch(),
  checks = [],
  headers = [];
const pair = createECDH("prime256v1");
pair.generateKeys();
const key = pair.getPublicKey().toString("base64url");
const subscription = {
  endpoint: "https://fcm.googleapis.com/fcm/send/SYNTHETIC-HOTFIX",
  keys: { p256dh: key, auth: randomBytes(16).toString("base64url") },
};
const record = (text) => {
  checks.push(text);
  console.log("PASS " + text);
};
async function context() {
  const c = await browser.newContext({
    ...devices["Pixel 7"],
    serviceWorkers: "allow",
  });
  await c.route("**/*", (r) =>
    ["127.0.0.1", "localhost"].includes(new URL(r.request().url()).hostname)
      ? r.continue()
      : r.abort(),
  );
  return c;
}
try {
  const c = await context();
  await c.request.get("http://localhost:3101/session", { maxRedirects: 0 });
  const p = await c.newPage();
  await p.goto("http://localhost:3100/notifications");
  await expect(
    p.getByRole("button", { name: "Save notification settings", exact: true }),
  ).toBeVisible();
  const blocked = p.waitForResponse(
    (r) =>
      r.url().endsWith("/api/notifications") && r.request().method() === "POST",
  );
  await p
    .getByRole("button", { name: "Save notification settings", exact: true })
    .click();
  expect((await blocked).status()).toBe(403);
  await expect(p.locator(".notification-settings [role=alert]")).toHaveText(
    "Same-origin JSON request required.",
  );
  record(
    "installed-style browser reproduces canonical-origin mismatch; guard fails closed",
  );
  await c.close();

  const good = await context();
  expect(
    (
      await good.request.post(app + "/api/notifications", {
        headers: { origin: app },
        data: { action: "test" },
      })
    ).status(),
  ).toBe(401);
  record("correct-origin JSON still requires owner authentication");
  await good.addInitScript(
    ({ key, subscription }) => {
      const match = window.matchMedia.bind(window);
      window.matchMedia = (q) => {
        const m = match(q);
        if (q === "(display-mode: standalone)")
          Object.defineProperty(m, "matches", { value: true });
        return m;
      };
      Object.defineProperty(Notification, "permission", {
        get: () => "granted",
      });
      Notification.requestPermission = async () => "granted";
      let current = null;
      PushManager.prototype.getSubscription = async () => current;
      PushManager.prototype.subscribe = async () => {
        current = {
          options: {
            applicationServerKey: Uint8Array.from(
              atob(key.replace(/-/g, "+").replace(/_/g, "/")),
              (c) => c.charCodeAt(0),
            ).buffer,
          },
          toJSON: () => subscription,
          unsubscribe: async () => {
            current = null;
            return true;
          },
        };
        return current;
      };
    },
    { key, subscription },
  );
  // Change GET presentation only to exercise the real register() client path.
  // Actual POST, database, owner auth, cookie, CSRF and worker remain untouched.
  await good.route("**/api/notifications", async (r) => {
    if (r.request().method() !== "GET") return r.continue();
    const response = await r.fetch(),
      body = await response.json();
    await r.fulfill({
      response,
      json: { ...body, mock: false, pushReady: true, publicKey: key },
    });
  });
  await good.request.get("http://127.0.0.1:3101/session", { maxRedirects: 0 });
  const read = async () =>
    (await good.request.get(app + "/api/notifications")).json();
  const post = (action, extra = {}) =>
    good.request.post(app + "/api/notifications", {
      headers: { origin: app },
      data: { action, ...extra },
    });
  // Preserve rate-limit semantics. Recreate the disposable fixture between runs;
  // never clear test identities or advance clocks to bypass its durable throttle.
  const initial = await read();
  if (
    initial.history.some((h) => h.types.includes("test")) ||
    initial.devices.length
  )
    throw Error(
      "Fresh isolated fixture required: restart local-smoke before rerunning; do not reset notification quotas.",
    );
  expect(
    (
      await post("preferences", {
        value: { enabled: false, pwa: true, telegram: false },
      })
    ).status(),
  ).toBe(200);
  const before = (
    await (await good.request.get(app + "/api/phase25/export")).json()
  ).snapshot.tables;
  const page = await good.newPage();
  page.on("request", async (r) => {
    if (!r.url().endsWith("/api/notifications") || r.method() !== "POST")
      return;
    const h = await r.allHeaders();
    headers.push({
      action: r.postDataJSON().action,
      origin: h.origin,
      contentType: h["content-type"],
      fetchSite: h["sec-fetch-site"],
    });
  });
  await page.goto(app + "/notifications");
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  const master = page.getByRole("checkbox", {
    name: "Enable smart notifications",
    exact: true,
  });
  const test = page.getByRole("button", {
    name: "Send explicit test",
    exact: true,
  });
  const save = async () => {
    await page
      .getByRole("button", { name: "Save notification settings", exact: true })
      .click();
    await expect(
      page.locator(".notification-settings > [role=status]"),
    ).toHaveText(
      "Settings saved. Queued messages will respect your current choices.",
    );
  };
  await expect(master).not.toBeChecked();
  await expect(test).toBeDisabled();
  await master.check();
  await save();
  await page.reload();
  await expect(master).toBeChecked();
  await expect(test).toBeDisabled();
  record(
    "master consent saves and survives reload; permission alone does not enable test",
  );
  await master.uncheck();
  await save();
  await master.check();
  await page
    .getByRole("button", { name: "Enable / renew on this device", exact: true })
    .click();
  await expect(
    page.locator(".notification-settings > [role=status]"),
  ).toHaveText("This device registered.");
  await expect(master).toBeChecked();
  await expect(test).toBeDisabled();
  let data = await read();
  expect(data.preferences.enabled).toBe(false);
  expect(data.preferences.telegram).toBe(false);
  expect(data.devices.filter((d) => d.active && d.current)).toHaveLength(1);
  record(
    "real register action succeeds with automatic browser JSON/Origin headers; preserves unsaved master without auto-consent",
  );
  await save();
  await page.reload();
  await expect(master).toBeChecked();
  await expect(test).toBeEnabled();
  await page
    .getByRole("button", { name: "Enable / renew on this device", exact: true })
    .click();
  await expect(
    page.locator(".notification-settings > [role=status]"),
  ).toHaveText("This device registered.");
  expect((await read()).devices.filter((d) => d.active)).toHaveLength(1);
  await test.click();
  await expect(
    page.locator(".notification-settings > [role=status]"),
  ).toContainText("Test queued");
  for (let i = 0; i < 12; i++) {
    data = await read();
    if (
      data.history.some(
        (h) => h.types.includes("test") && h.state === "accepted",
      )
    )
      break;
    await good.request.post(app + "/api/internal/recovery", {
      headers: { authorization: "Bearer synthetic-cron" },
    });
  }
  expect(
    data.history.filter(
      (h) => h.types.includes("test") && h.state === "accepted",
    ),
  ).toHaveLength(1);
  expect((await post("test")).status()).toBe(429);
  record(
    "saved consent + active device enables test; mock delivery accepted once, renewal idempotent, repeat test throttled",
  );
  await page.getByRole("button", { name: "Remove", exact: true }).click();
  await expect(
    page.locator(".notification-settings > [role=status]"),
  ).toContainText("Device revoked.");
  await expect(test).toBeDisabled();
  expect((await read()).devices.filter((d) => d.active)).toHaveLength(0);
  for (const h of [
    {},
    { origin: "https://evil.invalid" },
    { origin: app, "content-type": "text/plain" },
  ]) {
    const r = await good.request.post(app + "/api/notifications", {
      headers: h,
      data: JSON.stringify({
        action: "preferences",
        value: { enabled: false },
      }),
    });
    expect(r.status()).toBe(403);
  }
  expect((await read()).preferences.enabled).toBe(true);
  expect(
    (await (await good.request.get(app + "/api/phase25/export")).json())
      .snapshot.tables,
  ).toEqual(before);
  record(
    "revocation disables test; missing/foreign Origin and non-JSON rejected; financial export unchanged",
  );
  expect(headers.length).toBeGreaterThan(5);
  for (const h of headers) {
    expect(h.origin).toBe(app);
    expect(h.contentType).toBe("application/json");
  }
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
  await page.screenshot({
    path: folder + "/notification-hotfix-mobile.png",
    fullPage: true,
  });
  record(
    "real service-worker controlled mobile/standalone emulation; automatic same-origin headers; accessibility scan clear",
  );
  await writeFile(
    folder + "/browser-result.json",
    JSON.stringify(
      {
        scope:
          "Isolated built Chromium mobile/standalone emulation. Real SW/fetch/API/database. Synthetic permission/subscription and mocked transports; NOT actual Android/provider receipt.",
        checks,
        headers,
        build: JSON.parse(
          await readFile("private/phase25-smoke-build.json", "utf8"),
        ),
      },
      null,
      2,
    ),
  );
  await good.close();
} finally {
  await browser.close();
}
