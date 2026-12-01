import { chromium } from "@playwright/test";
import { readFile, writeFile } from "node:fs/promises";
const f = JSON.parse(
    await readFile("private/phase26/visual-fixture.json", "utf8"),
  ),
  b = await chromium.launch(),
  c = await b.newContext({ viewport: { width: 390, height: 844 } }),
  p = await c.newPage();
await c.route("**/*", (r) =>
  new URL(r.request().url()).hostname === "127.0.0.1"
    ? r.continue()
    : r.abort(),
);
try {
  await p.goto("http://127.0.0.1:3101/session");
  await p.addInitScript(() => {
    window.__stashPerf = { lcp: 0, cls: 0, longTasks: 0 };
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) window.__stashPerf.lcp = e.startTime;
    }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((list) => {
      for (const e of list.getEntries())
        if (!e.hadRecentInput) window.__stashPerf.cls += e.value;
    }).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver(
      (list) => (window.__stashPerf.longTasks += list.getEntries().length),
    ).observe({ type: "longtask", buffered: true });
  });
  const session = await c.newCDPSession(p);
  await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await session.send("Network.enable");
  await session.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 150,
    downloadThroughput: 200000,
    uploadThroughput: 93750,
  });
  const results = [];
  for (const path of ["/?month=" + f.month, "/insights?month=" + f.month]) {
    await p.goto("http://127.0.0.1:3100" + path, { waitUntil: "networkidle" });
    results.push({
      path,
      ...(await p.evaluate(() => ({
        ...window.__stashPerf,
        navMs: performance.getEntriesByType("navigation")[0].duration,
        transferBytes: performance
          .getEntriesByType("resource")
          .reduce((n, r) => n + (r.transferSize || 0), 0),
      }))),
    });
  }
  await writeFile(
    "private/phase26/refined/mobile-performance.json",
    JSON.stringify(
      {
        at: new Date().toISOString(),
        scope:
          "Local Chromium390px,4x CPU slowdown,150ms network latency,1.6Mbps;not Lighthouse or a physical phone",
        results,
      },
      null,
      2,
    ),
  );
  console.log(JSON.stringify(results));
} finally {
  await c.close();
  await b.close();
}
