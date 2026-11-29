import assert from "node:assert/strict";
import { test } from "node:test";
import { isolatedDatabase } from "./helpers/isolated-db.ts";

type Report = { personal_paise:string; paid_paise:string; received_paise:string; average_paise:string; days:number; categories:{name:string;personal_paise:string}[] };
type Quota = {used:number;remaining:number;reset_at:string;interval_seconds:number};
const owner="e0000000-0000-4000-8000-000000000001",other="e0000000-0000-4000-8000-000000000002";
const a="e0000000-0000-4000-8000-000000000003",b="e0000000-0000-4000-8000-000000000004",date="2026-11-29";

test("unified reports/search/export preserve spending, cash, balances, notes and owner isolation",async()=>{
  const db=await isolatedDatabase([owner,other]);
  const value=async<T>(sql:string,params:unknown[]=[]) => (await db.query<{value:T}>(sql,params)).rows[0]?.value;
  const who=async(id:string)=>{await db.exec("reset role; set role authenticated");await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);await db.exec("select set_config('request.jwt.claim.role','authenticated',false)");};
  const mutate=(source:string,action:string,payload:unknown)=>value<{id:string;ids:string[]}>("select public.phase25_mutate($1,$2,$3,$4::jsonb) as value",[owner,source,action,JSON.stringify(payload)]);
  try{
    await who(owner);
    await db.query("insert into public.people(id,owner_id,display_name) values($1,$3,'Person A'),($2,$3,'Person B')",[a,b,owner]);
    const personal=await mutate('personal','personal_add',{items:[{occurred_on:date,paise:'5',description:'Tea',category:'Food',note:'100% literal'}]});
    const shared=await mutate('shared','shared',{date,amount:'100',description:'Dinner',category:'Food',payer:null,method:'equal',shares:[{person_id:null},{person_id:a},{person_id:b}],note:'Group note'});
    const loan=await mutate('lend','lend',{date,amount:'500',person:a,description:'Loan',note:'Travel advance'});
    const borrow=await mutate('borrow','borrow',{date,amount:'400',person:b,description:'Borrow',note:'Borrowed cash'});
    const obligation=async(id:string)=>value<string>("select id as value from public.phase2_obligations where event_id=$1",[id]);
    await mutate('receive','receive',{date,description:'Received',allocations:[{obligation_id:await obligation(loan.id),paise:'200'}],note:'cash'});
    await mutate('repay','repay',{date,description:'Paid',allocations:[{obligation_id:await obligation(borrow.id),paise:'100'}],note:'bank'});
    const report=await value<Report>("select public.phase25_report($1,'2026-11-01','2026-12-01') as value",[owner]);
    assert.equal(report.personal_paise,'39');assert.equal(report.paid_paise,'705');assert.equal(report.received_paise,'600');
    assert.equal(report.categories.length,1);assert.equal(report.categories[0].personal_paise,'39');
    await mutate('metadata','note',{id:shared.id,version:1,note:'Changed note only'});
    const after=await value<Report>("select public.phase25_report($1,'2026-11-01','2026-12-01') as value",[owner]);assert.deepEqual(after,report);
    const history=await value<{total:number;entries:{kind:string;id:string;note:string}[]}>("select public.phase25_history($1,null,null,'Changed note') as value",[owner]);
    assert.equal(history.total,1);assert.equal(history.entries[0].kind,'shared');
    const literal=await value<{total:number}>("select public.phase25_personal_page($1,'2026-11-01','2026-12-01',null,'%') as value",[owner]);assert.equal(literal.total,1);
    await assert.rejects(value("select public.phase25_history($1,null,null,'',null,500) as value",[owner]));
    await assert.rejects(value("select public.phase25_history($1,null,null,'',null,null) as value",[owner]));
    const debts=await value<{total:number;items:{remaining_paise:string}[]}>("select public.phase25_debts($1,$2,'receivable') as value",[owner,a]);assert.equal(debts.total,2);
    const balances=await value<{receivable_paise:string;payable_paise:string}>("select public.phase25_balances($1) as value",[owner]);assert.equal(balances.receivable_paise,'366');assert.equal(balances.payable_paise,'300');
    const directory=await value<{total:number;items:{exact:boolean}[]}>("select public.phase25_directory($1,'people','person a') as value",[owner]);assert.equal(directory.total,1);assert.equal(directory.items[0].exact,true);
    const snapshot=await value<{tables:Record<string,Record<string,unknown>[]>;schema_version:number;exclusions:string[]}>("select public.phase25_snapshot($1) as value",[owner]);
    assert.equal(snapshot.schema_version,12);assert.equal(snapshot.tables.expenses.length,1);assert.equal(snapshot.tables.phase2_events.length,5);
    assert.equal(snapshot.tables.phase2_note_revisions.filter(x=>x.event_id===shared.id).length,2);
    assert.equal(snapshot.tables.expense_revisions[0].paise,'5');assert.equal('phase25_actions' in snapshot.tables,false);assert.ok(snapshot.exclusions.length);
    await mutate('personal-void','personal_void',{id:personal.ids[0],version:1});
    assert.equal((await value<Report>("select public.phase25_report($1,'2026-11-01','2026-12-01') as value",[owner])).personal_paise,'34');
    await who(other);await assert.rejects(value("select public.phase25_snapshot($1) as value",[owner]));
    assert.equal((await db.query("select * from public.phase25_history_rows")).rows.length,0);
    await db.exec("reset role");
    await db.query("select set_config('request.jwt.claim.sub',$1,false)",[owner]);
    const elapsed=await value<Report>("select public.phase25_report_at($1,'2026-11-28','2026-11-30','2026-11-29T10:00Z') as value",[owner]);assert.equal(elapsed.days,2);assert.equal(elapsed.average_paise,'17');
    const phase1Only=await value<Report>("select public.phase25_report_at($1,'2026-11-01','2026-12-01','2026-11-29T10:00Z',false) as value",[owner]);assert.equal(phase1Only.personal_paise,'0');assert.equal(phase1Only.paid_paise,'0');
    const completed=await value<Report>("select public.phase25_report_at($1,'2026-11-01','2026-12-01','2026-12-01T10:00Z') as value",[owner]);assert.equal(completed.days,30);
    assert.equal(await value("select public.phase25_money(123456789) as value"),'₹12,34,567.89');
    await db.exec("set role anon; select set_config('request.jwt.claim.role','anon',false); select set_config('request.jwt.claim.sub','',false)");
    await assert.rejects(value("select public.phase25_snapshot($1) as value",[owner]));await assert.rejects(db.query("select * from public.phase25_history_rows"));
  }finally{await db.close();}
});

