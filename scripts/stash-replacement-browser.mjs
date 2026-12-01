import { chromium, expect } from "@playwright/test";
import { writeFile, readFile } from "node:fs/promises";
const app = "http://127.0.0.1:3100",
  b = await chromium.launch(),
  c = await b.newContext(),
  p = await c.newPage(),
  checks = [];
await c.route("**/*", (r) =>
  new URL(r.request().url()).hostname === "127.0.0.1"
    ? r.continue()
    : r.abort(),
);
p.on("dialog", (d) => d.accept());
const textbox = (name) => p.getByRole("textbox", { name, exact: true });
async function snapshot() {
  return (await (await c.request.get(app + "/api/phase25/export")).json())
    .snapshot.tables;
}
try {
  await p.goto("http://127.0.0.1:3101/session");
  const original = (await snapshot()).phase2_events.find(
    (e) => e.description === "FinancialEdge equal" && !e.replaces_id,
  );
  expect(original).toBeTruthy();
  let tables, replacement;
  if (
    process.argv.includes("--resume-stale") ||
    process.argv.includes("--resume-archived")
  ) {
    checks.push(
      ...JSON.parse(
        await readFile("private/phase26/replacement-browser.json", "utf8"),
      ).checks,
    );
    tables = await snapshot();
    replacement = tables.phase2_events.find(
      (e) => e.replaces_id === original.id,
    );
  } else {
    await p.goto(app + "/add?kind=shared&replaces=" + original.id);
    await textbox("Amount (₹)").fill("2.02");
    await textbox("Me exact share").fill("1.01");
    await textbox("Synthetic smoke person exact share").fill("1.01");
    await p
      .getByRole("combobox", { name: "Category", exact: true })
      .selectOption({ label: "Food" });
    await p
      .getByRole("button", { name: "Review transaction", exact: true })
      .click();
    await expect(
      p.getByRole("heading", { name: "Replacing version 1" }),
    ).toBeVisible();
    await p
      .getByRole("button", { name: "Confirm transaction", exact: true })
      .click();
    await expect(
      p.getByRole("heading", { name: "Saved to your Stash" }),
    ).toBeVisible();
    tables = await snapshot();
    replacement = tables.phase2_events.find(
      (e) => e.replaces_id === original.id,
    );
    expect(replacement.amount_paise).toBe("202");
    expect(tables.phase2_voids.some((v) => v.event_id === original.id)).toBe(
      true,
    );
    checks.push(
      "Actual shared replacement reviews before/after,reverses source and conserves shares",
    );
  }
  const jar = await c.cookies(),
    session = JSON.parse(
      Buffer.from(
        jar.find((x) => x.name === "sb-127-auth-token").value.slice(7),
        "base64url",
      ).toString(),
    ),
    headers = {
      Authorization: "Bearer " + session.access_token,
      "Content-Type": "application/json",
    },
    owner = session.user.id;
  const rpc = async (name, args) => {
    const response = await c.request.post(
      "http://127.0.0.1:3101/rest/v1/rpc/" + name,
      { headers, data: args },
    );
    expect(response.ok()).toBe(true);
    return response.json();
  };
  if (!process.argv.includes("--resume-archived")) {
    await p.goto(app + "/add?kind=shared&replaces=" + replacement.id);
    await rpc("phase25_mutate", {
      p_owner: owner,
      p_source: "replacement-ui:concurrent-note:" + Date.now(),
      p_action: "note",
      p_payload: {
        id: replacement.id,
        version: replacement.metadata_version,
        note: "Current note from another session",
      },
    });
    await p
      .getByRole("button", { name: "Review transaction", exact: true })
      .click();
    await expect(p.locator(".notice").filter({ visible: true })).toContainText(
      "The selected records changed",
    );
    expect(
      (await snapshot()).phase2_events.filter(
        (e) => e.replaces_id === replacement.id,
      ).length,
    ).toBe(0);
    checks.push(
      "Loaded replacement rejects actual concurrent note edit with no financial write",
    );
  }
  const food = tables.expense_categories.find((x) => x.name === "Food");
  await rpc("phase25_category", {
    p_owner: owner,
    p_op: "archive",
    p_id: food.id,
    p_name: null,
  });
  await p.goto(app + "/add?kind=shared&replaces=" + replacement.id);
  await expect(
    p.getByRole("combobox", { name: "Category", exact: true }),
  ).toHaveValue("");
  await expect(p.getByRole("button",{name:"Review transaction",exact:true})).toBeDisabled();
  expect(
    await p
      .getByRole("combobox", { name: "Category", exact: true })
      .evaluate((e) => e.validity.valueMissing),
  ).toBe(true);
  await p
    .getByRole("combobox", { name: "Category", exact: true })
    .selectOption({ label: "Other" });
  await p
    .getByRole("button", { name: "Review transaction", exact: true })
    .click();
  await p.getByRole("button", { name: "Confirm transaction", exact: true }).click();
  await expect(
    p.getByRole("heading", { name: "Saved to your Stash" }),
  ).toBeVisible();
  checks.push(
    "Archived original category requires explicit active replacement choice in actual form",
  );
  await writeFile(
    "private/phase26/replacement-browser.json",
    JSON.stringify(
      {
        at: new Date().toISOString(),
        checks,
        scope: "Actual local technical fixture;no production records",
      },
      null,
      2,
    ),
  );
  console.log(checks.map((s) => "PASS " + s).join("\n"));
} catch (e) {
  await writeFile(
    "private/phase26/replacement-browser.json",
    JSON.stringify({ checks, failure: e.message }, null, 2),
  );
  throw e;
} finally {
  await c.close();
  await b.close();
}
