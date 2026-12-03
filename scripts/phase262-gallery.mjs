// Rendered application screens only. Fictional fixture; real providers blocked.
import { chromium, expect } from "@playwright/test";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import sharp from "sharp";
const app = "http://127.0.0.1:3100",
  fixture = JSON.parse(
    await readFile("private/phase262/visual-fixture.json", "utf8"),
  ),
  out = "private/phase262/preview-final";
await mkdir(out, { recursive: true });
await mkdir("docs/screenshots", { recursive: true });
const browser = await chromium.launch(),
  context = await browser.newContext(),
  page = await context.newPage(),
  screens = [],
  errors = [];
await context.route("**/*", (r) =>
  new URL(r.request().url()).hostname === "127.0.0.1"
    ? r.continue()
    : r.abort(),
);
await context.addInitScript(() => {
  localStorage.setItem("stash-privacy", "false");
});
page.on("pageerror", (e) => errors.push(e.message));
page.on("dialog", (d) => d.accept());
const cases = [
  ["home", "/?month=" + fixture.month],
  ["transactions", "/transactions?month=" + fixture.month],
  ["insights", "/insights?period=alltime"],
  ["reports", "/reports?period=alltime"],
  ["contacts", "/people"],
  ["groups", "/people?tab=groups"],
  [
    "contact",
    "/people?person=" + fixture.people[0].id + "&month=" + fixture.month,
  ],
  [
    "group",
    "/people?group=" + fixture.groups[0].id + "&month=" + fixture.month,
  ],
  [
    "shared-detail",
    "/transactions?month=" + fixture.month + "&detail=" + fixture.shared,
  ],
  ["expense", "/add?kind=personal_add"],
  ["shared-form", "/add?kind=shared&group=" + fixture.groups[0].id],
  ["repayment", "/add?kind=receive&person=" + fixture.people[0].id],
  ["netting", "/add?kind=net&person=" + fixture.phase262.person],
  ["settings", "/settings"],
  ["categories", "/categories"],
  ["notifications", "/notifications"],
  ["empty", "/transactions?q=FictionalNoMatchingRecord"],
];
try {
  await page.goto("http://127.0.0.1:3101/session");
  // Safe mock history for the presentation; no real permission or provider calls.
  await context.request.post(app + "/api/notifications", {
    headers: { origin: app },
    data: { action: "simulate-device", label: "SIMULATED · Preview browser" },
  });
  await context.request.post(app + "/api/notifications", {
    headers: { origin: app },
    data: { action: "simulate-event", type: "combined" },
  });
  for (const theme of ["light", "dark"])
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      await page.evaluate((t) => localStorage.setItem("stash-theme", t), theme);
      for (const [name, path] of cases) {
        await page.goto(app + path);
        await page.waitForLoadState("networkidle");
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        if (name === "netting") {
          await page
            .getByRole("button", {
              name: "Use maximum nettable amount",
              exact: true,
            })
            .click();
          await page
            .getByRole("textbox", {
              name: /Partial amount for Fictional cinema ticket/,
            })
            .fill("45");
          await page
            .getByLabel("Description", { exact: true })
            .fill("Fictional weekend netting");
        }
        await page.evaluate(async () => {
          await Promise.all(
            document
              .getAnimations()
              .filter(
                (a) => a.effect?.getComputedTiming().iterations !== Infinity,
              )
              .map((a) => a.finished.catch(() => {})),
          );
        });
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth + 1,
          ),
        ).toBe(true);
        const file = `${out}/${name}-${width}-${theme}.png`;
        await page.screenshot({ path: file, fullPage: true });
        screens.push({ name, width, theme, path: file });
        const curated = {
          "home-390-light": "mobile-home",
          "insights-390-light": "mobile-insights",
          "contacts-390-light": "contacts",
          "netting-390-light": "netting",
          "home-1440-light": "desktop-home",
          "notifications-1440-light": "notifications",
        }[`${name}-${width}-${theme}`];
        if (curated) {
          if (name === "insights" || name === "contacts")
            await page.evaluate((name) => {
              const el = document.querySelector(
                name === "insights" ? ".category-insights" : ".directory-grid",
              );
              window.scrollTo(
                0,
                window.scrollY + el.getBoundingClientRect().top - 100,
              );
            }, name);
          if (name === "netting")
            await page.locator(".allocation-list").scrollIntoViewIfNeeded();
          const image = await page.screenshot({ fullPage: false });
          await sharp(image)
            .resize({
              width: width === 1440 ? 1200 : 390,
              withoutEnlargement: true,
            })
            .webp({ quality: 82 })
            .toFile("docs/screenshots/" + curated + ".webp");
        }
      }
    }
  // Actual local service worker offline fallback, separate from device install.
  await page.goto(app + "/");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await page.waitForLoadState("networkidle");
  await context.setOffline(true);
  await page.goto(app + "/transactions");
  await expect(page.getByRole("heading", { name: /offline/i })).toBeVisible();
  await page.screenshot({ path: out + "/offline-1440.png" });
  await context.setOffline(false);
  expect(errors).toEqual([]);
  await writeFile(
    out + "/gallery.json",
    JSON.stringify(
      {
        scope:
          "actual isolated Stash UI; fictional records; no concept images/real account data; notification providers simulated",
        build: JSON.parse(
          await readFile("private/phase25-smoke-build.json", "utf8"),
        ),
        screens,
        errors,
        offline:
          "local Chromium service-worker fallback passed; physical Android install not claimed",
      },
      null,
      2,
    ),
  );
  console.log(
    `Captured${screens.length} private implemented-screen images plus offline; six optimized fictional product images in docs/screenshots.`,
  );
} finally {
  await context.close();
  await browser.close();
}
