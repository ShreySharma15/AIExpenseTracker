import { chromium, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFile, writeFile } from "node:fs/promises";
const root = "private/phase26/mobile-refinement/after",
  evidence = JSON.parse(await readFile(root + "/evidence.json", "utf8"));
if (
  evidence.failure ||
  evidence.scans.length !== 96 ||
  evidence.scans.some((s) => s.violations.length)
)
  throw Error("A passing96-variant baseline is required");
const fixture=JSON.parse(await readFile("private/phase26/visual-fixture.json","utf8"));
const browser = await chromium.launch(),
  context = await browser.newContext(),
  page = await context.newPage(),
  checks = [],
  rescans = [];
await context.route("**/*", (r) =>
  new URL(r.request().url()).hostname === "127.0.0.1"
    ? r.continue()
    : r.abort(),
);
try {
  await page.goto("http://127.0.0.1:3101/session");
  for (const theme of ["light", "dark"])
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      await page.evaluate((t) => {
        localStorage.setItem("stash-theme", t);
        localStorage.setItem("stash-privacy", "false");
      }, theme);
      for (const name of width === 390 ? ["reports", "help"] : ["help"]) {
        await page.goto("http://127.0.0.1:3100/" + name+(name==="reports"?"?month="+fixture.month:""));
        await page.waitForLoadState("networkidle");
        const result = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
          .analyze();
        expect(result.violations).toEqual([]);
        const scan = { name, width, theme, violations: [] };
        evidence.scans[
          evidence.scans.findIndex(
            (s) => s.name === name && s.width === width && s.theme === theme,
          )
        ] = scan;
        rescans.push(scan);
        if (name === "help") {
          await expect(
            page.locator("main").filter({ visible: true }),
          ).toContainText("Only Confirm transaction saves the purchase.");
          await expect(
            page.locator("main").filter({ visible: true }),
          ).not.toContainText("purchase saves immediately");
        }
        await page.screenshot({
          path: root + "/" + name + "-" + width + "-" + theme + ".png",
          fullPage: true,
          animations: "disabled",
        });
      }
    }
  checks.push(
    "Six affected Reports/Help variants rescanned with zeroaxe violations; website guidance explicitly Review then Confirm",
  );
  for (const width of [320, 360, 375, 390, 412, 430]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("http://127.0.0.1:3100/reports?month="+fixture.month);
    await page.waitForLoadState("networkidle");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    ).toBe(true);
    const amounts = page
      .locator(".report-table .money")
      .filter({ visible: true });
    expect(await amounts.count()).toBeGreaterThan(0);
    expect(await amounts.filter({hasText:"12,000.00"}).count()).toBeGreaterThan(0);
    expect(await amounts.filter({hasText:"33,885.50"}).count()).toBeGreaterThan(0);
    for (const amount of await amounts.all())
      expect(
        await amount.evaluate(
          (e) =>
            e.getBoundingClientRect().height <=
            parseFloat(getComputedStyle(e).lineHeight) + 1,
        ),
      ).toBe(true);
  }
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("http://127.0.0.1:3100/reports?month="+fixture.month);
  expect(
    await page
      .locator(".table-scroll").filter({visible:true})
      .evaluate((e) => e.scrollWidth > e.clientWidth),
  ).toBe(true);
  checks.push(
    "Ordinary table money retains complete decimal pairs on one line at allsix phone widths; named horizontal region remains scrollable and page does not overflow",
  );
  evidence.priorCaptureAt = evidence.at;
  evidence.at = new Date().toISOString();
  evidence.finalFocusedRechecks = rescans;
  evidence.scope =
    "Actual synthetic build:96 unique route/theme variants;8 earlier affected rechecks and6 finalReports/Help rechecks; unchanged baseline paths reused intentionally. PhysicalAndroid/IME/AT not tested.";
  evidence.checks.push(...checks);
  await writeFile(root + "/evidence.json", JSON.stringify(evidence, null, 2));
  await writeFile(
    root + "/final-rechecks.json",
    JSON.stringify({ at: evidence.at, checks, rescans }, null, 2),
  );
  console.log(checks.map((s) => "PASS " + s).join("\n"));
} finally {
  await context.close();
  await browser.close();
}
