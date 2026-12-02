import assert from 'node:assert/strict';
import test from 'node:test';
import {telegramFixture} from './helpers/telegram-fixture.ts';
type Fixture=Awaited<ReturnType<typeof telegramFixture>>;
type Reply=Awaited<ReturnType<Fixture['send']>>;
const buttons=(f:Fixture,r:Reply)=>f.messages(r).flatMap(m=>m.reply_markup?.inline_keyboard.flat()??[]);
const choose=(f:Fixture,r:Reply,pattern:RegExp)=>{const b=buttons(f,r).find(b=>pattern.test(b.text));assert.ok(b,'Expected '+pattern+' in '+f.text(r));return f.click(r,b.text);};
const count=async(f:Fixture)=>(await f.admin<{n:number}>('select count(*)::int n from public.phase2_events')).rows[0].n;
async function setup(f:Fixture,name='Yash'){
 await f.click(await f.send('/people add '+name),'Save');
 const person=(await f.rpc<{items:{id:string}[]}>('phase25_directory',{p_kind:'people',p_query:name})).items[0].id;
 return person;
}

test('Telegram explicit allocation buttons select full/partial/multiple debts, edit safely, save once and Undo with zero AI',async()=>{
 const f=await telegramFixture();try{
  const person=await setup(f);await f.click(await f.send('/groups add W103 | Yash'),'Save');
  const group=(await f.rpc<{items:{id:string}[]}>('phase25_directory',{p_kind:'groups',p_query:'W103'})).items[0].id;
  for(const [key,amount,description]of [['exact','30000','Loan exact match'],['travel','10000','Travel advance']])await f.rpc('phase25_mutate',{p_source:key,p_action:'lend',p_payload:{person,date:'2026-11-29',amount,description}});
  await f.rpc('phase25_mutate',{p_source:'shared',p_action:'shared',p_payload:{date:'2026-11-29',amount:'3200',description:'Household supplies',category:'Food',payer:null,group,method:'equal',shares:[{person_id:null},{person_id:person}]}});
  const baseline=await count(f);let r=await f.send('Yash paid me 300');
  assert.match(f.text(r),/Loan exact match/u);assert.match(f.text(r),/Household supplies/u);assert.match(f.text(r),/W103/u);assert.match(f.text(r),/exact amount match \(choose explicitly\)/u);assert.doesNotMatch(f.text(r),/ref [a-f0-9]|[a-f0-9]{8}-[a-f0-9]{4}-/u);assert.equal(await count(f),baseline);
  r=await choose(f,r,/Loan exact match/u);const full=r;r=await f.click(r,'Full ₹300.00');
  const replay=await f.click(full,'Full ₹300.00');assert.deepEqual(buttons(f,replay),buttons(f,r));
  assert.match(f.text(r),/Remaining to allocate: ₹0.00/u);r=await f.click(r,'Review repayment');
  assert.match(f.text(r),/Personal spending: ₹0.00/u);assert.match(f.text(r),/Cash movement: ₹300.00/u);assert.equal(await count(f),baseline);
  const originalReview=r;r=await f.click(r,'Edit allocations');assert.doesNotMatch(f.text(await f.click(originalReview,'Save')),/Saved ✓/u);assert.equal(await count(f),baseline);
  r=await choose(f,r,/Loan exact match/u);r=await f.click(r,'Enter partial amount');assert.match(f.text(r),/No numbered reference is needed/u);
  assert.match(f.text(await f.send('/value 301')),/exceeds/u);r=await f.send('/value 100');assert.match(f.text(r),/Remaining to allocate: ₹200.00/u);
  r=await choose(f,r,/Travel advance/u);r=await f.click(r,'Full ₹100.00');r=await choose(f,r,/Household supplies/u);r=await f.click(r,'Full ₹16.00');
  r=await choose(f,r,/Loan exact match/u);r=await f.click(r,'Allocate remaining ₹184.00');r=await f.click(r,'Review repayment');
  assert.match(f.text(r),/₹184.00/u);assert.match(f.text(r),/₹416.00 → ₹116.00/u);
  const concurrent=await Promise.all([f.click(r,'Save'),f.click(r,'Save')]);assert.ok(concurrent.every(r=>/Saved ✓/u.test(f.text(r))));assert.equal(await count(f),baseline+1);
  const saved=concurrent[0];const repayments=await f.admin<{n:number;sum:string}>('select count(*)::int n,sum(paise)::text sum from public.phase2_settlements');assert.deepEqual(repayments.rows[0],{n:3,sum:'30000'});
  const undo=await f.click(saved,'Undo 1');await f.click(undo,'Save');
  const balance=(await f.rpc<{items:{receivable_paise:string}[]}>('phase25_directory',{p_kind:'people',p_query:'Yash'})).items[0];assert.equal(balance.receivable_paise,'41600');assert.equal(f.aiCalls(),0);
 }finally{await f.close();}
});

