import assert from "node:assert/strict";
import { test } from "node:test";
import { Telegram25, type Response25, type Message25, type Store25, StoreError25 } from "../src/server/telegram/phase25-engine.ts";
import { deliverOutbox } from "../src/server/telegram/outbox.ts";
import { isolatedDatabase } from "./helpers/isolated-db.ts";
const owner="ab000000-0000-4000-8000-000000000001";
test("Telegram end-to-end with real isolated RPCs and mocked AI: save, duplicate, edit, undo, contacts, splits and allocations",async()=>{
  const db=await isolatedDatabase([owner]);let seq=0,calls=0;
  await db.exec("set role service_role;select set_config('request.jwt.claim.role','service_role',false)");
  const store:Store25={async rpc<T>(name:string,args:Record<string,unknown>){
    assert.match(name,/^[a-z0-9_]+$/u);
    const keys=Object.keys(args);assert.ok(keys.every(k=>/^p_[a-z0-9_]+$/u.test(k)));
    try{return (await db.query<{v:T}>(`select public.${name}(${keys.map((k,i)=>`${k}=>$${i+1}`).join(",")}) as v`,keys.map(k=>k==="p_value"||(typeof args[k]==="object"&&args[k]!==null)?JSON.stringify(args[k]):args[k]))).rows[0].v;}
    catch(error){const failure=new StoreError25();failure.message=`${name}: ${error instanceof Error?error.message:"isolated SQL failure"}`;throw failure;}
  }};
  const config={owner,user:"42",chat:"42",bot:"11",phase2:true,aiLimit:10,now:()=>new Date("2026-11-29T06:00:00Z"),ai:async()=>{calls++;return {kind:"expenses",items:[{occurred_on:"2026-11-29",paise:"25000",description:"Lunch",category:"Food",note:null}]};}};
  const engine=new Telegram25(store,config);
  const send=(text:string)=>engine.handle({update_id:++seq,message:{message_id:seq,date:1795932000,from:{id:42},chat:{id:42,type:"private"},text}});
  const message=(r:Response25|null):Message25=>{assert.ok(r);return r.method==="batch"?r.replies.find((p):p is Message25=>p.method==="sendMessage")!:r;};
  const click=(r:Response25|null,label:string)=>{const b=message(r).reply_markup?.inline_keyboard.flat().find(b=>b.text===label);assert.ok(b,`${label} missing in ${message(r).text}`);return engine.handle({update_id:++seq,callback_query:{id:"cb"+seq,from:{id:42},data:b.callback_data,message:{chat:{id:42,type:"private"}}}});};
  const count=async(table:string)=>{await db.exec("reset role");const n=(await db.query<{n:number}>(`select count(*)::int as n from public.${table}`)).rows[0].n;await db.exec("set role service_role");return n;};
  try{
    assert.equal(await engine.handle({update_id:999,message:{message_id:999,date:1795932000,from:{id:99},chat:{id:42,type:"private"},text:"150 lunch"}}),null);
    let r=await send("0.05 tea: <literal> split 9");assert.match(message(r).text,/Saved ✓/u);assert.match(message(r).text,/Note: <literal> split 9/u);assert.equal(calls,0);
    assert.equal(await engine.handle({update_id:998,callback_query:{id:"forged",from:{id:99},data:message(r).reply_markup!.inline_keyboard[0][0].callback_data,message:{chat:{id:42,type:"private"}}}}),null);
    const original={update_id:seq,message:{message_id:seq,date:1795932000,from:{id:42},chat:{id:42,type:"private"},text:"0.05 tea: <literal> split 9"}};
    assert.deepEqual(await engine.handle(original),r);assert.equal(await count("expenses"),1);
    let duplicate=await send("0.05 tea: different note");assert.match(message(duplicate).text,/Possible recent duplicate/u);
    await click(duplicate,"Cancel");await click(duplicate,"Save anyway");assert.equal(await count("expenses"),1);
    duplicate=await send("0.05 tea");await click(duplicate,"Save anyway");await click(duplicate,"Save anyway");assert.equal(await count("expenses"),2);
    r=await click(r,"Edit 1");r=await click(r,"Amount");assert.match(message(r).text,/\/value/u);
    assert.match(message(await send("80 auto")).text,/not saved/u);
    r=await send("/value 0.07");assert.match(message(r).text,/Before: ₹0.05/u);r=await click(r,"Save");assert.match(message(r).text,/₹0.07/u);
    r=await click(r,"Undo 1");assert.match(message(r).text,/Confirm reversal/u);await click(r,"Save");assert.equal(await count("expense_revisions"),4);
    r=await send("lent Synthetic A 5: advance");assert.match(message(r).text,/No contact is created/u);await click(r,"Cancel");assert.equal(await count("people"),0);
    r=await send("lent Synthetic A 5: advance");r=await click(r,"New saved contact: Synthetic A");assert.equal(await count("people"),0);r=await click(r,"Save");assert.equal(await count("people"),1);
    r=await send("lent Synthetic A 2");await click(r,"Save");
    r=await send("Synthetic A returned 2");assert.match(message(r).text,/No FIFO/u);r=await send("/value 1=1;2=1");assert.match(message(r).text,/receivable/u);await click(r,"Save");
    r=await send("borrowed 4 from Synthetic A");await click(r,"Save");
    r=await send("settle Synthetic A");r=await click(r,"Explicitly net opposite debts");assert.match(message(r).text,/equal totals/u);
    const state=await store.rpc<{state:{payload:{debts:{direction:string}[]}}}>("phase25_input_value",{p_owner:owner,p_source:"inspect",p_op:"get"});
    const rs=state.state.payload.debts.findIndex(d=>d.direction==="receivable")+1,ps=state.state.payload.debts.findIndex(d=>d.direction==="payable")+1;
    r=await send(`/value ${rs}=1;${ps}=1`);await click(r,"Save");
    r=await send("1 tea split Synthetic A, Synthetic B");r=await click(r,"New one-time contact: Synthetic B");assert.match(message(r).text,/Me: ₹0.34/u);assert.match(message(r).text,/Synthetic A: ₹0.33/u);await click(r,"Save");
    r=await send("/people alias Synthetic A | SA");await click(r,"Save");assert.match(message(await send("balance SA")).text,/Synthetic A/u);
    r=await send("/groups add Synthetic team | SA");await click(r,"Save");r=await send("1 tea split Synthetic team");r=await click(r,"Group: Synthetic team");assert.match(message(r).text,/Me: ₹0.50/u);await click(r,"Cancel");
    r=await send("/categories add Synthetic custom");await click(r,"Save");r=await send("0.06 test, Synthetic custom: original");assert.match(message(r).text,/Synthetic custom/u);
    r=await click(r,"Edit 1");r=await click(r,"Note");r=await send("/clear");assert.match(message(r).text,/remove note/u);r=await click(r,"Save");
    r=await click(r,"Edit 1");r=await click(r,"Category");r=await send("/value Groceries");await click(r,"Save");assert.match(message(await send("0.08 test")).text,/Groceries/u);
    r=await send("lent SA 1: previous");r=await click(r,"Add/edit note");r=await send("/value changed");assert.match(message(r).text,/Replacement note: changed/u);await click(r,"Save");
    assert.match(message(await send("/ai")).text,/10 remaining/u);assert.equal(calls,0);
    r=await send("/ai I spent 250 on lunch");assert.equal(calls,1);assert.match(message(r).text,/9 remaining/u);assert.match(message(await click(r,"Cancel")).text,/9 remaining/u);await click(r,"Save");
    assert.equal(await count("expenses"),4);assert.match(message(await send("/quota")).text,/1\/10 used/u);
    assert.match(message(await send("/ai I spent 250 on lunch again")).text,/Wait 15 seconds/u);assert.equal(calls,1);
    await db.exec("reset role");await db.query("insert into public.ai_requests(owner_id,source_key,quota_date,requested_at) select $1,'quota-test-'||n,(clock_timestamp() at time zone 'America/Los_Angeles')::date,clock_timestamp()-interval '1 hour' from generate_series(1,9) n",[owner]);await db.exec("set role service_role");
    assert.match(message(await send("/ai I spent 250 on lunch again")).text,/Daily AI quota reached/u);assert.equal(calls,1);
    assert.match(message(await send("0.09 auto")).text,/Saved ✓/u);assert.equal(calls,1);
    const before=await count("expenses");const concurrent={update_id:++seq,message:{message_id:seq,date:1795932000,from:{id:42},chat:{id:42,type:"private"},text:"0.11 bread"}};
    const together=await Promise.all([engine.handle(concurrent),engine.handle(concurrent)]);assert.deepEqual(together[0],together[1]);assert.equal(await count("expenses"),before+1);
    r=await send("900 dinner split");r=await click(r,"percent");assert.match(message(r).text,/percent Me 50%/u);
    r=await send("0.12 legacy: keep note");
    const personalState=await store.rpc<{total:number;entries:{id:string;version:number}[]}>("phase25_history",{p_owner:owner,p_search:"legacy"});
    const old=personalState.entries[0];r=await send(`/edit ${old.id} ${old.version} 2026-11-29 0.13 legacy | Synthetic custom`);assert.match(message(r).text,/keep note/u);assert.match(message(r).text,/Synthetic custom/u);
    r=await send(`/undo ${old.id} ${old.version+1}`);assert.match(message(r).text,/Saved/u);
    r=await send("0.14 field coverage");
    for(const [field,input,expected]of [["Description","corrected description","corrected description"],["Date","2026-11-28","2026-11-28"]]){
      r=await click(r,"Edit 1");r=await click(r,field);r=await send("/value "+input);r=await click(r,"Save");assert.ok(message(r).text.includes(expected));
    }
    r=await send("lent SA 0.01");
    const directory=await store.rpc<{items:{id:string}[]}>("phase25_directory",{p_owner:owner,p_kind:"people",p_query:"SA"});
    await store.rpc("phase25_mutate",{p_owner:owner,p_source:"competing-loan",p_action:"lend",p_payload:{date:"2026-11-29",person:directory.items[0].id,amount:"1",description:"Competing synthetic loan"}});
    const events=await count("phase2_events");assert.match(message(await click(r,"Save")).text,/changed/u);assert.equal(await count("phase2_events"),events);
    assert.match(message(await send("/month")).text,/Daily average/u);assert.match(message(await send("/last")).text,/Recent/u);
  }finally{await db.close();}
});
test("durable batch outbox validates all destinations and tolerates an expired callback acknowledgment",async()=>{
  const methods:string[]=[];
  const request:typeof fetch=async(url)=>{methods.push(String(url).split("/").pop()!);return new Response(JSON.stringify({ok:methods.length>1}),{status:methods.length===1?400:200});};
  const reply={method:"batch",replies:[{method:"answerCallbackQuery",callback_query_id:"expired"},{method:"sendMessage",chat_id:42,text:"Saved"}]};
  assert.deepEqual(await deliverOutbox(reply,{chat:"42",token:"synthetic"},request),{result:"ok"});assert.deepEqual(methods,["answerCallbackQuery","sendMessage"]);
  assert.deepEqual(await deliverOutbox({...reply,replies:[...reply.replies,{method:"sendMessage",chat_id:99,text:"wrong"}]},{chat:"42",token:"synthetic"},request),{result:"failed"});assert.equal(methods.length,2);
});
