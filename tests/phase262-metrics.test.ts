import test from "node:test";
import assert from "node:assert/strict";
import { isolatedDatabase } from "./helpers/isolated-db.ts";
test("notification metrics reconcile personal and own shares, exclude debt cash, and fence renamed category facts", async () => {
  const owner = "26240000-0000-4000-8000-000000000001",
    person = "26240000-0000-4000-8000-000000000002",
    db = await isolatedDatabase([owner]);
  const value = async (sql: string, args: unknown[] = []) =>
    (await db.query<{ v: Record<string, unknown> }>(sql, args)).rows[0].v;
  try {
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
      owner,
    ]);
    await value("select public.phase25_context($1) v", [owner]);
    await db.query(
      "insert into public.people(id,owner_id,display_name) values($1,$2,'Fictional metrics person')",
      [person, owner],
    );
    const mutate = (key: string, action: string, payload: object) =>
      value("select public.phase25_mutate($1,$2,$3,$4::jsonb) v", [
        owner,
        key,
        action,
        JSON.stringify(payload),
      ]);
    await db.query(
      "select set_config('request.jwt.claim.role','service_role',false)",
    );
    const context = () =>
      value("select public.notification_worker($1,'context') v", [owner]);
    const today = (await context()).today;
    await mutate("metrics:a", "personal_add", {
      items: [
        {
          occurred_on: today,
          paise: "40",
          description: "Fictional cafe A",
          category: "Food",
        },
      ],
    });
    const original = (await context()).digest;
    const category = (
      await db.query<{ id: string }>(
        "select id from public.expense_categories where owner_id=$1 and builtin_key='Food'",
        [owner],
      )
    ).rows[0].id;
    await value(
      "select public.phase25_category($1,'rename',$2,'Fictional cafe') v",
      [owner, category],
    );
    assert.notEqual((await context()).digest, original);
    await mutate("metrics:b", "personal_add", {
      items: [
        {
          occurred_on: today,
          paise: "40",
          description: "Fictional cafe B",
          category: "Fictional cafe",
        },
        {
          occurred_on: today,
          paise: "60",
          description: "Fictional other",
          category: "Other",
        },
      ],
    });
    await mutate("metrics:shared", "shared", {
      date: today,
      amount: "101",
      description: "Fictional shared ride",
      category: "Transport",
      payer: null,
      method: "equal",
      shares: [{ person_id: null }, { person_id: person }],
    });
    await mutate("metrics:loan", "lend", {
      date: today,
      amount: "100000",
      description: "Fictional excluded loan",
      person,
    });
    const facts = await context(),
      days = facts.days as { day: string; paise: string; entries: number }[],
      categories = facts.categories as { name: string; paise: string }[];
    assert.equal(days.find((d) => d.day === today)?.paise, "191");
    assert.equal(days.find((d) => d.day === today)?.entries, 4);
    assert.deepEqual(categories[0], { name: "Fictional cafe", paise: "80" });
    const report = await value(
      "select public.phase26_read($1,$2::date,($2::date+1),'{}',1) v",
      [owner, today],
    );
    assert.equal(report.personal_paise, "191");
    assert.notEqual(report.paid_paise, "191");
  } finally {
    await db.close();
  }
});