test('allocation expiry, forged identity, changed source/group/balance and paused features cannot post stale payments; value fallback remains',async()=>{
 const f=await telegramFixture();try{
  const person=await setup(f);await f.click(await f.send('/groups add W103 | Yash'),'Save');const group=(await f.rpc<{items:{id:string}[]}>('phase25_directory',{p_kind:'groups',p_query:'W103'})).items[0].id;
  const shared=await f.rpc<{id:string}>('phase25_mutate',{p_source:'s',p_action:'shared',p_payload:{date:'2026-11-29',description:'Shared source',amount:'1000',category:'Food',payer:null,group,method:'equal',shares:[{person_id:null},{person_id:person}]}});
  await f.rpc('phase25_mutate',{p_source:'l',p_action:'lend',p_payload:{date:'2026-11-29',description:'Loan source',amount:'1000',person}});
  const baseline=await count(f);let r=await f.send('Yash paid me 1');
  const data=buttons(f,r)[0].callback_data;
  assert.equal(await f.engine.handle({update_id:9000,callback_query:{id:'forged',from:{id:99},data,message:{chat:{id:42,type:'private'}}}}),null);
  f.config.phase2=false;assert.match(f.text(await f.click(r,buttons(f,r)[0].text)),/paused/u);await f.send('/cancel');f.config.phase2=true;
  const review=async()=>{
   await f.send('Yash paid me 1');const state=await f.rpc<{state:{payload:{debts:{event_id:string}[]}}}>('phase25_input_value',{p_source:'inspect',p_op:'get'});
   return f.send('/value '+(state.state.payload.debts.findIndex(d=>d.event_id===shared.id)+1)+'=1');
  };
  r=await review();await f.admin("update public.expense_groups set name='Renamed group' where id=$1",[group]);assert.doesNotMatch(f.text(await f.click(r,'Save')),/Saved ✓/u);await f.send('/cancel');
  r=await review();await f.rpc('phase25_mutate',{p_source:'meta',p_action:'shared_metadata',p_payload:{id:shared.id,version:1,patch:{description:'Changed shared source'}}});assert.doesNotMatch(f.text(await f.click(r,'Save')),/Saved ✓/u);await f.send('/cancel');
  r=await review();await f.rpc('phase25_mutate',{p_source:'competing',p_action:'lend',p_payload:{date:'2026-11-29',description:'Competing loan',amount:'1',person}});assert.doesNotMatch(f.text(await f.click(r,'Save')),/Saved ✓/u);await f.send('/cancel');
  assert.equal(await count(f),baseline+1);
  r=await f.send('Yash paid me 1');const state=await f.rpc<{state:{flow_token:string}}>('phase25_input_value',{p_source:'expiry',p_op:'get'});
  await f.admin("update public.phase25_actions set expires_at=clock_timestamp()-interval '1 minute' where id=$1",[state.state.flow_token]);
  assert.doesNotMatch(f.text(await f.click(r,buttons(f,r)[0].text)),/Saved ✓/u);await f.send('/cancel');assert.equal(await count(f),baseline+1);assert.equal(f.aiCalls(),0);
 }finally{await f.close();}
});

test('twenty long-source obligations remain paginated and reviewable with exact large paise and a 500-character note',async()=>{
 const f=await telegramFixture();try{
  const name='P'.repeat(80),person=await setup(f,name),groupName='🧪'.repeat(80);await f.click(await f.send('/groups add '+groupName+' | '+name),'Save');
  const group=(await f.rpc<{items:{id:string}[]}>('phase25_directory',{p_kind:'groups',p_query:groupName})).items[0].id;
  for(let i=0;i<20;i++){const prefix='Long item '+i+' ';await f.rpc('phase25_mutate',{p_source:'long-'+i,p_action:'shared',p_payload:{date:'2026-11-29',description:prefix+'🧪'.repeat(200-prefix.length),amount:'999999999999',category:'Food',payer:null,group,method:'exact',shares:[{person_id:null,value:'0'},{person_id:person,value:'999999999999'}]}});}
  let r=await f.send(name+' paid me 9999999999.80: '+'🌱'.repeat(500));assert.match(f.text(r),new RegExp(groupName,'u'));
  for(let i=0;i<20;i++){
   if(i&&i%5===0)r=await f.click(r,'More obligations');r=await choose(f,r,new RegExp('^'+(i+1)+'\\.','u'));
   r=await f.click(r,'Enter partial amount');r=await f.send('/value 499999999.99');assert.ok(f.messages(r).every(m=>m.text.length<=4000),'Page remains bounded including Unicode');
  }
  assert.match(f.text(r),/Remaining to allocate: ₹0.00/u);r=await f.click(r,'Review repayment');
  assert.ok(buttons(f,r).some(b=>b.text==='Save'),f.text(r));assert.ok(f.messages(r).every(m=>m.text.length<=4000));assert.match(f.text(r),/Personal spending: ₹0.00/u);
  r=await f.click(r,'Add/edit note');
  assert.ok((await f.admin<{bytes:number}>('select octet_length(state::text)::int bytes from public.phase25_input')).rows[0].bytes<512);
  r=await f.send('/value '+'z'.repeat(500));assert.ok(buttons(f,r).some(b=>b.text==='Save'),f.text(r));assert.ok(f.text(r).includes('z'.repeat(500)));assert.ok(!f.text(r).includes('🌱'.repeat(500)));
  await f.click(r,'Cancel');assert.equal(await count(f),20);assert.equal(f.aiCalls(),0);
 }finally{await f.close();}
});
