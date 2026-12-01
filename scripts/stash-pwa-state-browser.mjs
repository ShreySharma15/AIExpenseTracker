import { chromium, expect } from "@playwright/test";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import sharp from "sharp";
const app = "http://127.0.0.1:3100",
  out = "private/phase26/refined",
  browser = await chromium.launch(),
  context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    recordVideo: {
      dir: out + "/recordings",
      size: { width: 390, height: 844 },
    },
  }),
  page = await context.newPage(),
  checks = [];
await mkdir(out, { recursive: true });
await context.route("**/*", (r) =>
  new URL(r.request().url()).hostname === "127.0.0.1"
    ? r.continue()
    : r.abort(),
);
page.on("dialog", (d) => d.accept());
const worker = await readFile("public/sw.js", "utf8");
let changed = false;
const mark = (s) => {
  checks.push(s);
  console.log("PASS " + s);
};
try {
  await page.goto("http://127.0.0.1:3101/session");
  const cookie = (await context.cookies()).find(
      (c) => c.name === "sb-127-auth-token",
    ),
    auth = JSON.parse(
      Buffer.from(cookie.value.slice(7), "base64url").toString(),
    );
  const delay = (ms) =>
    context.request.post("http://127.0.0.1:3101/fixture-read-delay?ms=" + ms, {
      headers: { Authorization: "Bearer " + auth.access_token },
    });
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  const cdp = await context.newCDPSession(page),
    manifest = await cdp.send("Page.getAppManifest");
  expect(manifest.url).toContain("manifest.webmanifest");
  expect(manifest.errors).toEqual([]);
  const parsed = JSON.parse(manifest.data);
  expect(parsed.name).toBe("Stash");
  expect(parsed.start_url).toBe("/");
  for (const size of [192, 512])
    for (const name of ["stash-icon", "stash-maskable"]) {
      const meta = await sharp(
        "public/" + name + "-" + size + ".png",
      ).metadata();
      expect(meta.width).toBe(size);
      expect(meta.height).toBe(size);
    }
  mark(
    "Browser manifest parses without errors and real192/512 standard+maskable icons validated",
  );
  await delay(1800);
  await page
    .getByRole("link", { name: "Insights", exact: true })
    .last()
    .click();
  await expect(
    page.locator(".loading-grid").filter({ visible: true }),
  ).toBeVisible({ timeout: 5000 });
  await page.screenshot({
    path: out + "/actual-route-loading-mobile.png",
    fullPage: true,
    animations: "disabled",
  });
  await delay(0);
  await expect(
    page.getByRole("heading", { name: "Your spending, in perspective" }),
  ).toBeVisible({ timeout: 15000 });
  mark(
    "Actual Next route skeleton observed under controlled local read latency,then real content replaces it",
  );
  const source = worker + "\n// isolated-browser-update-" + Date.now() + "\n";
  await writeFile("public/sw.js", source);
  changed = true;
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.getRegistration();
    await registration.update();
  });
  await expect(
    page.getByText("A Stash update is ready", { exact: true }),
  ).toBeVisible({ timeout: 15000 });
  await page.screenshot({
    path: out + "/pwa-update-mobile.png",
    fullPage: true,
  });
  const reloadDone = page.waitForEvent("load");
  await page
    .getByRole("button", { name: "Reload to update", exact: true })
    .click();
  await reloadDone;
  await expect(
    page.getByRole("heading", { name: "Your spending, in perspective" }),
  ).toBeVisible();
  mark(
    "Real service-worker update installs waiting worker,shows update banner and activates only on confirmed reload",
  );
  const cached = await page.evaluate(async () => {
    const names = await caches.keys(),
      paths = [];
    for (const name of names)
      for (const r of await (await caches.open(name)).keys())
        paths.push(new URL(r.url).pathname);
    return paths;
  });
  expect(
    cached.every((p) => ["/offline.html", "/stash-icon.svg"].includes(p)),
  ).toBe(true);
  await context.setOffline(true);
  await page.goto(app + "/settings");
  await expect(
    page.getByRole("heading", { name: "You’re offline" }),
  ).toBeVisible();
  await page.screenshot({ path: out + "/offline-mobile.png", fullPage: true });
  expect(await page.locator("form").count()).toBe(0);
  await context.setOffline(false);
  mark(
    "Offline shell contains no private data/form;cache restricted to public shell/icon",
  );
  await writeFile(
    out + "/pwa-state-evidence.json",
    JSON.stringify(
      {
        at: new Date().toISOString(),
        checks,
        scope:
          "Actual local Chromium serviceworker/loading;OS install/splash not claimed",
        physicalDeviceTested: false,
      },
      null,
      2,
    ),
  );
} catch (e) {
  await writeFile(
    out + "/pwa-state-evidence.json",
    JSON.stringify({ checks, failure: e.message }, null, 2),
  );
  throw e;
} finally {
  if (changed) await writeFile("public/sw.js", worker);
  await context.close();
  await browser.close();
}