test("quota reads follow LA DST, preserve 15-second spacing and block the concurrent eleventh reservation",async()=>{
  const db=await isolatedDatabase([owner,other]);const value=async<T>(sql:string,params:unknown[]=[]) =>(await db.query<{value:T}>(sql,params)).rows[0]?.value;
  try{
    const spring=await value<Quota>("select public.phase25_quota_at($1,'2026-03-08T08:30Z') as value",[owner]);assert.equal(new Date(spring.reset_at).toISOString(),'2026-03-09T07:00:00.000Z');
    const autumn=await value<Quota>("select public.phase25_quota_at($1,'2026-11-01T07:30Z') as value",[owner]);assert.equal(new Date(autumn.reset_at).toISOString(),'2026-11-02T08:00:00.000Z');
    await db.query("insert into public.ai_requests(owner_id,source_key,quota_date,requested_at) select $1,'fixture-'||n,(clock_timestamp() at time zone 'America/Los_Angeles')::date,clock_timestamp()-interval '1 hour' from generate_series(1,9) n",[owner]);
    await db.exec("set role service_role; select set_config('request.jwt.claim.role','service_role',false)");
    const reserve=(who:string,key:string)=>value<string>("select public.reserve_ai_request($1,$2,10) as value",[who,key]);
    assert.deepEqual((await Promise.all([reserve(owner,'last-slot-a'),reserve(owner,'last-slot-b')])).sort(),['daily_limit','reserved']);
    const quota=await value<Quota>("select public.phase25_quota($1) as value",[owner]);assert.equal(quota.used,10);assert.equal(quota.remaining,0);assert.equal(quota.interval_seconds,15);
    assert.equal(await reserve(other,'first'),'reserved');assert.equal(await reserve(other,'first'),'duplicate');assert.equal(await reserve(other,'too-soon'),'slow_down');
  }finally{await db.close();}
});
