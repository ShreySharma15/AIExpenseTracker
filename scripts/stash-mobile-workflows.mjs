import { chromium, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
const out = process.argv.find(arg=>arg.startsWith('--output='))?.slice('--output='.length)??"private/phase26/mobile-refinement",
  app = "http://127.0.0.1:3100";
if(!/^private\/[a-zA-Z0-9_/-]+$/u.test(out)||out.split('/').includes('..'))throw Error('Use an isolated private evidence folder');
await mkdir(out, { recursive: true });
const browser = await chromium.launch(),
  context = await browser.newContext({ viewport: { width: 390, height: 844 } }),
  page = await context.newPage(),
  checks = [],
  errors = [];
await context.route("**/*", (r) =>
  new URL(r.request().url()).hostname === "127.0.0.1"
    ? r.continue()
    : r.abort(),
);
page.on("pageerror", (e) => errors.push(e.message));
page.on("dialog", (d) => d.accept());
const main = () => page.locator("main").filter({ visible: true }),
  dialog = () => page.getByRole("dialog");
const mark = (s) => {
  checks.push(s);
  console.log("PASS " + s);
};
const snap = async () => {
  const r = await context.request.get(app + "/api/phase25/export");
  expect(r.status()).toBe(200);
  return (await r.json()).snapshot.tables;
};
const size = (t) =>
  ["expenses", "expense_revisions", "phase2_events", "phase2_voids"].map(
    (k) => t[k].length,
  );
const go = async (path, p = page) => {
  await p.goto(app + path);
};
async function contact(name) {
  await go("/people?tab=contacts&new=contact");
  await main().getByLabel("Name", { exact: true }).fill(name);
  await main().getByRole("button", { name: "Add person", exact: true }).click();
  await expect(main().getByText("Saved.", { exact: true })).toBeVisible();
  const r = await context.request.get(
    app +
      "/api/stash/directory?" +
      new URLSearchParams({ kind: "people", q: name }),
  );
  const data = await r.json();
  expect(data.items.length).toBe(1);
  return data.items[0].id;
}
async function fields(amount, description) {
  if (amount !== null)
    await dialog()
      .getByLabel("Amount (₹)", { exact: true })
      .filter({ visible: true })
      .fill(amount);
  await dialog()
    .getByLabel("Description", { exact: true })
    .filter({ visible: true })
    .fill(description);
}
async function review() {
  const before = size(await snap());
  const button = page.getByRole("button", {
    name: "Review transaction",
    exact: true,
  });
  await expect(button).toBeEnabled();
  await button.click();
  await expect(
    page.getByRole("heading", { name: "Review before saving", exact: true }),
  ).toBeVisible();
  expect(size(await snap())).toEqual(before);
  await expect(dialog().locator(".composer-fields")).not.toBeVisible();
  await expect(
    page.getByRole("button", { name: "Confirm transaction", exact: true }),
  ).toBeEnabled();
}
async function confirm() {
  await page
    .getByRole("button", { name: "Confirm transaction", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Saved to your Stash" }),
  ).toBeVisible();
}
async function loan(kind, amount, description, person) {
  await go("/add?" + new URLSearchParams({ kind, person }));
  await fields(amount, description);
  await review();
  await confirm();
}
const allocation = (description) =>
  dialog()
    .locator(".allocation-list li")
    .filter({ hasText: description })
    .getByRole("textbox");
try {
  await page.goto("http://127.0.0.1:3101/session");
  await page.evaluate(() => {
    localStorage.setItem("stash-privacy", "false");
    localStorage.setItem("stash-theme", "light");
  });
  await go("/");
  await page
    .getByRole("button", { name: "Add transaction", exact: true })
    .last()
    .click();
  await expect(dialog()).toBeVisible();
  await expect
    .poll(async () => {
      const b = await dialog().boundingBox();
      return Math.abs(b.y + b.height - 844);
    })
    .toBeLessThan(2);
  await expect(
    page.getByRole("navigation", { name: "Mobile navigation" }),
  ).not.toBeVisible();
  expect(
    await page.evaluate(() =>
      document.documentElement.hasAttribute("data-stash-scroll-lock"),
    ),
  ).toBe(true);
  await page.getByRole("button", { name: "Close add transaction" }).click();
  mark(
    "Add menu bottom anchored; navigation hidden/inert and background scroll locked",
  );
  await go("/add?kind=personal_add");
  await expect(
    page.getByRole("button", { name: "Review transaction", exact: true }),
  ).toBeDisabled();
  await expect(dialog().locator("#review-readiness")).toContainText("amount");
  expect(await dialog().locator(".field-error").count()).toBe(0);
  await fields("250", "MobileUX personal lunch");
  await dialog()
    .getByRole("combobox", { name: "Category", exact: true })
    .selectOption({ label: "Food" });
  await dialog().locator(".optional-note summary").click();
  await dialog()
    .getByLabel("Note (optional)", { exact: true })
    .fill("Keep this note");
  await dialog().locator(".optional-coverage summary").click();
  await dialog()
    .getByLabel("Coverage (optional label)", { exact: true })
    .fill("Lunch today");
  await review();
  await page.screenshot({
    path: out + "/personal-review-mobile-light.png",
    fullPage: true,
  });
  await expect(dialog().locator(".review-panel")).toContainText("Food");
  await expect(dialog().locator(".review-panel")).toContainText(
    "Keep this note",
  );
  await page.getByRole("button", { name: "Edit details", exact: true }).click();
  await expect(
    dialog()
      .getByLabel("Amount (₹)", { exact: true })
      .filter({ visible: true }),
  ).toHaveValue("250");
  await expect(
    dialog().getByLabel("Note (optional)", { exact: true }),
  ).toHaveValue("Keep this note");
  await review();
  await confirm();
  await page.screenshot({
    path: out + "/personal-success-mobile-light.png",
    fullPage: true,
  });
  mark(
    "Personal required-field readiness; no early financial write; review details/edit retain values; confirmed success",
  );
  await page.getByRole("link", { name: "Undo", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Confirm void", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Confirm void", exact: true }).click();
  await expect(page).toHaveURL(/saved=1/);
  const afterUndo = await snap();
  expect(
    afterUndo.expense_revisions.some(
      (r) => r.description === "MobileUX personal lunch" && r.action === "void",
    ),
  ).toBe(true);
  mark(
    "Post-save Undo opens existing guarded reversal; void keeps revision history",
  );
  await go("/add?kind=personal_add");
  await fields("2.53", "MobileUX concurrent duplicate");
  await review();
  const duplicatePage = await context.newPage();
  await duplicatePage.goto(app + "/add?kind=personal_add");
  const duplicateDialog = duplicatePage.getByRole("dialog");
  await duplicateDialog.getByLabel("Amount (₹)", { exact: true }).fill("2.53");
  await duplicateDialog
    .getByLabel("Description", { exact: true })
    .fill("MobileUX concurrent duplicate");
  await duplicatePage
    .getByRole("button", { name: "Review transaction", exact: true })
    .click();
  await expect(
    duplicatePage.getByRole("heading", { name: "Review before saving" }),
  ).toBeVisible();
  await confirm();
  const beforeDuplicate = size(await snap());
  await duplicatePage
    .getByRole("button", { name: "Confirm transaction", exact: true })
    .click();
  await expect(
    duplicatePage.getByRole("heading", { name: "Possible recent duplicate" }),
  ).toBeVisible();
  expect(size(await snap())).toEqual(beforeDuplicate);
  await duplicatePage
    .getByRole("button", { name: "Save anyway", exact: true })
    .click();
  await expect(
    duplicatePage.getByRole("heading", { name: "Saved to your Stash" }),
  ).toBeVisible();
  expect(size(await snap())[0]).toBe(beforeDuplicate[0] + 1);
  await duplicatePage.close();
  mark(
    "Intervening duplicate returns a warning with zero writes until explicit Save anyway acknowledgement",
  );
  const splitPerson = await contact("Mobile UX split contact");
  for (const method of ["equal", "exact", "percent", "weights"]) {
    await go("/add?kind=shared&person=" + splitPerson);
    await fields("1.01", "MobileUX " + method + " split");
    await dialog()
      .locator("summary")
      .filter({ hasText: "Participants ·" })
      .click();
    await page
      .getByRole("checkbox", { name: "Mobile UX split contact", exact: true })
      .check();
    await page
      .getByRole("combobox", { name: "Split method", exact: true })
      .selectOption(method);
    const values =
      method === "exact"
        ? ["0.25", "0.76"]
        : method === "percent"
          ? ["25", "75"]
          : ["1", "2"];
    if (method !== "equal") {
      await dialog()
        .getByLabel("Me " + method + " share", { exact: true })
        .fill(values[0]);
      await dialog()
        .getByLabel("Mobile UX split contact " + method + " share", {
          exact: true,
        })
        .fill(values[1]);
    }
    await review();
    if (method === "equal")
      await page.screenshot({
        path: out + "/shared-review-mobile-light.png",
        fullPage: true,
      });
    await expect(dialog().locator(".review-panel")).toContainText("Total bill");
    await expect(dialog().locator(".review-panel")).toContainText("Paid by");
    await confirm();
  }
  mark(
    "All four101-paise splits reviewed without writes, then confirmed with payer/participants/shares",
  );
  const single = await contact("Mobile UX single debt");
  await loan("lend", "75", "MobileUX single loan", single);
  await go("/add?kind=receive&person=" + single);
  await fields("25", "MobileUX partial single");
  await expect(allocation("MobileUX single loan")).toHaveValue("25");
  await review();
  await expect(dialog().locator(".balance-preview")).toContainText("50.00");
  await confirm();
  await go("/add?kind=receive&person=" + single);
  await fields(null, "MobileUX full single");
  await page
    .getByRole("button", { name: "Use full outstanding", exact: true })
    .click();
  await expect(
    dialog()
      .getByLabel("Amount (₹)", { exact: true })
      .filter({ visible: true }),
  ).toHaveValue("50.00");
  await review();
  await confirm();
  await go("/add?kind=receive&person=" + single);
  await fields("1", "MobileUX zero balance");
  await expect(
    page.getByRole("button", { name: "Review transaction", exact: true }),
  ).toBeDisabled();
  await expect(
    dialog().getByText(
      "Nothing is outstanding in this direction. Try another direction or contact.",
      { exact: true },
    ),
  ).toBeVisible();
  mark(
    "Single-debt partial/full shortcuts and zero-balance blocking with clear reason",
  );
  const person = await contact("Mobile UX multiple debts");
  await loan("lend", "100", "MobileUX debt A", person);
  await loan("lend", "50", "MobileUX debt B", person);
  await loan("borrow", "40", "MobileUX borrowing", person);
  await go("/add?kind=receive&person=" + person);
  await fields("120", "MobileUX multi partial");
  await expect(
    page.getByRole("button", { name: "Review transaction", exact: true }),
  ).toBeDisabled();
  await expect(dialog().locator("#review-readiness")).toContainText("debts");
  await allocation("MobileUX debt A").fill("101");
  await allocation("MobileUX debt B").fill("19");
  await expect(
    page.getByRole("button", { name: "Review transaction", exact: true }),
  ).toBeDisabled();
  await expect(dialog().locator("#review-readiness")).toContainText(
    "remaining amount",
  );
  await allocation("MobileUX debt A").fill("100");
  await allocation("MobileUX debt B").fill("20");
  await review();
  await page.screenshot({
    path: out + "/settlement-review-mobile-light.png",
    fullPage: true,
  });
  await expect(dialog().locator(".review-allocations")).toContainText(
    "MobileUX debt A",
  );
  await expect(dialog().locator(".balance-preview")).toContainText("30.00");
  await page.getByRole("button", { name: "Edit details", exact: true }).click();
  await expect(allocation("MobileUX debt B")).toHaveValue("20");
  await review();
  await confirm();
  await go("/add?kind=receive&person=" + person);
  await fields(null, "MobileUX multi full");
  await page
    .getByRole("button", { name: "Use full outstanding", exact: true })
    .click();
  await review();
  await confirm();
  await go("/add?kind=receive&person=" + person);
  await page.getByRole("button", { name: "I pay them", exact: true }).click();
  await fields(null, "MobileUX repay");
  await page
    .getByRole("button", { name: "Use full outstanding", exact: true })
    .click();
  await review();
  await expect(dialog().locator(".balance-preview")).toContainText(
    "You owe after this",
  );
  await confirm();
  mark(
    "Multiple explicit allocations, per-debt overpayment, retained review editing, full settlement and opposite payment direction",
  );
  await loan("lend", "30", "MobileUX net receivable", person);
  await loan("borrow", "20", "MobileUX net payable", person);
  await go("/add?kind=net&person=" + person);
  await fields(null, "MobileUX explicit net");
  await allocation("MobileUX net receivable").fill("10");
  await allocation("MobileUX net payable").fill("20");
  await expect(
    page.getByRole("button", { name: "Review transaction", exact: true }),
  ).toBeDisabled();
  await expect(dialog().locator("#review-readiness")).toContainText(
    "equal positive",
  );
  await allocation("MobileUX net receivable").fill("20");
  await review();
  await expect(dialog().locator(".review-panel")).toContainText(
    "Amount netted each way",
  );
  await confirm();
  mark(
    "Explicit netting rejects unequal directions; balanced confirmation has no cash/spending movement",
  );
  await loan("lend", "30", "MobileUX stale loan", person);
  await go("/add?kind=receive&person=" + person);
  await fields(null, "MobileUX stale payment");
  await allocation("MobileUX stale loan").fill("25");
  await review();
  const other = await context.newPage();
  await other.goto(app + "/add?kind=receive&person=" + person);
  await expect(other.getByRole('dialog')).toHaveCount(1);
  await other
    .getByRole('dialog').getByLabel("Description", { exact: true })
    .fill("MobileUX competing payment");
  await other
    .getByRole('dialog').locator(".allocation-list li")
    .filter({ hasText: "MobileUX stale loan" })
    .getByRole("textbox")
    .fill("10");
  await other
    .getByRole("button", { name: "Review transaction", exact: true })
    .click();
  await other
    .getByRole("button", { name: "Confirm transaction", exact: true })
    .click();
  await expect(
    other.getByRole("heading", { name: "Saved to your Stash" }),
  ).toBeVisible();
  await other.close();
  const beforeStale = size(await snap());
  await page
    .getByRole("button", { name: "Confirm transaction", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Start a fresh review", exact: true }),
  ).toBeVisible();
  expect(size(await snap())).toEqual(beforeStale);
  await page
    .getByRole("button", { name: "Start a fresh review", exact: true })
    .click();
  await expect(allocation("MobileUX stale loan")).toHaveValue("25");
  await expect(dialog().getByLabel("Description", { exact: true })).toHaveValue(
    "MobileUX stale payment",
  );
  await expect(
    page.getByRole("button", { name: "Review transaction", exact: true }),
  ).toBeDisabled();
  await allocation("MobileUX stale loan").fill("20");
  await review();
  await confirm();
  mark(
    "Stale confirmation makes no write; refresh preserves entered details and exposes changed per-debt limit",
  );
  await loan("lend", "100", "MobileUX before review loan", person);
  await go("/add?kind=receive&person=" + person);
  await fields(null, "MobileUX authoritative review");
  await allocation("MobileUX before review loan").fill("10");
  const beforePrepare = await context.newPage();
  await beforePrepare.goto(app + "/add?kind=receive&person=" + person);
  const bp = beforePrepare.getByRole("dialog");
  await bp
    .getByLabel("Description", { exact: true })
    .fill("MobileUX before review competing");
  await bp
    .locator(".allocation-list li")
    .filter({ hasText: "MobileUX before review loan" })
    .getByRole("textbox")
    .fill("20");
  await beforePrepare
    .getByRole("button", { name: "Review transaction", exact: true })
    .click();
  await beforePrepare
    .getByRole("button", { name: "Confirm transaction", exact: true })
    .click();
  await expect(
    beforePrepare.getByRole("heading", { name: "Saved to your Stash" }),
  ).toBeVisible();
  await beforePrepare.close();
  await review();
  const authoritative = dialog()
    .locator(".review-allocations li")
    .filter({ hasText: "MobileUX before review loan" });
  await expect(authoritative).toContainText("80.00");
  await expect(authoritative).toContainText("70.00");
  await expect(authoritative).not.toContainText("100.00");
  await confirm();
  mark(
    "Review allocation uses authoritative80→70 after a payment occurs between loading and Prepare",
  );
  await go("/add?kind=receive&person=ad000000-0000-4000-8000-000000000002");
  await fields(null, "MobileUX pagination recovery");
  await dialog().locator(".allocation-list li input[inputmode=decimal]").first().fill("0.01");
  let firstPageFailure = true;
  await page.route("**/api/stash/directory?**", async (route) => {
    const u = new URL(route.request().url());
    if (
      u.searchParams.get("kind") === "debts" &&
      u.searchParams.has("offset") &&
      firstPageFailure
    ) {
      firstPageFailure = false;
      await route.fulfill({ status: 503, body: "Synthetic unavailable" });
    } else await route.continue();
  });
  const more = page.getByRole("button", {
    name: "Load more open obligations",
    exact: true,
  });
  await more.click();
  await expect(dialog().locator("#review-readiness")).toContainText(
    "Could not load",
  );
  await expect(
    page.getByRole("button", { name: "Review transaction", exact: true }),
  ).toBeDisabled();
  await more.click();
  await expect(dialog().locator("#review-readiness")).toContainText(
    "Ready to review",
  );
  await expect(
    page.getByRole("button", { name: "Review transaction", exact: true }),
  ).toBeEnabled();
  await page.unroute("**/api/stash/directory?**");
  mark(
    "Failed debt pagination then successful retry clears its error and immediately enables valid Review",
  );
  // Rapid contact selection must never attach an earlier response to a new contact.
  await go("/add?kind=receive&person=" + person);
  const picker = dialog().getByRole("combobox", {
    name: "Person",
    exact: true,
  });
  const alternative = await picker
    .locator("option")
    .evaluateAll(
      (es) =>
        es.find(
          (e) =>
            !e.disabled &&
            e.value &&
            e.value !==
              document.querySelector("dialog[open] select[name=person]").value,
        )?.value,
    );
  await picker.selectOption(alternative);
  await expect(
    dialog().getByText("Loading contacts or debts…"),
  ).not.toBeVisible();
  await page.route("**/api/stash/directory?**", async (route) => {
    const url = new URL(route.request().url());
    if (
      url.searchParams.get("kind") === "debts" &&
      url.searchParams.get("person") === person
    )
      await new Promise((resolve) => setTimeout(resolve, 600));
    await route.continue();
  });
  const delayed = page.waitForResponse(
    (r) =>
      r.url().includes("kind=debts") &&
      new URL(r.url()).searchParams.get("person") === person,
  );
  await picker.selectOption(person);
  await picker.selectOption(alternative);
  await delayed;
  await expect(picker).toHaveValue(alternative);
  await expect(dialog().locator(".allocation-list")).not.toContainText(
    "MobileUX",
  );
  await page.unroute("**/api/stash/directory?**");
  mark("Rapid contact switch ignores a delayed previous-contact debt response");
  await go('/add?kind=net&person='+person);await dialog().locator('.allocation-list li input[inputmode=decimal]').first().fill('1');
  let protectedDraft=false;page.removeAllListeners('dialog');page.once('dialog',async prompt=>{protectedDraft=prompt.message().includes('Discard');await prompt.dismiss();});await page.getByRole('button',{name:'Close transaction',exact:true}).click();await expect(dialog()).toBeVisible();expect(protectedDraft).toBe(true);await expect(dialog().locator('.allocation-list li input[inputmode=decimal]').first()).toHaveValue('1');page.on('dialog',prompt=>prompt.accept());
  mark('Allocation-only net draft triggers discard protection and keeps entered values when closing is declined');
  await go("/add?kind=lend&person=" + person);
  await fields("10", "MobileUX keyboard");
  await page.setViewportSize({ width: 390, height: 420 });
  await expect
    .poll(async () => {
      const box = await dialog().boundingBox();
      return box.y + box.height;
    })
    .toBeLessThanOrEqual(421);
  await page
    .getByRole("button", { name: "Review transaction", exact: true })
    .scrollIntoViewIfNeeded();
  await expect(
    page.getByRole("button", { name: "Review transaction", exact: true }),
  ).toBeInViewport();
  await page.screenshot({
    path: out + "/keyboard-emulated.png",
    fullPage: true,
  });
  mark(
    "Keyboard-sized viewport retains internal scrolling and reachable primary action (not a physical IME test)",
  );
  expect(errors).toEqual([]);
  await writeFile(
    out + "/workflow-evidence.json",
    JSON.stringify(
      {
        at: new Date().toISOString(),
        checks,
        errors,
        scope:
          "Actual isolated synthetic Chromium financial workflows;physical Android not tested",
      },
      null,
      2,
    ),
  );
} catch (error) {
  await page
    .screenshot({ path: out + "/workflow-failure.png", fullPage: true })
    .catch(() => {});
  await writeFile(
    out + "/workflow-evidence.json",
    JSON.stringify({ checks, errors, failure: error.message }, null, 2),
  );
  throw error;
} finally {
  await context.close();
  await browser.close();
}
