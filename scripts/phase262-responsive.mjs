// Actual loopback UI. Long-label stress changes DOM text only, never the ledger.
import { chromium, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFile, writeFile, mkdir } from "node:fs/promises";
const app = "http://127.0.0.1:3100";
const fixture = JSON.parse(
  await readFile("private/phase262/visual-fixture.json", "utf8"),
);
const folder = "private/phase262/responsive";
await mkdir(folder, { recursive: true });
const browser = await chromium.launch();
const context = await browser.newContext();
const page = await context.newPage();
const checks = [],
  scans = [],
  errors = [];
await context.route("**/*", (r) =>
  new URL(r.request().url()).hostname === "127.0.0.1"
    ? r.continue()
    : r.abort(),
);
page.on("pageerror", (e) => errors.push(e.message));
try {
  await page.goto("http://127.0.0.1:3101/session");
  await page.evaluate(() => localStorage.setItem("stash-privacy", "false"));
  for (const theme of ["light", "dark"])
    for (const width of [320, 360, 390, 430]) {
      await page.setViewportSize({ width, height: 900 });
      await page.evaluate((t) => localStorage.setItem("stash-theme", t), theme);
      await page.goto(app + "/transactions?period=alltime&type=shared");
      await page.waitForLoadState("networkidle");
      const row = page
        .locator(".transaction-row")
        .filter({ has: page.locator(".metadata-shared") })
        .first();
      await expect(row).toBeVisible();
      // Exercise the real component/CSS at its maximum plausible text lengths;
      // preserve Shared/icon/separator markup and accessible row semantics.
      await row.locator(".transaction-metadata").evaluate((el) => {
        const items = el.querySelectorAll(".metadata-item");
        for (let i = 1; i < items.length; i++) {
          const text = items[i].lastElementChild;
          text.textContent =
            i === 1
              ? "Fictional household supplies and maintenance"
              : "FictionalWeekendTravelGroupWithAnUnbrokenLongName";
        }
      });
      const geometry = await row.evaluate((el) => {
        const meta = el.querySelector(".transaction-metadata"),
          icon = el.querySelector(".metadata-shared svg");
        const box = meta.getBoundingClientRect(),
          ib = icon.getBoundingClientRect();
        return {
          overflow: document.documentElement.scrollWidth > innerWidth + 1,
          metadataOverflow: meta.scrollWidth > meta.clientWidth + 1,
          iconWidth: ib.width,
          iconHeight: ib.height,
          escaped: [...meta.querySelectorAll(".metadata-item")].some(
            (e) => e.getBoundingClientRect().right > box.right + 1,
          ),
        };
      });
      expect(geometry).toEqual({
        overflow: false,
        metadataOverflow: false,
        iconWidth: 13,
        iconHeight: 13,
        escaped: false,
      });
      await page.evaluate(async () =>
        Promise.all(
          document
            .getAnimations()
            .filter(
              (a) => a.effect?.getComputedTiming().iterations !== Infinity,
            )
            .map((a) => a.finished.catch(() => {})),
        ),
      );
      const axe = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      expect(axe.violations.map((v) => v.id)).toEqual([]);
      scans.push({ theme, width, geometry, violations: [] });
      await page.screenshot({
        path: `${folder}/metadata-${width}-${theme}.png`,
        fullPage: true,
      });
    }
  checks.push(
    "8 actual 320–430px Light/Dark long-label DOM stress layouts; no overflow, fixed 13px icon, zero axe violations; ledger untouched",
  );
  await page.setViewportSize({ width: 1440, height: 1000 });
  const group = fixture.groups[0].id;
  await page.goto(
    app + "/insights?period=alltime&month=2020-01&group=" + group,
  );
  await page.waitForLoadState("networkidle");
  await expect(
    page.getByText("Average per calendar month touched"),
  ).toBeVisible();
  const groupLink = page.getByRole("link", {
    name: /Flatmates Filtered transactions/,
  });
  const groupUrl = new URL(await groupLink.getAttribute("href"), app);
  expect(groupUrl.searchParams.get("period")).toBe("alltime");
  expect(groupUrl.searchParams.get("group")).toBe(group);
  await groupLink.click();
  await expect.poll(() => new URL(page.url()).pathname).toBe("/transactions");
  await page.waitForLoadState("networkidle");
  expect(new URL(page.url()).searchParams.get("period")).toBe("alltime");
  const rows = page.locator(".transaction-row");
  await expect(rows.first()).toBeVisible();
  expect(await rows.count()).toBeGreaterThan(0);
  for (const text of await rows
    .locator(".transaction-metadata")
    .allTextContents())
    expect(text).toContain("Flatmates");
  checks.push(
    "all-time Insights group drilldown retains actual all-time scope and yields only matching shared rows",
  );
  await page.goto(app + "/reports?period=alltime&month=2020-01&group=" + group);
  await page.waitForLoadState("networkidle");
  const categoryLink = page
    .locator('a[href*="/transactions?"][href*="category="]')
    .first();
  const categoryUrl = new URL(await categoryLink.getAttribute("href"), app);
  expect(categoryUrl.searchParams.get("period")).toBe("alltime");
  expect(categoryUrl.searchParams.get("group")).toBe(group);
  const category = categoryUrl.searchParams.get("category");
  expect(category).toBeTruthy();
  await categoryLink.click();
  await expect
    .poll(() => new URL(page.url()).searchParams.get("category"))
    .toBe(category);
  await page.waitForLoadState("networkidle");
  expect(new URL(page.url()).searchParams.get("category")).toBe(category);
  await expect(page.locator(".transaction-row").first()).toBeVisible();
  checks.push(
    "actual all-time Reports category drilldown retains group/category/all-time filters and renders matching entries",
  );
  for (const route of ["/insights?period=alltime", "/notifications"])
    for (const theme of ["light", "dark"]) {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.evaluate((t) => localStorage.setItem("stash-theme", t), theme);
      await page.goto(app + route);
      await page.waitForLoadState("networkidle");
      await page.evaluate(async () =>
        Promise.all(
          document
            .getAnimations()
            .filter(
              (a) => a.effect?.getComputedTiming().iterations !== Infinity,
            )
            .map((a) => a.finished.catch(() => {})),
        ),
      );
      const axe = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      expect(axe.violations.map((v) => v.id)).toEqual([]);
      scans.push({ route, theme, width: 390, violations: [] });
    }
  for (const theme of ["light", "dark"])
    for (const width of [320, 390, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.evaluate((t) => localStorage.setItem("stash-theme", t), theme);
      await page.goto(app + "/insights?period=alltime");
      await page.waitForLoadState("networkidle");
      const comparison = page.locator(".cash-comparison");
      // Mobile advanced sections are collapsed by design.
      const details = comparison.locator("xpath=ancestor::details");
      if (
        (await details.count()) &&
        (await details.first().getAttribute("open")) === null
      )
        await details.first().locator("summary").first().click();
      const values = await comparison
        .locator("strong")
        .evaluateAll((elements) =>
          elements.map((el) => {
            const outer = getComputedStyle(el),
              money = el.querySelector(".money"),
              amount = getComputedStyle(money),
              range = document.createRange();
            range.selectNodeContents(money);
            const lines = new Set(
              [...range.getClientRects()].map((r) => Math.round(r.top)),
            );
            const bounds = money.getBoundingClientRect(),
              parent = el.getBoundingClientRect();
            return {
              outerColour: outer.color,
              amountColour: amount.color,
              outerSize: outer.fontSize,
              amountSize: amount.fontSize,
              lines: lines.size,
              overflow: bounds.right > parent.right + 1,
            };
          }),
        );
      expect(values).toHaveLength(2);
      for (const value of values) {
        expect(value.amountColour).toBe(value.outerColour);
        expect(value.amountSize).toBe(value.outerSize);
        expect(parseFloat(value.amountSize)).toBeGreaterThanOrEqual(22);
        expect(value.lines).toBe(1);
        expect(value.overflow).toBe(false);
      }
      expect(values[0].amountColour).not.toBe(values[1].amountColour);
      await comparison.screenshot({
        path: `${folder}/cash-comparison-${width}-${theme}.png`,
      });
    }
  checks.push(
    "6 Light/Dark 320/390/1440px cash-comparison checks: full one-line normal amounts, no overflow, distinct semantic colours and full inherited type size",
  );
  checks.push(
    "final Insights monthly-average layout and Notifications heading: 4 affected mobile Light/Dark axe scans passed",
  );
  expect(errors).toEqual([]);
  await writeFile(
    folder + "/result.json",
    JSON.stringify(
      {
        scope:
          "isolated synthetic Chromium; DOM-only metadata stress explicitly distinguished; no provider/physical device claims",
        build: JSON.parse(
          await readFile("private/phase25-smoke-build.json", "utf8"),
        ),
        checks,
        scans,
        errors,
      },
      null,
      2,
    ),
  );
  console.log(checks.map((c) => "PASS " + c).join("\n"));
} finally {
  await context.close();
  await browser.close();
}
