import assert from 'node:assert/strict';
import test from 'node:test';
import {isolatedDatabase} from './helpers/isolated-db.ts';
import {canonical,csvExport,recoveryBundle,verifyRecoveredTables,type Snapshot25} from '../src/domain/recovery.ts';
import {restoreLogical} from '../src/server/exports/restore.ts';
import {readFile} from 'node:fs/promises';

const owner='26100000-0000-4000-8000-000000000001',other='26100000-0000-4000-8000-000000000002',person='26100000-0000-4000-8000-000000000003';
test('actual pre-018 version14 archive restores with null additions and migration preserves the public mutation OID',async()=>{
 const source=await isolatedDatabase([owner],'202612010017_stash_personal_confirmation.sql'),target=await isolatedDatabase();
 try{
  await source.query("select set_config('request.jwt.claim.sub',$1,false)",[owner]);
  await source.query("insert into public.people(id,owner_id,display_name) values($1,$2,'Legacy synthetic')",[person,owner]);
  await source.query("select public.phase25_context($1)",[owner]);
  await source.query("select public.phase25_mutate($1,'legacy14','shared',$2)",[owner,JSON.stringify({date:'2026-11-29',description:'Legacy shared archive',amount:'100',category:'Food',payer:null,method:'equal',shares:[{person_id:null},{person_id:person}],note:'Legacy note'})]);
  const snapshot=(await source.query<{v:Snapshot25}>('select public.phase25_recovery_snapshot($1) v',[owner])).rows[0].v;
  assert.equal(snapshot.schema_version,14);assert.ok(!Object.hasOwn(snapshot.tables.phase2_events[0],'coverage'));
  const before=(await source.query<{v:number}>("select 'public.phase25_mutate(uuid,text,text,jsonb)'::regprocedure::oid v")).rows[0].v;
  await source.exec(await readFile(new URL('../supabase/migrations/202612020018_shared_metadata.sql',import.meta.url),'utf8'));
  assert.equal((await source.query<{v:number}>("select 'public.phase25_mutate(uuid,text,text,jsonb)'::regprocedure::oid v")).rows[0].v,before);
  await restoreLogical(target,recoveryBundle(snapshot));await target.query("select set_config('request.jwt.claim.sub',$1,false)",[owner]);
  const actual=(await target.query<{v:Snapshot25}>('select public.phase25_recovery_snapshot($1) v',[owner])).rows[0].v;
  verifyRecoveredTables(snapshot,actual.tables);
  const bad=structuredClone(actual.tables);bad.phase2_events[0].coverage='Unexpected new value';
  assert.throws(()=>verifyRecoveredTables(snapshot,bad),/Unexpected recovered metadata/u);
 }finally{await source.close();await target.close();}
});
test('shared metadata revisions are financially inert after repayments, replay-safe, owner-scoped and recover exactly',async()=>{
 const db=await isolatedDatabase([owner,other]),target=await isolatedDatabase();
 const value=async<T>(sql:string,args:unknown[]=[]) =>(await db.query<{v:T}>(sql,args)).rows[0].v;
 const mutate=(source:string,action:string,payload:unknown)=>value<{id:string;version:number}>('select public.phase25_mutate($1,$2,$3,$4) v',[owner,source,action,JSON.stringify(payload)]);
 const finances=async()=>canonical({events:(await db.query("select id,owner_id,source_key,fingerprint,kind,amount_paise::text,personal_paise::text,cash_paise::text,payer_id,group_id,replaces_id,recorded_at from public.phase2_events order by id")).rows,
  shares:(await db.query('select * from public.phase2_shares order by event_id,position')).rows,
  obligations:(await db.query('select * from public.phase2_obligations order by id')).rows,
  settlements:(await db.query('select * from public.phase2_settlements order by event_id,obligation_id')).rows,
  quota:(await db.query('select * from public.ai_requests order by source_key')).rows,
  balances:(await db.query('select * from public.phase2_balances order by person_id')).rows});
 try{
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[owner]);
  await value('select public.phase25_context($1) v',[owner]);
  const flat=await value<string>("select public.phase25_category($1,'add',null,'Flat') v",[owner]);
  await db.query("insert into public.people(id,owner_id,display_name) values($1,$2,'Synthetic person')",[person,owner]);
  const shared=await mutate('shared','shared',{date:'2026-11-29',description:'Original meal',category:'Food',amount:'101',payer:null,method:'equal',shares:[{person_id:null},{person_id:person}],note:'Original note'});
  const debt=await value<string>('select id v from public.phase2_obligations where event_id=$1',[shared.id]);
  await mutate('paid','receive',{date:'2026-11-29',description:'Synthetic repayment',allocations:[{obligation_id:debt,paise:'20'}]});
  await db.query("insert into public.ai_requests(owner_id,source_key,quota_date) values($1,'preserve',(clock_timestamp() at time zone 'America/Los_Angeles')::date)",[owner]);
  const before=await finances();
  const patch={description:'Corrected household',category_id:flat,occurred_on:'2026-12-01',note:'Updated note',coverage:'December supplies'};
  const payload={id:shared.id,version:1,patch};
  const edited=await mutate('edit','shared_metadata',payload);assert.equal(edited.version,2);
  assert.deepEqual(await mutate('edit','shared_metadata',payload),edited);assert.equal(await finances(),before);
  await assert.rejects(mutate('edit','shared_metadata',{...payload,patch:{note:'changed replay'}}));
  await assert.rejects(mutate('stale','shared_metadata',{...payload,patch:{note:'stale'}}));
  for(const invalid of [{amount:'5'},{payer:null},{shares:[]},{group:null},{occurred_on:'2026-02-30'},{category_id:other},{coverage:'x'.repeat(121)},{note:42},{description:''}]){
   await assert.rejects(mutate('invalid-'+Object.keys(invalid)[0],'shared_metadata',{id:shared.id,version:2,patch:invalid}));
  }
  assert.equal(await finances(),before);
  const report=await value<{personal_paise:string;paid_paise:string;categories:{name:string}[]}>('select public.phase26_read($1,$2,$3) v',[owner,'2026-12-01','2027-01-01']);
  assert.equal(report.personal_paise,'51');assert.equal(report.paid_paise,'101');assert.equal(report.categories[0].name,'Flat');
  const note=await mutate('note','note',{id:shared.id,version:2,note:'Note-only'});assert.equal(note.version,3);assert.equal(await finances(),before);
  const snapshot=await value<Snapshot25>('select public.phase25_recovery_snapshot($1) v',[owner]);
  assert.equal(snapshot.schema_version,15);
  const revisions=snapshot.tables.phase2_note_revisions.filter(r=>r.event_id===shared.id).sort((a,b)=>Number(a.version)-Number(b.version));
  assert.deepEqual(revisions.map(r=>[r.version,r.description,r.category,String(r.occurred_on),r.note]),[[1,'Original meal','Food','2026-11-29','Original note'],[2,'Corrected household','Flat','2026-12-01','Updated note'],[3,'Corrected household','Flat','2026-12-01','Note-only']]);
  const csv=csvExport(snapshot,'notes');assert.match(csv,/2026-11-29/u);assert.match(csv,/Original meal/u);assert.match(csv,/Corrected household/u);
  await restoreLogical(target,recoveryBundle(snapshot));
  await target.query("select set_config('request.jwt.claim.sub',$1,false)",[owner]);
  const restored=(await target.query<{v:Snapshot25}>('select public.phase25_recovery_snapshot($1) v',[owner])).rows[0].v;
  verifyRecoveredTables(snapshot,restored.tables);
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[other]);
  await assert.rejects(mutate('denied','shared_metadata',{id:shared.id,version:3,patch:{note:'forged'}}));
  await db.exec('set role authenticated');assert.equal((await db.query('select * from public.phase2_note_revisions')).rows.length,0);
  await assert.rejects(db.query('select public.phase261_mutate_previous($1,$2,$3,$4)',[owner,'bypass','note','{}']));
  await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[owner]);
  assert.equal(await value<boolean>('select public.phase2_reconcile() v'),true);
 }finally{await db.close();await target.close();}
});

