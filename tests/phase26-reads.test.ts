import test from "node:test";
import assert from "node:assert/strict";
import { isolatedDatabase } from "./helpers/isolated-db.ts";
import {
  recoveryBundle,
  verifyBundle,
  verifyRecoveredTables,
} from "../src/domain/recovery.ts";
import { restoreLogical } from "../src/server/exports/restore.ts";

const owner = "26000000-0000-4000-8000-000000000001",
  other = "26000000-0000-4000-8000-000000000002",
  person = "26000000-0000-4000-8000-000000000003";
test("Stash bounded reads reconcile canonical paise across pagination, group debt allocations, metadata and owner denial", async () => {
  const db = await isolatedDatabase([owner, other]);
  const value = async (sql: string, args: unknown[] = []) =>
    (await db.query<{ v: Record<string, unknown> }>(sql, args)).rows[0].v;
  try {
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
      owner,
    ]);
    await value("select public.phase25_context($1) as v", [owner]);
    await db.query(
      "insert into public.people(id,owner_id,display_name) values($1,$2,'Synthetic category person')",
      [person, owner],
    );
    const cat = (
      await db.query<{ id: string }>(
        "select id from public.expense_categories where owner_id=$1 and name='Rent & Housing'",
        [owner],
      )
    ).rows[0].id;
    await value("select public.phase25_category($1,'rename',$2,'Flat') as v", [
      owner,
      cat,
    ]);
    const group = crypto.randomUUID();
    await value(
      "select public.save_expense_group($1,'Synthetic group',array[$2::uuid],false) as v",
      [group, person],
    );
    const mutate = (source: string, action: string, payload: unknown) =>
      value("select public.phase25_mutate($1,$2,$3,$4::jsonb) as v", [
        owner,
        source,
        action,
        JSON.stringify(payload),
      ]);
    for (let i = 0; i < 28; i++)
      await mutate("read-personal-" + i, "personal_add", {
        items: [
          {
            occurred_on: "2026-11-30",
            paise: "1",
            description: "Synthetic tea",
            category: "Food",
          },
        ],
      });
    const split = await mutate("read-shared", "shared", {
      date: "2026-11-30",
      amount: "101",
      description: "Synthetic Flat split",
      category: "Flat",
      group,
      payer: null,
      method: "equal",
      shares: [{ person_id: null }, { person_id: person }],
      note: "searchable separate note",
    });
    await mutate("read-loan", "lend", {
      date: "2026-11-30",
      amount: "500",
      description: "Unrelated loan",
      person,
    });
    const before = await value(
      "select public.phase25_report($1,'2026-11-01','2026-12-01') as v",
      [owner],
    );
    const read = await value(
      "select public.phase26_read($1,'2026-11-01','2026-12-01','{}',5,0) as v",
      [owner],
    );
    for (const key of [
      "personal_paise",
      "paid_paise",
      "received_paise",
      "average_paise",
    ])
      assert.equal(read[key], before[key]);
    assert.equal(read.total, 30);
    assert.equal((read.entries as unknown[]).length, 5);
    assert.equal(read.personal_paise, "79");
    assert.equal(
      (read.daily as { personal_paise: string }[])[0].personal_paise,
      "79",
    );
    const filtered = await value(
      "select public.phase26_read($1,'2026-11-01','2026-12-01',$2,25,0) as v",
      [owner, JSON.stringify({ group })],
    );
    assert.equal(filtered.total, 1);
    assert.equal(filtered.personal_paise, "51");
    const detail = await value("select public.phase26_detail($1,$2) as v", [
      owner,
      split.id,
    ]);
    const shares = detail.shares as { paise: string }[];
    assert.equal((detail.event as { payer_name: string }).payer_name, "Me");
    assert.equal(
      (detail.event as { group_name: string }).group_name,
      "Synthetic group",
    );
    assert.equal(
      shares.reduce((n, s) => n + BigInt(s.paise), 0n),
      101n,
    );
    const groups = (
      await db.query<{
        v: { items: { debts: { remaining_paise: string }[] }[] };
      }>("select public.phase26_groups($1,'2026-11-01','2026-12-01') as v", [
        owner,
      ])
    ).rows[0].v.items;
    assert.equal(
      groups[0].debts.reduce((n, o) => n + BigInt(o.remaining_paise), 0n),
      50n,
      "unrelated personal loan is excluded",
    );
    const debt = (detail.obligations as { id: string }[])[0];
    const repayment = await mutate("read-group-payment", "receive", {
      date: "2026-11-30",
      description: "Synthetic group repayment",
      allocations: [{ obligation_id: debt.id, paise: "20" }],
    });
    const groupPaid = await value(
      "select public.phase26_read($1,'2026-11-01','2026-12-01',$2) as v",
      [owner, JSON.stringify({ group })],
    );
    assert.equal(groupPaid.received_paise, "20");
    assert.equal(groupPaid.total, 2);
    const nonGroup = await value(
      "select public.phase26_read($1,'2026-11-01','2026-12-01','{\"unassigned\":true}') as v",
      [owner],
    );
    assert.equal(nonGroup.received_paise, "0");
    assert.equal(nonGroup.total, 29);
    await mutate("read-void-group-payment", "void", { id: repayment.id });
    const loanDebt = (
      await db.query<{ id: string }>(
        "select o.id from public.phase2_obligations o join public.phase2_events e on e.id=o.event_id where e.source_key='read-loan' and o.owner_id=$1",
        [owner],
      )
    ).rows[0].id;
    await mutate("mixed-group-unassigned", "receive", {
      date: "2026-11-30",
      description: "Mixed repayment",
      allocations: [
        { obligation_id: debt.id, paise: "50" },
        { obligation_id: loanDebt, paise: "30" },
      ],
    });
    const groupMix = await value(
      "select public.phase26_read($1,'2026-11-01','2026-12-01',$2) as v",
      [owner, JSON.stringify({ group, type: "settlements" })],
    );
    const unassignedMix = await value(
      "select public.phase26_read($1,'2026-11-01','2026-12-01','{\"unassigned\":true,\"type\":\"settlements\"}') as v",
      [owner],
    );
    assert.equal(groupMix.received_paise, "50");
    assert.equal(unassignedMix.received_paise, "30");
    const tag = (
      await value(
        "select public.phase26_read($1,'2026-11-01','2026-12-01') as v",
        [owner],
      )
    ).ledger_tag;
    await mutate("tag-change", "note", {
      id: split.id,
      version: 1,
      note: "Ledger changed between pages",
    });
    assert.notEqual(
      (
        await value(
          "select public.phase26_read($1,'2026-11-01','2026-12-01') as v",
          [owner],
        )
      ).ledger_tag,
      tag,
    );
    const includingVoids = await value(
      "select public.phase26_read($1,'2026-11-01','2026-12-01',$2) as v",
      [owner, JSON.stringify({ group, status: "all" })],
    );
    assert.equal(
      includingVoids.received_paise,
      "50",
      "voided group settlements never post cash in history totals",
    );
    const source = "style-synthetic",
      params = [owner, source, "category", cat, "house", "blue"];
    await value("select public.phase26_style($1,$2,$3,$4,$5,$6) as v", params);
    await value("select public.phase26_style($1,$2,$3,$4,$5,$6) as v", params);
    assert.equal(
      (
        await db.query<{ n: number }>(
          "select count(*)::int n from public.phase25_requests where owner_id=$1 and source_key=$2",
          [owner, source],
        )
      ).rows[0].n,
      1,
    );
    await assert.rejects(() =>
      value(
        "select public.phase26_style($1,$2,$3,$4,'plane','blue') as v",
        params.slice(0, 4),
      ),
    );
    await assert.rejects(() =>
      value(
        "select public.phase26_style($1,'bad-style','category',$2,'<svg>','blue') as v",
        [owner, cat],
      ),
    );
    assert.equal(
      (
        await value(
          "select public.phase25_report($1,'2026-11-01','2026-12-01') as v",
          [owner],
        )
      ).personal_paise,
      before.personal_paise,
    );
    const bundle = recoveryBundle(
      await value("select public.phase25_recovery_snapshot($1) as v", [owner]),
    );
    assert.equal(bundle.manifest.schema_version, 15);
    assert.equal(verifyBundle(bundle).manifest.schema_version, 15);
    const old = { ...bundle.snapshot, schema_version: 13 };
    assert.equal(verifyBundle(recoveryBundle(old)).manifest.schema_version, 13);
    const legacy = structuredClone(old);
    for (const table of ["expense_categories", "expense_groups"])
      for (const row of legacy.tables[table]) {
        delete row.style_icon;
        delete row.style_color;
      }
    const target = await isolatedDatabase();
    try {
      await restoreLogical(target, recoveryBundle(legacy));
      await target.query(
        "select set_config('request.jwt.claim.sub',$1,false)",
        [owner],
      );
      const restored = (
        await target.query<{
          v: { tables: Record<string, Record<string, unknown>[]> };
        }>("select public.phase25_recovery_snapshot($1) as v", [owner])
      ).rows[0].v;
      verifyRecoveredTables(
        verifyBundle(recoveryBundle(legacy)).snapshot,
        restored.tables,
      );
    } finally {
      await target.close();
    }
    await db.exec("set role authenticated");
    await assert.rejects(() =>
      value("select public.phase26_read($1,'2026-11-01','2026-12-01') as v", [
        other,
      ]),
    );
    await assert.rejects(() =>
      value("select public.phase26_detail($1,$2) as v", [other, split.id]),
    );
    await assert.rejects(() =>
      value(
        "select public.phase26_read($1,'2026-11-01','2026-12-01','{\"unexpected\":true}') as v",
        [owner],
      ),
    );
    await db.exec("set role anon");
    await assert.rejects(() =>
      value("select public.phase26_read($1,'2026-11-01','2026-12-01') as v", [
        owner,
      ]),
    );
  } finally {
    await db.close();
  }
});
