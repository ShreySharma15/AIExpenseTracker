import test from "node:test";
import assert from "node:assert/strict";
import { isolatedDatabase } from "./helpers/isolated-db.ts";
const owner = "26000000-0000-4000-8000-000000000031",
  other = "26000000-0000-4000-8000-000000000032";
test("Stash category catalog preserves defaults/Flat and protects Other, icon constraints and owner-only history", async () => {
  const db = await isolatedDatabase([owner, other]);
  const value = async (sql: string, args: unknown[] = []) =>
    (await db.query<{ v: unknown }>(sql, args)).rows[0].v;
  try {
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
      owner,
    ]);
    await value("select public.phase25_context($1) as v", [owner]);
    const rows = (
      await db.query<{ id: string; name: string; builtin_key: string }>(
        "select id,name,builtin_key from public.expense_categories where owner_id=$1",
        [owner],
      )
    ).rows;
    assert.equal(rows.length, 13);
    const housing = rows.find((r) => r.builtin_key === "Rent & Housing")!,
      fallback = rows.find((r) => r.builtin_key === "Other")!;
    await value("select public.phase25_category($1,'rename',$2,'Flat') as v", [
      owner,
      housing.id,
    ]);
    await assert.rejects(() =>
      value("select public.phase25_category($1,'archive',$2) as v", [
        owner,
        fallback.id,
      ]),
    );
    await value(
      "select public.phase26_style($1,'style-test','category',$2,'house','violet') as v",
      [owner, housing.id],
    );
    const catalog = (await value("select public.phase26_catalog($1) as v", [
      owner,
    ])) as {
      categories: {
        id: string;
        name: string;
        style_icon: string;
        aliases: string[];
      }[];
      appearance_history: unknown[];
    };
    assert.equal(catalog.categories.length, 13);
    const flat = catalog.categories.find((c) => c.id === housing.id)!;
    assert.equal(flat.name, "Flat");
    assert.equal(flat.style_icon, "house");
    assert.equal(flat.aliases.includes("rent & housing"), true);
    assert.equal(catalog.appearance_history.length, 1);
    assert.equal(
      (
        await db.query<{ n: number }>(
          "select count(*)::int n from public.ai_requests",
        )
      ).rows[0].n,
      0,
    );
    await db.exec("set role authenticated");
    await assert.rejects(() =>
      value("select public.phase26_catalog($1) as v", [other]),
    );
    await db.exec("set role anon");
    await assert.rejects(() =>
      value("select public.phase26_catalog($1) as v", [owner]),
    );
  } finally {
    await db.close();
  }
});