test('all four shared replacement methods preserve audit, reject stale/settled corrections atomically and include removed people in review guards',async()=>{
 const db=await isolatedDatabase([owner]);
 const value=async<T>(sql:string,args:unknown[]=[]) =>(await db.query<{v:T}>(sql,args)).rows[0].v;
 const mutate=(source:string,action:string,payload:unknown)=>value<{id:string}>('select public.phase25_mutate($1,$2,$3,$4) v',[owner,source,action,JSON.stringify(payload)]);
 try{
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[owner]);await value('select public.phase25_context($1) v',[owner]);
  await db.query("insert into public.people(id,owner_id,display_name) values($1,$2,'Synthetic old participant')",[person,owner]);
  const newPerson='26100000-0000-4000-8000-000000000004';await db.query("insert into public.people(id,owner_id,display_name) values($1,$2,'Synthetic new payer')",[newPerson,owner]);
  const group=await value<string>("select public.save_expense_group(gen_random_uuid(),'New group',$1::uuid[],false) v",[[newPerson]]);
  const category=await value<string>("select id v from public.expense_categories where owner_id=$1 and name='Food'",[owner]);
  for(const method of ['equal','exact','percent','weights']){
   const original=await mutate(method+'-original','shared',{date:'2026-12-01',description:'Original '+method,category:'Food',amount:'100',payer:null,method:'equal',shares:[{person_id:null},{person_id:person}]});
   const shares=method==='equal'?[{person_id:null,value:'1'},{person_id:newPerson,value:'1'}]:method==='exact'?[{person_id:null,value:'61'},{person_id:newPerson,value:'140'}]:method==='percent'?[{person_id:null,value:'3000'},{person_id:newPerson,value:'7000'}]:[{person_id:null,value:'1'},{person_id:newPerson,value:'2'}];
   const payload={date:'2026-12-02',description:'Replacement '+method,category:'Food',category_id:category,amount:'201',payer:newPerson,group,method,shares,replaces:original.id,coverage:'Retained coverage',expected:{people:[],group:null,replacement:{id:original.id,version:1}}};
   const review=await value<{status:string;token:string;dependencies:{balances:{id:string}[]}}>('select public.phase26_web_prepare($1,$2,$3,$4) v',[owner,'web26:replace-'+method,'shared',JSON.stringify(payload)]);
   assert.equal(review.status,'pending');assert.ok(review.dependencies.balances.some(b=>b.id===person),'removed old participant included');
   const confirm=()=>value<{status:string;result:{id:string}}>('select public.phase26_web_confirm($1,$2,false) v',[owner,review.token]);
   const saved=await confirm();assert.equal(saved.status,'saved');assert.deepEqual(await confirm(),saved);
   assert.equal(await value<boolean>('select exists(select 1 from public.phase2_voids where event_id=$1) v',[original.id]),true);
   assert.equal(await value<string>('select sum(paise)::text v from public.phase2_shares where event_id=$1',[saved.result.id]),'201');
   assert.equal(await value<string>('select coverage v from public.phase2_events where id=$1',[saved.result.id]),'Retained coverage');
   const debt=await value<string>('select id v from public.phase2_obligations where event_id=$1',[saved.result.id]);
   await mutate(method+'-repay','repay',{date:'2026-12-02',description:'Linked synthetic repayment',allocations:[{obligation_id:debt,paise:'1'}]});
   const count=await value<number>('select count(*)::int v from public.phase2_events');
   await assert.rejects(mutate(method+'-unsafe','shared',{...payload,replaces:saved.result.id}));
   assert.equal(await value<number>('select count(*)::int v from public.phase2_events'),count,'failed replacement rolls back insertion');
   await mutate(method+'-metadata-after-settlement','shared_metadata',{id:saved.result.id,version:1,patch:{note:'Allowed without rewriting repayment'}});
   assert.equal(await value<boolean>('select public.phase2_reconcile() v'),true);
  }
 }finally{await db.close();}
});
