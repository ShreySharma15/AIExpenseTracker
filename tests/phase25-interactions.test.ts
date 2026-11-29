import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";

type Reply = { status: string; token?: string; duplicates?: unknown[]; result?: { ids?: string[]; id?: string; version?: number }; field?: string };
const owner = "d0000000-0000-4000-8000-000000000001", other = "d0000000-0000-4000-8000-000000000002";
const person = "d0000000-0000-4000-8000-000000000003", group = "d0000000-0000-4000-8000-000000000004";
const candidate = "d0000000-0000-4000-8000-000000000005", rolledBack = "d0000000-0000-4000-8000-000000000006";
const date = "2026-11-29", item = { occurred_on: date, paise: "5", description: "Tea", category: "Food", note: "First note" };

test("durable Telegram reviews, edits, cancellation and duplicates commit exactly once", async () => {
  const db = new PGlite();
  const value = async <T>(sql: string, params: unknown[] = []) => (await db.query<{value:T}>(sql, params)).rows[0]?.value;
  const service = () => db.exec("reset role; set role service_role; select set_config('request.jwt.claim.role','service_role',false); select set_config('request.jwt.claim.sub','',false)");
  const admin = async <T>(sql: string, params: unknown[] = []) => { await db.exec("reset role"); try { return await value<T>(sql, params); } finally { await service(); } };
  const review = (source: string, items = [item]) => value<Reply>("select public.phase25_review_personal($1,$2,$3::jsonb,'Review synthetic expenses') as value", [owner, source, JSON.stringify(items)]);
  const finish = (token: string, cancel = false, who = owner) => value<Reply>("select public.phase25_finish($1,$2,$3) as value", [who, token, cancel]);
  const stage = (source: string, action: string, payload: unknown, guard = {}) => value<Reply>(
    "select public.phase25_stage($1,$2,$3,$4::jsonb,'Review synthetic action',$5::jsonb) as value", [owner, source, action, JSON.stringify(payload), JSON.stringify(guard)]);
  const controls = (source: string, id: string) => value<Reply>("select public.phase25_controls($1,$2,'personal',$3) as value", [owner, source, id]);
  const choose = (source: string, token: string, choice: string) => value<Reply>("select public.phase25_open_control($1,$2,$3,$4) as value", [owner, source, token, choice]);
  const input = (source: string, op: string, text: unknown = null) => value<Reply>("select public.phase25_input_value($1,$2,$3,$4::jsonb) as value", [owner, source, op, JSON.stringify(text)]);
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create schema auth; create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      create function auth.role() returns text language sql stable as $$ select current_setting('request.jwt.claim.role',true) $$;
      grant usage on schema auth to authenticated,service_role;`);
    const directory = new URL("../supabase/migrations/", import.meta.url);
    for (const file of (await readdir(directory)).filter(f => f.endsWith(".sql")).sort()) await db.exec(await readFile(new URL(file, directory), "utf8"));
    await db.query("insert into auth.users values($1),($2)", [owner, other]); await service();
    const first = await review("first"); assert.equal(first.status, "saved"); const id = first.result!.ids![0];
    assert.deepEqual(await review("first"), first);
    const warning = await review("different-message", [{ ...item, note: "Different note" }]);
    assert.equal(warning.status, "pending"); assert.equal(warning.duplicates?.length, 1);
    assert.equal((await review("different-message", [{ ...item, note: "Different note" }])).token, warning.token);
    assert.equal((await review("different-message", [{ ...item, note: "Different note" }])).duplicates?.length, 1);
    assert.equal((await finish(warning.token!, true)).status, "closed"); assert.equal((await finish(warning.token!)).status, "closed");
    assert.equal(await admin("select count(*)::int as value from public.expenses"), 1);
    const saveAnyway = await review("save-anyway");
    const saves = await Promise.all([finish(saveAnyway.token!), finish(saveAnyway.token!)]);
    assert.deepEqual(saves[0], saves[1]); assert.equal(saves[0].status, "saved");
    assert.equal(await admin("select count(*)::int as value from public.expenses"), 2);
    assert.equal((await review("save-anyway")).status, "saved");
    assert.equal((await stage("within-batch", "personal_add", { items: [item, item] })).status, "pending");
    const withinBatch = await review("batch-check", [item, item]); assert.ok(withinBatch.duplicates!.length >= 1);
    await finish(withinBatch.token!, true);
    await assert.rejects(review("atomic-invalid", [item, { ...item, paise: "0" }]));
    assert.equal(await admin("select count(*)::int as value from public.expenses"), 2);

    const noteControl = await controls("note-control", id);
    assert.ok(("v25:" + noteControl.token!.replace(/-/g, "") + ":description").length <= 64);
    assert.equal((await choose("note-choice", noteControl.token!, "note")).status, "input");
    assert.equal((await input("get", "get")).status, "input");
    const notePreview = await input("note-value", "value", "literal borrowed 500 and split");
    assert.equal(notePreview.status, "pending"); assert.deepEqual(await input("note-value", "value", "literal borrowed 500 and split"), notePreview);
    assert.equal(await admin("select note as value from public.active_expenses where id=$1", [id]), "First note");
    await finish(notePreview.token!, true);
    assert.equal((await choose("reopen-used", noteControl.token!, "note")).status, "closed");
    const amountControl = await controls("amount-control", id); await choose("amount-choice", amountControl.token!, "paise");
    await assert.rejects(input("invalid-amount", "value", "0"));
    assert.equal((await input("still-awaiting", "get")).status, "input");
    const amountPreview = await input("new-amount", "value", "15"); await finish(amountPreview.token!);
    assert.equal(await admin("select paise as value from public.active_expenses where id=$1", [id]), "15");
    assert.equal((await choose("stale-field", amountControl.token!, "paise")).status, "stale");
    const cancelControl = await controls("cancel-control", id); await choose("cancel-choice", cancelControl.token!, "note");
    assert.equal((await input("cancel", "cancel")).status, "closed"); assert.equal((await input("cancel-replay-state", "get")).status, "none");
    const undoControl = await controls("undo-control", id); const undoPreview = await choose("undo-choice", undoControl.token!, "undo");
    assert.equal(await admin("select count(*)::int as value from public.active_expenses where id=$1", [id]), 1);
    await finish(undoPreview.token!); assert.equal(await admin("select count(*)::int as value from public.active_expenses where id=$1", [id]), 0);

    const stagedContact = { date, person: candidate, amount: "500", description: "Synthetic staged loan", note: "Travel",
      new_people: [{ id: candidate, name: "Synthetic new person", saved: false }] };
    const cancelledContact = await stage("contact-cancel", "lend", stagedContact); await finish(cancelledContact.token!, true);
    assert.equal(await admin("select count(*)::int as value from public.people where id=$1", [candidate]), 0);
    const approvedContact = await stage("contact-save", "lend", stagedContact); assert.equal((await finish(approvedContact.token!)).status, "saved");
    assert.equal(await admin("select count(*)::int as value from public.people where id=$1", [candidate]), 1);
    const badContact = await stage("contact-rollback", "lend", { ...stagedContact, person: rolledBack, amount: "0", new_people: [{ id: rolledBack, name: "Must roll back" }] });
    assert.equal((await finish(badContact.token!)).status, "stale");
    assert.equal(await admin("select count(*)::int as value from public.people where id=$1", [rolledBack]), 0);

    await admin("insert into public.people(id,owner_id,display_name) values($1,$2,'Group person') returning id as value", [person, owner]);
    await admin("insert into public.expense_groups(id,owner_id,name) values($1,$2,'Group') returning id as value", [group, owner]);
    await admin("insert into public.expense_group_members values($1,$2,$3,1) returning group_id as value", [owner, group, person]);
    const grouped = await stage("stale-group", "shared", { date, amount: "100", description: "Dinner", category: "Food", group, payer: null, method: "equal", shares: [{person_id:null},{person_id:person}] },
      { people: [{id:person,name:"Group person"}], group: {id:group,name:"Group",members:[person]} });
    await admin("update public.expense_groups set name='Changed group' where id=$1 returning id as value", [group]);
    assert.equal((await finish(grouped.token!)).status, "stale");
    const expired = await stage("expired", "personal_add", {items:[item]});
    await admin("update public.phase25_actions set expires_at=clock_timestamp()-interval '1 second' where id=$1 returning id as value", [expired.token]);
    assert.equal((await finish(expired.token!)).status, "closed");
    assert.equal((await finish(approvedContact.token!, false, other)).status, "closed");
    assert.equal((await value<Reply>("select public.phase25_replay($1,'contact-save') as value", [owner])).status, "saved");
    await db.exec("reset role; set role authenticated"); await db.query("select set_config('request.jwt.claim.sub',$1,false)",[owner]);
    await db.exec("select set_config('request.jwt.claim.role','authenticated',false)");
    await assert.rejects(stage("auth-forgery", "personal_add", {items:[item]}));
    await assert.rejects(db.query("select * from public.phase25_actions"));
    await assert.rejects(db.query("select * from public.phase25_input"));
  } finally { await db.close(); }
});
