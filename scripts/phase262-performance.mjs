// Local browser timings only. Not hosted, Lighthouse or a physical Android claim.
import { chromium, expect } from "@playwright/test";
import { readFile, writeFile } from "node:fs/promises";
const app = "http://127.0.0.1:3100",
  backend = "http://127.0.0.1:3101",
  fixture = JSON.parse(
    await readFile("private/phase262/visual-fixture.json", "utf8"),
  );
const browser = await chromium.launch(),
  context = await browser.newContext({ viewport: { width: 390, height: 844 } }),
  page = await context.newPage(),
  measurements = [];
await context.route("**/*", (r) =>
  new URL(r.request().url()).hostname === "127.0.0.1"
    ? r.continue()
    : r.abort(),
);
try {
  await page.goto(backend + "/session");
  const cookie = (await context.cookies()).find(
    (c) => c.name === "sb-127-auth-token",
  );
  const token = JSON.parse(
    Buffer.from(cookie.value.slice(7), "base64url").toString(),
  ).access_token;
  const delay = async (ms) => {
    const r = await context.request.post(
      backend + "/fixture-read-delay?ms=" + ms,
      { headers: { authorization: "Bearer " + token } },
    );
    expect(r.status()).toBe(200);
  };
  for (const [name, person, ms] of [
    ["cold", fixture.people[0], 0],
    ["cached", fixture.people[0], 0],
    ["slow900", fixture.people[1], 900],
  ]) {
    await delay(ms);
    await page.goto(app + "/people");
    await expect(page.locator(".directory-grid")).toBeVisible();
    await page.evaluate((personName) => {
      window.__destinationTiming = {
        start: null,
        shell: null,
        content: null,
        cls: 0,
      };
      new PerformanceObserver((list) => {
        for (const e of list.getEntries())
          if (!e.hadRecentInput) window.__destinationTiming.cls += e.value;
      }).observe({ type: "layout-shift", buffered: false });
      const visible = (e) =>
        !!e &&
        e.getClientRects().length > 0 &&
        getComputedStyle(e).visibility !== "hidden";
      document.addEventListener(
        "click",
        () => {
          window.__destinationTiming.start = performance.now();
        },
        { once: true, capture: true },
      );
      const observer = new MutationObserver(() => {
        const p = window.__destinationTiming;
        if (p.start === null) return;
        const shell = [
          ...document.querySelectorAll(".destination-skeleton"),
        ].some(visible);
        if (shell && p.shell === null) p.shell = performance.now() - p.start;
        const content = [...document.querySelectorAll("main h2,main h3")].some(
          (e) => visible(e) && e.textContent.trim() === personName,
        );
        if (content && !shell) {
          p.content = performance.now() - p.start;
          observer.disconnect();
        }
      });
      observer.observe(document.getElementById("main-content"), {
        childList: true,
        subtree: true,
        attributes: true,
      });
    }, person.name);
    await page
      .locator('a[href="/people?person=' + person.id + '"]')
      .first()
      .click();
    await expect(
      page.getByRole("heading", { name: person.name, exact: true }),
    ).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => window.__destinationTiming.content))
      .not.toBeNull();
    const result = await page.evaluate(() => window.__destinationTiming);
    measurements.push({ case: name, ...result });
    if (name === "slow900") expect(result.shell).not.toBeNull();
  }
  await delay(0);
  await writeFile(
    "private/phase262/browser/performance.json",
    JSON.stringify(
      {
        scope:
          "local built Chromium390px; injected900ms canonical read; no hardware/hosted SLA",
        build: JSON.parse(
          await readFile("private/phase25-smoke-build.json", "utf8"),
        ),
        measurements,
      },
      null,
      2,
    ),
  );
  console.log(
    JSON.stringify(
      measurements.map(({ case: kind, shell, content, cls }) => ({
        case: kind,
        tapToShellMs: shell,
        tapToContentMs: content,
        cls,
      })),
    ),
  );
} finally {
  await context.close();
  await browser.close();
}
