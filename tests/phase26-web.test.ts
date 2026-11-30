import test from "node:test";
import assert from "node:assert/strict";
import {isolatedDatabase} from "./helpers/isolated-db.ts";
import {recoveryBundle} from "../src/domain/recovery.ts";
import {restoreLogical} from "../src/server/exports/restore.ts";
const owner="26000000-0000-4000-8000-000000000011",other="26000000-0000-4000-8000-000000000012",person="26000000-0000-4000-8000-000000000013";
test("Stash web reviews save once, warn for distinct recent purchases, cancel permanently, reject stale dependencies and leave no staged contacts",async()=>{
 const db=await isolatedDatabase([owner,other]);
 type Result={status:string;token:string;duplicates:unknown[];result:{id:string;ids:string[]}};
 const value=async(sql:string,args:unknown[]=[]) => (await db.query<{v:Result}>(sql,args)).rows[0].v;
 const prepare=(source:string,kind:string,payload:unknown)=>value("select public.phase26_web_prepare($1,$2,$3,$4) as v",[owner,"web26:"+source,kind,JSON.stringify(payload)]);
 const finish=(token:string,cancel=false)=>value("select public.phase26_web_finish($1,$2,$3) as v",[owner,token,cancel]);
 try{
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[owner]);await value("select public.phase25_context($1) as v",[owner]);
  await db.query("insert into public.people(id,owner_id,display_name) values($1,$2,'Synthetic borrower')",[person,owner]);
  const category=(await db.query<{id:string}>("select id from public.expense_categories where owner_id=$1 and name='Food'",[owner])).rows[0].id;
  const payload={items:[{occurred_on:"2026-11-30",paise:"5",description:"Synthetic web tea",category:"Food",category_id:category,note:"Original"}]};
  assert.equal((await prepare("tea","personal_add",payload)).status,"saved");assert.equal((await prepare("tea","personal_add",payload)).status,"saved");
  const duplicate=await prepare("other-tea","personal_add",payload);assert.equal(duplicate.status,"pending");assert.equal(duplicate.duplicates.length,1);
  assert.equal((await finish(duplicate.token,true)).status,"cancelled");assert.equal((await finish(duplicate.token)).status,"cancelled");
  const allowed=await prepare("third-tea","personal_add",payload);assert.equal((await finish(allowed.token)).status,"saved");assert.equal((await finish(allowed.token)).status,"saved");
  const fresh=crypto.randomUUID(),split={date:"2026-11-30",description:"Synthetic staged split",amount:"100",category:"Food",category_id:category,payer:null,method:"equal",shares:[{person_id:null,value:"1"},{person_id:fresh,value:"1"}],new_people:[{id:fresh,name:"Synthetic one-time"}]};
  const staged=await prepare("cancel-split","shared",split);assert.equal((await finish(staged.token,true)).status,"cancelled");assert.equal((await finish(staged.token)).status,"cancelled");
  assert.equal((await db.query<{n:number}>("select count(*)::int n from public.people where id=$1",[fresh])).rows[0].n,0);
  const loan={date:"2026-11-30",description:"Synthetic loan",amount:"500",person};
  const obsolete={...loan,expected:{people:[{id:person,name:"Old label never shown as current",archived:false}],group:null}};
  const renamedBeforePrepare=await prepare("name-before-prepare","lend",obsolete);assert.equal(renamedBeforePrepare.status,"stale");
  const stale=await prepare("loan-stale","lend",loan);await db.query("update public.people set display_name='Changed name' where id=$1",[person]);assert.equal((await finish(stale.token)).status,"stale");
  const valid=await prepare("loan-valid","lend",loan);assert.equal((await finish(valid.token)).status,"saved");
  const wrong=await prepare("owner-test","borrow",loan);await db.query("select set_config('request.jwt.claim.sub',$1,false)",[other]);
  await assert.rejects(()=>value("select public.phase26_web_finish($1,$2,false) as v",[owner,wrong.token]));
  assert.equal((await value("select public.phase26_web_finish($1,$2,false) as v",[other,wrong.token])).status,"closed");
  await db.exec("set role anon");await assert.rejects(()=>prepare("anon","lend",loan));
  await db.exec("reset role");await db.query("select set_config('request.jwt.claim.sub',$1,false)",[owner]);
  const expired=await prepare("expire","borrow",loan);await db.query("update public.phase26_web_reviews set expires_at=clock_timestamp()-interval '1 second' where id=$1",[expired.token]);assert.equal((await finish(expired.token)).status,"expired");
  assert.equal((await db.query<{n:number}>("select count(*)::int n from public.expenses where owner_id=$1",[owner])).rows[0].n,2);
  assert.equal((await db.query<{ok:boolean}>("select public.phase2_reconcile() ok")).rows[0].ok,true);
  const snapshot=(await db.query<{v:unknown}>("select public.phase25_recovery_snapshot($1) as v",[owner])).rows[0].v;
  const restored=await isolatedDatabase();
  try{
   await restoreLogical(restored,recoveryBundle(snapshot));await restored.query("select set_config('request.jwt.claim.sub',$1,false)",[owner]);
   const replay=await restored.query<{v:Result}>("select public.phase26_web_prepare($1,$2,'personal_add',$3) as v",[owner,"web26:other-tea",JSON.stringify(payload)]);
   assert.equal(replay.rows[0].v.status,"closed","cancelled source stays permanently closed after logical recovery");
   const expiredReplay=await restored.query<{v:Result}>("select public.phase26_web_prepare($1,$2,'borrow',$3) as v",[owner,"web26:expire",JSON.stringify(loan)]);
   assert.equal(expiredReplay.rows[0].v.status,"closed");
  }finally{await restored.close();}
 }finally{await db.close();}
});
