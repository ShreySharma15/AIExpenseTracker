import { chromium, expect } from "@playwright/test";
import { readFile, writeFile } from "node:fs/promises";
const f = JSON.parse(
    await readFile("private/phase26/visual-fixture.json", "utf8"),
  ),
  out = "private/phase26/refined",
  b = await chromium.launch(),
  c = await b.newContext({ viewport: { width: 390, height: 844 } }),
  p = await c.newPage(),
  checks = [];
await c.route("**/*", (r) =>
  new URL(r.request().url()).hostname === "127.0.0.1"
    ? r.continue()
    : r.abort(),
);
let resetFault;
try {
  await p.goto("http://127.0.0.1:3101/session");
  const cookies = await c.cookies(),
    auth = JSON.parse(
      Buffer.from(
        cookies.find((x) => x.name === "sb-127-auth-token").value.slice(7),
        "base64url",
      ).toString(),
    ),
    setFault = (fault) =>
      c.request.post(
        "http://127.0.0.1:3101/fixture-read-delay?" +
          new URLSearchParams({ ms: "0", fault }),
        { headers: { Authorization: "Bearer " + auth.access_token } },
      );
  resetFault = () => setFault("");
  await setFault("phase25_balances");
  await p.goto("http://127.0.0.1:3100/?month=" + f.month);
  await expect(
    p.getByRole("alert").filter({ hasText: "Balances" }),
  ).toContainText("Balances are unavailable");
  await expect(p.getByText("Personal spending", { exact: true })).toBeVisible();
  await p.screenshot({
    path: out + "/partial-fetch-mobile-light.png",
    fullPage: true,
  });
  checks.push(
    "Partial balance read failure is unavailable,not fabricated zero,while real spending still renders",
  );
  await setFault("phase26_read");
  const retryUrl =
    "http://127.0.0.1:3100/insights?month=" + f.month + "#calendar";
  await p.goto(retryUrl);
  await expect(
    p.getByRole("heading", { name: "This view is unavailable" }),
  ).toBeVisible();
  await expect(
    p.getByRole("alert").filter({ hasText: "No financial" }),
  ).toContainText("No financial change");
  await p.screenshot({ path: out + "/error-mobile-light.png", fullPage: true });
  await setFault("");
  await Promise.all([
    p.waitForEvent("load"),
    p.getByRole("button", { name: "Try again", exact: true }).click(),
  ]);
  await expect(p).toHaveURL(retryUrl);
  await expect(
    p.getByRole("heading", { name: "Your spending, in perspective" }),
  ).toBeVisible();
  checks.push(
    "Real server read failure reaches sanitized error boundary;Try again recovers after fault clears and retains month/hash",
  );
  for (const [day, label] of [
    [f.month + "-02", "single-category"],
    ["2020-02-01", "zero-category"],
  ]) {
    await p.goto("http://127.0.0.1:3100/insights?period=day&day=" + day);
    if (label === "single-category")
      await expect(p.locator("button.bubble-target")).toHaveCount(1);
    else
      await expect(
        p.getByText("No spending in this period.", { exact: true }).first(),
      ).toBeVisible();
    await p.screenshot({
      path: out + "/" + label + "-mobile-light.png",
      fullPage: true,
    });
  }
  checks.push("Actual single-category and zero-spending chart/date states");
  await writeFile(
    out + "/state-evidence.json",
    JSON.stringify(
      {
        at: new Date().toISOString(),
        checks,
        scope: "Actual isolated read faults;no financial writes",
      },
      null,
      2,
    ),
  );
  console.log(checks.map((s) => "PASS " + s).join("\n"));
} catch (e) {
  await writeFile(
    out + "/state-evidence.json",
    JSON.stringify({ checks, failure: e.message }, null, 2),
  );
  throw e;
} finally {
  if (resetFault) await resetFault();
  await c.close();
  await b.close();
}
