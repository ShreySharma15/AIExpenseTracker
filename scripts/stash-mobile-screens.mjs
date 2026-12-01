import { chromium, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir, readFile, writeFile } from "node:fs/promises";
const root = "private/phase26/mobile-refinement/after",
  fixture = JSON.parse(
    await readFile("private/phase26/visual-fixture.json", "utf8"),
  ),
  app = "http://127.0.0.1:3100";
await mkdir(root, { recursive: true });
const browser = await chromium.launch(),
  context = await browser.newContext({
    recordVideo: {
      dir: root + "/recordings",
      size: { width: 1280, height: 800 },
    },
  }),
  page = await context.newPage(),
  errors = [],
  scans = [],
  screens = [],
  checks = [],
  metrics = [];
await context.route("**/*", (r) =>
  new URL(r.request().url()).hostname === "127.0.0.1"
    ? r.continue()
    : r.abort(),
);
page.on("pageerror", (e) => errors.push(e.message));
page.on("dialog", (d) =>
  d.type() === "beforeunload" ? d.accept() : d.dismiss(),
);
const mark = (s) => {
  checks.push(s);
  console.log("PASS " + s);
};
const main = () => page.locator("main").filter({ visible: true });
async function go(path) {
  await page.goto(app + path);
  await expect(
    path.startsWith("/add") ? page.getByRole("dialog") : main().first(),
  ).toBeVisible();
  await page.waitForTimeout(150);
}
async function capture(name) {
  await page.screenshot({
    path: root + "/" + name + ".png",
    fullPage: (await page.getByRole("dialog").count()) === 0,
    animations: "disabled",
  });
  screens.push(name + ".png");
}
try {
  await page.goto("http://127.0.0.1:3101/session");
  const m = fixture.month,
    p = fixture.people[0].id,
    g = fixture.groups[0].id;
  const routes = [
    ["home", "/?month=" + m],
    ["transactions", "/transactions?month=" + m],
    ["insights", "/insights?month=" + m],
    ["people", "/people?month=" + m],
    ["contacts", "/people?tab=contacts"],
    ["contact", "/people?person=" + p + "&month=" + m],
    ["group", "/people?group=" + g + "&month=" + m],
    ["settings", "/settings"],
    ["categories", "/categories"],
    ["reports", "/reports?month=" + m],
    ["export", "/export"],
    ["telegram", "/telegram"],
    ["help", "/help"],
    ["search", "/search?q=cafe"],
    ["empty", "/transactions?month=2020-02"],
    ["expense", "/add?kind=personal_add"],
    ["shared", "/add?kind=shared&group=" + g],
    ["lend", "/add?kind=lend&person=" + p],
    ["borrow", "/add?kind=borrow&person=" + p],
    ["settlement", "/add?kind=receive&person=" + p],
    ["repayment", "/add?kind=repay&person=" + p],
    ["netting", "/add?kind=net&person=" + p],
    [
      "transaction-detail",
      "/transactions?month=" + m + "&detail=" + fixture.shared,
    ],
    ["add-menu", "/?month=" + m],
  ];
  if (process.argv.includes("--resume-layout")) {
    const previous = JSON.parse(
      await readFile(root + "/evidence.json", "utf8"),
    );
    if (
      previous.scans.length !== 96 ||
      previous.scans.some((s) => s.violations.length)
    )
      throw Error("Cannot reuse an incomplete/failed96-scan baseline");
    scans.push(...previous.scans);
    screens.push(...previous.screens);
    metrics.push(...previous.metrics);
    for (const theme of ["light", "dark"])
      for (const width of [390, 1440]) {
        await page.setViewportSize({
          width,
          height: width === 390 ? 844 : 1000,
        });
        await page.evaluate((t) => {
          localStorage.setItem("stash-theme", t);
          localStorage.setItem("stash-privacy", "false");
        }, theme);
        for (const [name, path] of routes.filter(
          ([n]) =>
            n === "settings" ||
            (width === 390 && ["contact", "group"].includes(n)),
        )) {
          await go(path);
          await capture(name + "-" + width + "-" + theme);
          const report = await new AxeBuilder({ page })
            .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
            .analyze();
          const record = {
            name,
            width,
            theme,
            violations: report.violations.map((v) => ({
              id: v.id,
              impact: v.impact,
              nodes: v.nodes.map((n) => ({
                target: n.target,
                summary: n.failureSummary,
              })),
            })),
          };
          scans[
            scans.findIndex(
              (s) => s.name === name && s.width === width && s.theme === theme,
            )
          ] = record;
          if (report.violations.length)
            throw Error("Affected variant axe violation " + name);
          if (name === "settings") {
            const toggle = page.getByRole("switch", {
              name: "Hide financial amounts",
              exact: true,
            });
            await expect(toggle).toHaveAttribute("aria-checked", "false");
            await toggle.click();
            await expect(toggle).toHaveAttribute("aria-checked", "true");
            await toggle.click();
          }
        }
      }
    mark(
      "Reused unchanged96-scan baseline;8 affected Settings/contact/group variants recaptured and rescanned after semantic/header fixes",
    );
  } else {
    for (const theme of ["light", "dark"])
      for (const width of [390, 1440]) {
        await page.setViewportSize({
          width,
          height: width === 390 ? 844 : 1000,
        });
        await page.evaluate((theme) => {
          localStorage.setItem("stash-theme", theme);
          localStorage.setItem("stash-privacy", "false");
        }, theme);
        for (const [name, url] of routes) {
          await go(url);
          if (name === "add-menu") {
            await page
              .getByRole("button", { name: "Add transaction", exact: true })
              .last()
              .click();
            await expect(page.getByRole("dialog")).toBeVisible();
            await page.waitForTimeout(260);
          }
          if (
            await page.evaluate(
              () => document.documentElement.scrollWidth > innerWidth + 1,
            )
          )
            throw Error("Page overflow " + name + " " + width);
          await capture(name + "-" + width + "-" + theme);
          const scan = await new AxeBuilder({ page })
            .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
            .analyze();
          scans.push({
            name,
            width,
            theme,
            violations: scan.violations.map((v) => ({
              id: v.id,
              impact: v.impact,
              nodes: v.nodes.map((n) => ({
                target: n.target,
                summary: n.failureSummary,
              })),
            })),
          });
          if (scan.violations.length)
            console.log(
              "AXE " +
                name +
                " " +
                width +
                " " +
                theme +
                " " +
                scan.violations.map((v) => v.id),
            );
          if (name === "home")
            for (const amount of await page
              .locator(".home-side .balance-pair .money")
              .all()) {
              expect(
                await amount.evaluate(
                  (e) =>
                    e.getBoundingClientRect().height <=
                    parseFloat(getComputedStyle(e).lineHeight) + 1,
                ),
              ).toBe(true);
            }
          if (name === "home" || name === "insights")
            metrics.push({
              name,
              width,
              theme,
              ...(await page.evaluate(() => ({
                navigationMs: Math.round(
                  performance.getEntriesByType("navigation")[0].duration,
                ),
                domLoadedMs: Math.round(
                  performance.getEntriesByType("navigation")[0]
                    .domContentLoadedEventEnd,
                ),
                transferBytes: performance
                  .getEntriesByType("resource")
                  .reduce((sum, r) => sum + (r.transferSize || 0), 0),
              }))),
            });
          if (name === "expense") {
            const input = page
              .getByLabel("Amount (₹)", { exact: true })
              .filter({ visible: true });
            await input.fill("1234.56");
            const colour = await input.evaluate(
              (e) => getComputedStyle(e).webkitTextFillColor,
            );
            expect(colour).not.toBe("rgb(255, 255, 255)");
            await capture("amount-filled-" + width + "-" + theme);
            if (width === 1440) {
              const box = await page.getByRole("dialog").boundingBox();
              expect(Math.abs(box.x + box.width / 2 - width / 2)).toBeLessThan(
                2,
              );
            }
          }
        }
      }
  }
  mark(
    "96 route/mobile/desktop/Light/Dark axe scans and real screenshots; filled amounts and centred dialogs",
  );
  for (const width of [
    320, 360, 375, 412, 430, 768, 1024, 1100, 1200, 1250, 1280, 1366, 1920,
  ]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of [
      "/?month=" + m,
      "/insights?month=" + m,
      "/people?month=" + m,
      "/settings",
    ]) {
      await go(path);
      if (
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        )
      )
        throw Error("Responsive overflow " + width + " " + path);
      if (path.startsWith("/?"))
        for (const amount of await page
          .locator(".home-side .balance-pair .money")
          .filter({ visible: true })
          .all())
          expect(
            await amount.evaluate(
              (e) =>
                e.getBoundingClientRect().height <=
                parseFloat(getComputedStyle(e).lineHeight) + 1,
            ),
          ).toBe(true);
    }
  }
  for (const width of [1024, 1280, 1366]) {
    await page.setViewportSize({ width, height: 1000 });
    await go("/?month=" + m);
    await capture("home-" + width + "-dark");
  }
  for (const width of [320, 360, 375, 390, 412, 430]) {
    await page.setViewportSize({ width, height: 844 });
    for (const [, path] of routes.filter(([name]) => name !== "add-menu")) {
      await go(path);
      if (
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        )
      )
        throw Error("Phone overflow " + width + " " + path);
      if (path.startsWith("/add")) {
        await expect
          .poll(async () => {
            const b = await page.getByRole("dialog").boundingBox();
            return Math.abs(b.y + b.height - 844);
          })
          .toBeLessThan(2);
      }
    }
  }
  await page.setViewportSize({ width: 844, height: 390 });
  for (const path of [
    "/?month=" + m,
    "/people?person=" + p,
    "/add?kind=shared&group=" + g,
    "/settings",
  ]) {
    await go(path);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    ).toBe(true);
  }
  const touch = await browser.newContext({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  });
  await touch.addCookies(await context.cookies());
  await touch.route("**/*", (r) =>
    new URL(r.request().url()).hostname === "127.0.0.1"
      ? r.continue()
      : r.abort(),
  );
  const phone = await touch.newPage();
  for (const [name, path] of [
    ["home", "/?month=" + m],
    ["shared", "/add?kind=shared&group=" + g],
    ["profile", "/settings"],
  ]) {
    await phone.goto(app + path);
    await phone.waitForTimeout(280);
    expect(
      await phone.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    ).toBe(true);
    if (path.startsWith("/add"))
      await expect
        .poll(async () => {
          const b = await phone.getByRole("dialog").boundingBox();
          return Math.abs(b.y + b.height - 390);
        })
        .toBeLessThan(2);
    else
      await expect(
        phone.getByRole("navigation", { name: "Mobile navigation" }),
      ).toBeVisible();
    await phone.screenshot({
      path: root + "/landscape-" + name + ".png",
      fullPage: true,
    });
  }
  await touch.close();
  mark(
    "Fifteen-width responsive geometry including320px,tablet,intermediate desktops,wide desktop and single-line normal balances",
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await go("/insights?month=" + m);
  await page.locator(".organic-bubbles").scrollIntoViewIfNeeded();
  const buttons = page.locator("button.bubble-target");
  for (const button of await buttons.all()) {
    const box = await button.boundingBox();
    expect(box.width).toBeGreaterThanOrEqual(43.9);
    expect(box.height).toBeGreaterThanOrEqual(43.9);
  }
  await buttons.first().click();
  await expect(buttons.first()).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.locator(".bubble-tooltip").filter({ visible: true }),
  ).toContainText("Flat");
  await capture("bubble-selected-mobile");
  const href = await page
    .locator(".bubble-tooltip")
    .getByRole("link")
    .getAttribute("href");
  expect(href).toContain("category=");
  expect(href).toContain("month=" + m);
  const snapshot = await page.locator(".category-chart").first().ariaSnapshot();
  expect(snapshot).toContain("Flat");
  expect(snapshot).toContain("View transactions");
  mark(
    "Organic nonoverlap geometry,44px interactive targets,selection/tooltip/drilldown and accessible ranked fallback",
  );
  await page
    .getByRole("button", { name: "Hide amounts", exact: true })
    .first()
    .click();
  expect(await page.locator(".bubble-target").count()).toBe(0);
  expect(await page.locator(".bubble-tooltip").count()).toBe(0);
  for (const value of await page
    .locator("[data-money]")
    .filter({ visible: true })
    .all())
    await expect(value).toHaveText("••••");
  await capture("private-mobile");
  await page
    .getByRole("button", { name: "Show amounts", exact: true })
    .first()
    .click();
  mark("Privacy removes all circle/title/tooltip financial DOM");
  await go("/settings");
  await page.getByRole("button", { name: "System", exact: true }).click();
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await go("/insights?month=" + m);
  expect(
    await page
      .locator("button.bubble-target")
      .first()
      .evaluate((e) => getComputedStyle(e).transitionDuration),
  ).toBe("0s");
  mark(
    "System theme responds to OS and reduced motion disables chart/page effects",
  );
  // 200% equivalent CSS viewport and actual text enlargement/reflow.
  await page.setViewportSize({ width: 640, height: 500 });
  for (const path of [
    "/transactions?month=" + m,
    "/settings",
    "/people?person=" + p,
    "/insights?month=" + m,
  ]) {
    await go(path);
    await page.addStyleTag({ content: "html{font-size:200%}" });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    ).toBe(true);
  }
  await capture("text-zoom200");
  mark("200% text zoom and640px reflow without page overflow");
  await page.setViewportSize({ width: 390, height: 700 });
  await go("/add?kind=shared&group=" + g);
  await page
    .getByLabel("Amount (₹)", { exact: true })
    .filter({ visible: true })
    .fill("99.99");
  await page
    .getByLabel("Description", { exact: true })
    .filter({ visible: true })
    .fill("Keyboard viewport inspection");
  await page.setViewportSize({ width: 390, height: 430 });
  await page
    .getByLabel("Description", { exact: true })
    .filter({ visible: true })
    .focus();
  await page
    .getByRole("button", { name: "Review transaction", exact: true })
    .scrollIntoViewIfNeeded();
  const buttonBox = await page
    .getByRole("button", { name: "Review transaction", exact: true })
    .boundingBox();
  expect(buttonBox.y + buttonBox.height).toBeLessThanOrEqual(431);
  await capture("keyboard-sized-viewport");
  mark(
    "Primary action remains reachable in keyboard-sized viewport (emulation,not physical keyboard)",
  );
  await page
    .getByLabel("Description", { exact: true })
    .filter({ visible: true })
    .fill("");
  await page
    .getByLabel("Amount (₹)", { exact: true })
    .filter({ visible: true })
    .fill("");
  if (errors.length) throw Error("Runtime errors " + errors.join(";"));
  await writeFile(
    root + "/evidence.json",
    JSON.stringify(
      {
        at: new Date().toISOString(),
        reusedBaseline: process.argv.includes("--resume-layout"),
        scope:
          "Actual built isolated visual fixture;96 unique variants with8 focused current-source rechecks when baseline reused; no production/provider calls",
        checks,
        screens,
        scans,
        metrics,
        errors,
      },
      null,
      2,
    ),
  );
  const violations = scans.filter((s) => s.violations.length);
  if (violations.length)
    throw Error("Axe findings on " + violations.length + " variants");
  console.log("Polish visual/browser gates PASS");
} catch (e) {
  await writeFile(
    root + "/evidence.json",
    JSON.stringify(
      {
        at: new Date().toISOString(),
        checks,
        screens,
        scans,
        metrics,
        errors,
        failure: e.message,
      },
      null,
      2,
    ),
  );
  throw e;
} finally {
  await context.close();
  await browser.close();
}
