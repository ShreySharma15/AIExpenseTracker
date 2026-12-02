import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";

const owner = "c0000000-0000-4000-8000-000000000001", other = "c0000000-0000-4000-8000-000000000002";
const person = "c0000000-0000-4000-8000-000000000003", date = "2026-11-29";
const item = { occurred_on: date, paise: "5", description: "Tea", category: "Food", coverage: "November", note: "Original note" };
const directory = new URL("../supabase/migrations/", import.meta.url);

async function database(upgrade: boolean) {
  const db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    create function auth.role() returns text language sql stable as $$ select current_setting('request.jwt.claim.role',true) $$;
    grant usage on schema auth to authenticated,service_role;`);
  for (const file of (await readdir(directory)).filter(f => f.endsWith(".sql") && f < "202611290010").sort()) {
    await db.exec(await readFile(new URL(file, directory), "utf8"));
  }
  await db.query("insert into auth.users values($1),($2)", [owner, other]);
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [owner]);
  let before: unknown;
  let financialBefore:unknown;
  if (upgrade) {
    await db.query("select public.add_expenses($1,'legacy',$2::jsonb)", [owner, JSON.stringify([item])]);
    before = (await db.query("select expense_id,version,action,occurred_on,paise,description,category,coverage from public.expense_revisions")).rows;
    await db.query("insert into public.people(id,owner_id,display_name) values($1,$2,'Upgrade synthetic person')",[person,owner]);
    await db.query("select public.record_shared_expense('upgrade-shared',$1,'Upgrade dinner','Food',100,null,null,'equal',$2::jsonb)",[date,JSON.stringify([{person_id:null},{person_id:person}])]);
    await db.query("select public.record_phase2_loan('upgrade-loan',$1,'Upgrade loan','lend',$2,500)",[date,person]);
    await db.query("insert into public.ai_requests(owner_id,source_key,quota_date) values($1,'upgrade-quota',(clock_timestamp() at time zone 'America/Los_Angeles')::date)",[owner]);
    financialBefore=(await db.query("select to_jsonb(e) as body from public.phase2_events e order by source_key")).rows;
  }
  for(const file of (await readdir(directory)).filter(f=>f.endsWith('.sql')&&f>='202611290010').sort())await db.exec(await readFile(new URL(file,directory),'utf8'));
  if (upgrade) assert.deepEqual((await db.query("select expense_id,version,action,occurred_on,paise,description,category,coverage from public.expense_revisions")).rows, before);
  if(upgrade){
    assert.deepEqual((await db.query("select to_jsonb(e)-'note'-'category_id'-'metadata_version'-'coverage' as body from public.phase2_events e order by source_key")).rows,financialBefore);
    assert.equal((await db.query<{n:number}>("select count(*)::int as n from public.ai_requests")).rows[0].n,1);
  }
  await db.exec("set role authenticated");
  return db;
}

test("Phase 2.5 migration upgrades old rows without changing recorded financial fields", async () => {
  const db = await database(true);
  try {
    const verification=await db.exec(await readFile(new URL('../supabase/ops/verify-phase25.sql',import.meta.url),'utf8'));
    for(const result of verification)for(const row of result.rows)for(const v of Object.values(row))if(typeof v==='boolean')assert.equal(v,true);
    const row = (await db.query<{ note: string | null; category_id: string }>("select note,category_id from public.expense_revisions")).rows[0];
    assert.equal(row.note, null); assert.ok(row.category_id);
    await db.query("select public.add_expenses($1,'old-client',$2::jsonb)", [owner, JSON.stringify([item])]);
    assert.equal((await db.query("select * from public.active_expenses")).rows.length, 2);
  } finally { await db.close(); }
});

test("categories and notes are owner scoped, audited, idempotent and financially inert", async () => {
  const db = await database(false);
  const value = async <T>(sql: string, parameters: unknown[] = []) =>
    (await db.query<{ value: T }>(sql, parameters)).rows[0]?.value;
  const mutate = (source: string, action: string, payload: unknown, who = owner) =>
    value<{ ids?: string[]; id: string; version: number }>("select public.phase25_mutate($1,$2,$3,$4::jsonb) as value", [who, source, action, JSON.stringify(payload)]);
  try {
    const context = await value<{ categories: { id: string; name: string }[] }>("select public.phase25_context($1) as value", [owner]);
    assert.equal(context.categories.length, 13);
    await assert.rejects(value("select public.phase25_context($1) as value", [other]));
    const custom = await value<string>("select public.phase25_category($1,'add',null,'Office Meals') as value", [owner]);
    await value("select public.phase25_category($1,'alias',$2,'workfood') as value", [owner, custom]);
    await assert.rejects(value("select public.phase25_category($1,'add',null,' workfood ') as value", [owner]));
    const result = await mutate("new", "personal_add", { items: [item] });
    assert.deepEqual(await mutate("new", "personal_add", { items: [item] }), result);
    await assert.rejects(mutate("new", "personal_add", { items: [{ ...item, note: "Changed" }] }));
    const id = result.ids![0];
    await mutate("edit", "personal_edit", { id, version: 1, patch: { category: "Office Meals", category_id: custom }, learn: true });
    const learned = await value<{ learned: Record<string, string> }>("select public.phase25_context($1) as value", [owner]);
    assert.equal(learned.learned.tea, custom);
    await mutate("note", "personal_edit", { id, version: 2, patch: { note: "  Note only 😀  " } });
    await assert.rejects(mutate("stale", "personal_edit", { id, version: 2, patch: { note: "Stale" } }));
    const active = (await db.query<{paise:string;note:string|null;coverage:string|null}>("select * from public.active_expenses where id=$1", [id])).rows[0];
    assert.equal(active.paise, "5"); assert.equal(active.note, "Note only 😀"); assert.equal(active.coverage, "November");
    await value("select public.phase25_category($1,'rename',$2,'Office Food') as value", [owner, custom]);
    assert.equal((await db.query<{category:string}>("select category from public.expense_revisions where expense_id=$1 and version=2", [id])).rows[0].category, "Office Meals");
    await value("select public.phase25_category($1,'archive',$2,null) as value", [owner, custom]);
    await assert.rejects(mutate("archived", "personal_add", { items: [{ ...item, category: "Office Food" }] }));
    await mutate("clear", "personal_edit", { id, version: 3, patch: { note: null } });
    await mutate("void", "personal_void", { id, version: 4 });
    assert.equal((await db.query("select * from public.active_expenses")).rows.length, 0);
    await db.query("insert into public.people(id,owner_id,display_name) values($1,$2,'Synthetic person')", [person, owner]);
    const loan = await mutate("loan", "lend", { date, person, amount: "500", description: "Synthetic loan", note: "Travel" });
    const obligation = await value<string>("select id as value from public.phase2_obligations where event_id=$1", [loan.id]);
    const repayment = await mutate("repayment", "receive", { date, description: "Synthetic repayment", allocations: [{ obligation_id: obligation, paise: "200" }], note: "Cash" });
    await mutate("loan-note", "note", { id: loan.id, version: 1, note: "Metadata only" });
    await assert.rejects(mutate("stale-note", "note", { id: loan.id, version: 1, note: "Stale" }));
    await assert.rejects(mutate("long-note", "note", { id: loan.id, version: 2, note: "😀".repeat(501) }));
    await mutate("unicode-note", "note", { id: loan.id, version: 2, note: "😀".repeat(500) });
    assert.equal(await value("select remaining_paise as value from public.phase2_open_obligations where id=$1", [obligation]), "300");
    assert.equal(await value("select public.phase2_reconcile() as value"), true);
    await assert.rejects(mutate("linked", "void", { id: loan.id }));
    await mutate("repayment-void", "void", { id: repayment.id }); await mutate("loan-void", "void", { id: loan.id });
    await assert.rejects(mutate("foreign", "personal_add", { items: [item] }, other));
    await db.query("select set_config('request.jwt.claim.sub',$1,false)", [other]);
    assert.equal((await db.query("select * from public.expense_categories where owner_id=$1", [owner])).rows.length, 0);
    assert.ok((await db.query<{owner_id:string}>("select owner_id from public.expense_categories")).rows.every(r=>r.owner_id===other));
    assert.equal((await db.query("select * from public.phase2_note_revisions")).rows.length, 0);
    await assert.rejects(value("select public.phase25_seed_categories($1) as value", [owner]));
    await db.exec("reset role; set role service_role; select set_config('request.jwt.claim.sub','',false); select set_config('request.jwt.claim.role','service_role',false)");
    const shared = await mutate("bot-shared", "shared", { date, description: "Synthetic dinner", amount: "100", category: "Food", payer: null,
      method: "equal", shares: [{ person_id: null }, { person_id: person }], note: "Bot note" });
    assert.ok(shared.id); await mutate("bot-void", "void", { id: shared.id });
    await assert.rejects(db.query("select * from public.phase25_requests"));
    await db.exec("reset role; set role anon; select set_config('request.jwt.claim.sub','',false); select set_config('request.jwt.claim.role','anon',false)");
    await assert.rejects(mutate("anon", "personal_add", { items: [item] }));
    await assert.rejects(db.query("select * from public.expense_categories"));
  } finally { await db.close(); }
});
