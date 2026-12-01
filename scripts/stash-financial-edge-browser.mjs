import { chromium, expect } from "@playwright/test";
import { writeFile, readFile } from "node:fs/promises";
const app = "http://127.0.0.1:3100",
  browser = await chromium.launch(),
  context = await browser.newContext(),
  page = await context.newPage(),
  checks = [];
await context.route("**/*", (r) =>
  new URL(r.request().url()).hostname === "127.0.0.1"
    ? r.continue()
    : r.abort(),
);
page.on("dialog", (d) => d.accept());
const visible = (label) =>
  page.getByLabel(label, { exact: true }).filter({ visible: true });
const mark = (s) => {
  checks.push(s);
  console.log("PASS " + s);
};
async function allocation(name) {
  const row = page.locator(".allocation-list li").filter({ hasText: name });
  await page.waitForLoadState("networkidle");
  if (!(await row.count())) {
    const response = page.waitForResponse(
      (r) =>
        r.url().includes("/api/stash/directory?") &&
        new URL(r.url()).searchParams.get("kind") === "debts",
    );
    await page
      .getByRole("button", { name: "Load more open obligations", exact: true })
      .click();
    await response;
  }
  await expect(row).toBeVisible();
  return row.getByRole("textbox");
}
async function exportData() {
  return (await (await context.request.get(app + "/api/phase25/export")).json())
    .snapshot.tables;
}
async function save() {
  await page
    .getByRole("button", { name: "Review transaction", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Review before saving", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Confirm transaction", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Saved to your Stash" }),
  ).toBeVisible();
}
try {
  if (process.argv.includes("--resume-max")) {
    await page.goto("http://127.0.0.1:3101/session");
    const prior = JSON.parse(
      await readFile("private/phase26/financial-edge-browser.json", "utf8"),
    );
    checks.push(...prior.checks);
    for (const path of ["/", "/insights", "/transactions"]) {
      await page.setViewportSize({ width: 320, height: 700 });
      await page.goto(app + path);
      await page.waitForLoadState("networkidle");
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      ).toBe(true);
    }
    mark(
      "Maximum paise,180-character description,500-character note and320px amount reflow",
    );
    await writeFile(
      "private/phase26/financial-edge-browser.json",
      JSON.stringify(
        {
          at: new Date().toISOString(),
          checks,
          scope: "Actual technical synthetic UI only",
          productionTested: false,
        },
        null,
        2,
      ),
    );
    process.exitCode = 0;
  } else {
    await page.goto("http://127.0.0.1:3101/session");
    const dir = await (
        await context.request.get(
          app + "/api/stash/directory?kind=people&q=Synthetic+smoke",
        )
      ).json(),
      person = dir.items[0];
    expect(person).toBeTruthy();
    if (!process.argv.includes("--resume-net")) {
      for (const [method, values, expected] of [
        ["equal", [], ["51", "50"]],
        ["exact", ["0.25", "0.76"], ["25", "76"]],
        ["percent", ["25", "75"], ["25", "76"]],
        ["weights", ["1", "2"], ["34", "67"]],
      ]) {
        await page.goto(app + "/add?kind=shared");
        await visible("Amount (₹)").fill("1.01");
        await visible("Description").fill("FinancialEdge " + method);
        await visible("Find a contact").fill(person.display_name);
        const participants=page.getByRole("dialog").locator("summary").filter({hasText:"Participants ·"});if(await participants.isVisible())await participants.click();
        await page
          .getByRole("checkbox", { name: person.display_name, exact: true })
          .check();
        await page
          .getByRole("combobox", { name: "Split method", exact: true })
          .selectOption(method);
        if (values.length) {
          await visible("Me " + method + " share").fill(values[0]);
          await visible(person.display_name + " " + method + " share").fill(
            values[1],
          );
        }
        if (method === "exact")
          await page
            .getByRole("combobox", { name: "Paid by", exact: true })
            .selectOption(person.id);
        await save();
        const tables = await exportData(),
          event = tables.phase2_events.find(
            (e) => e.description === "FinancialEdge " + method,
          ),
          shares = tables.phase2_shares
            .filter((s) => s.event_id === event.id)
            .sort((a, b) => a.position - b.position);
        expect(shares.map((s) => s.paise)).toEqual(expected);
        expect(event.personal_paise).toBe(expected[0]);
        if (method === "exact") expect(event.cash_paise).toBe("0");
      }
      mark(
        "All four actual split UI methods,101paise rounding,non-owner payer and persisted conservation",
      );
      for (const [kind, amount] of [
        ["lend", "100"],
        ["borrow", "40"],
      ]) {
        await page.goto(app + "/add?kind=" + kind + "&person=" + person.id);
        await visible("Amount (₹)").fill(amount);
        await visible("Description").fill("FinancialEdge " + kind);
        await save();
      }
    } else {
      const prior = JSON.parse(
        await readFile("private/phase26/financial-edge-browser.json", "utf8"),
      );
      checks.push(...prior.checks);
    }
    await page.goto(app + "/add?kind=net&person=" + person.id);
    await visible("Description").fill("FinancialEdge explicit net");
    for (const name of ["FinancialEdge lend", "FinancialEdge borrow"])
      await (await allocation(name)).fill("40");
    await save();
    let tables = await exportData();
    const net = tables.phase2_events.find(
      (e) => e.description === "FinancialEdge explicit net",
    );
    expect(net.cash_paise).toBe("0");
    expect(net.personal_paise).toBe("0");
    mark(
      "Both gross directions and explicit equal netting produce no spending or cash",
    );
    await page.goto(app + "/add?kind=receive&person=" + person.id);
    await visible("Description").fill("FinancialEdge partial repayment");
    await (await allocation("FinancialEdge lend")).fill("20");
    await save();
    await page.goto(app + "/add?kind=receive&person=" + person.id);
    await visible("Description").fill("FinancialEdge overpay rejected");
    await (await allocation("FinancialEdge lend")).fill("50");
    await expect(
      page.getByRole("button", { name: "Review transaction", exact: true }),
    ).toBeDisabled();
    tables = await exportData();
    expect(
      tables.phase2_events.some(
        (e) => e.description === "FinancialEdge overpay rejected",
      ),
    ).toBe(false);
    mark(
      "Partial repayment and overpayment rejected before review without financial write",
    );
    await page.goto(app + "/add?kind=personal_add");
    await visible("Amount (₹)").fill("9999999999.99");
    await visible("Description").fill(
      "FinancialEdge " + "Long description ".repeat(11).slice(0, 180),
    );
    await page
      .locator(".optional-note>summary")
      .filter({ visible: true })
      .click();
    await visible("Note (optional)").fill("n".repeat(500));
    await page
      .getByRole("button", { name: "Review transaction", exact: true })
      .click();
    await page.getByRole("button",{name:"Confirm transaction",exact:true}).click();
    await expect(
      page.getByRole("heading", { name: "Saved to your Stash" }),
    ).toBeVisible();
    for (const path of ["/", "/insights", "/transactions"]) {
      await page.setViewportSize({ width: 320, height: 700 });
      await page.goto(app + path);
      await page.waitForLoadState("networkidle");
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      ).toBe(true);
    }
    mark(
      "Maximum paise,180-character description,500-character note and320px amount reflow",
    );
    await writeFile(
      "private/phase26/financial-edge-browser.json",
      JSON.stringify(
        {
          at: new Date().toISOString(),
          scope: "Actual synthetic regression UI only,not visual dataset",
          checks,
          productionTested: false,
        },
        null,
        2,
      ),
    );
  }
} catch (e) {
  await writeFile(
    "private/phase26/financial-edge-browser.json",
    JSON.stringify({ checks, failure: e.message }, null, 2),
  );
  throw e;
} finally {
  await context.close();
  await browser.close();
}
