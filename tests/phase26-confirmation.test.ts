import test from "node:test";
import assert from "node:assert/strict";
import { isolatedDatabase } from "./helpers/isolated-db.ts";
test("every personal review waits for confirmation; intervening writes and lost duplicate warnings require explicit current acknowledgement", async () => {
  const owner = "27000000-0000-4000-8000-000000000001",
    other = "27000000-0000-4000-8000-000000000002";
  const db = await isolatedDatabase([owner, other]);
  type Review = {
    status: string;
    token: string;
    duplicates: { id: string }[];
    result: { ids: string[] };
  };
  const value = async (sql: string, args: unknown[] = []) =>
    (await db.query<{ v: Review }>(sql, args)).rows[0].v;
  const prepare = (key: string, payload: unknown) =>
    value("select public.phase26_web_prepare($1,$2,'personal_add',$3) v", [
      owner,
      "web26:" + key,
      JSON.stringify(payload),
    ]);
  const confirm = (token: string, ids: string[] = []) =>
    value("select public.phase26_web_confirm($1,$2,false,$3) v", [
      owner,
      token,
      JSON.stringify(ids),
    ]);
  const count = async () =>
    Number(
      (
        await db.query<{ n: number }>(
          "select count(*)::int n from public.expenses where owner_id=$1",
          [owner],
        )
      ).rows[0].n,
    );
  try {
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
      owner,
    ]);
    await value("select public.phase25_context($1) v", [owner]);
    const category = (
      await db.query<{ id: string }>(
        "select id from public.expense_categories where owner_id=$1 and name='Food'",
        [owner],
      )
    ).rows[0].id;
    const payload = {
      items: [
        {
          occurred_on: "2026-12-01",
          paise: "25000",
          description: "Synthetic lunch race",
          category: "Food",
          category_id: category,
          note: null,
        },
      ],
    };
    const a = await prepare("a", payload),
      b = await prepare("b", payload);
    assert.equal(a.status, "pending");
    assert.equal(b.status, "pending");
    assert.equal(await count(), 0);
    assert.equal((await confirm(a.token)).status, "saved");
    assert.equal(await count(), 1);
    const warning = await confirm(b.token);
    assert.equal(warning.status, "pending");
    assert.equal(warning.duplicates.length, 1);
    assert.equal(
      (await confirm(b.token)).status,
      "pending",
      "retry after lost warning is not consent",
    );
    assert.equal(await count(), 1);
    const ack = warning.duplicates.map((d) => d.id);
    assert.equal((await confirm(b.token, ack)).status, "saved");
    assert.equal((await confirm(b.token, ack)).status, "saved");
    assert.equal(await count(), 2);
    const changed = {
        items: [
          {
            ...payload.items[0],
            description: "Synthetic Telegram intervening",
          },
        ],
      },
      c = await prepare("c", changed);
    await value(
      "select public.phase25_mutate($1,'synthetic-telegram','personal_add',$2) v",
      [owner, JSON.stringify(changed)],
    );
    assert.equal(
      (await confirm(c.token)).status,
      "pending",
      "Telegram write between review and confirm is warned",
    );
    assert.equal(
      (
        await value("select public.phase26_web_finish($1,$2,false) v", [
          owner,
          c.token,
        ])
      ).status,
      "pending",
      "legacy client cannot bypass warning",
    );
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
      other,
    ]);
    await assert.rejects(() => confirm(c.token));
    await db.exec("set role anon");
    await assert.rejects(() =>
      value("select public.phase26_review_policy($1) v", [owner]),
    );
    await db.exec("reset role");
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
      owner,
    ]);
    assert.equal(
      (
        await value("select public.phase26_web_finish($1,$2,true) v", [
          owner,
          c.token,
        ])
      ).status,
      "cancelled",
    );
    assert.equal((await confirm(c.token)).status, "cancelled");
    assert.equal(await count(), 3);
  } finally {
    await db.close();
  }
});
