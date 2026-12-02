import assert from 'node:assert/strict';
import test from 'node:test';
import {telegramFixture} from './helpers/telegram-fixture.ts';
import {parseFinancialIntent25} from '../src/domain/phase25-intents.ts';
import {parsePersonalInput} from '../src/domain/expense-parser.ts';
import {Telegram25,StoreError25,type Store25} from '../src/server/telegram/phase25-engine.ts';
type Fixture=Awaited<ReturnType<typeof telegramFixture>>;type Reply=Awaited<ReturnType<Fixture['send']>>;
const labels=(f:Fixture,r:Reply)=>f.messages(r).flatMap(m=>m.reply_markup?.inline_keyboard.flat().map(b=>b.text)??[]);
const choose=(f:Fixture,r:Reply,pattern:RegExp)=>{const label=labels(f,r).find(label=>pattern.test(label));assert.ok(label,'Expected '+pattern+' in '+f.text(r));return f.click(r,label);};
const count=async(f:Fixture)=>(await f.admin<{n:number}>('select count(*)::int n from public.phase2_events')).rows[0].n;
async function person(f:Fixture,name:string){await f.click(await f.send('/people add '+name),'Save');return(await f.rpc<{items:{id:string}[]}>('phase25_directory',{p_kind:'people',p_query:name})).items[0].id;}
const loan=(f:Fixture,id:string,key:string,kind:string,amount:string)=>f.rpc('phase25_mutate',{p_source:key,p_action:kind,p_payload:{date:'2026-11-29',description:key,person:id,amount}});

test('one-sided full/custom shortcuts display every allocation, require Save, replay once, Undo, cancel and refuse zero/overpayment',async()=>{
 const f=await telegramFixture();try{
  const id=await person(f,'Yash');await loan(f,id,'Large loan','lend','30000');await loan(f,id,'Small loan','lend','11600');const baseline=await count(f);
  let r=await f.send('settle Yash');assert.deepEqual(labels(f,r),['Receive full ₹416.00','Receive custom amount','Cancel']);
  const menu=r;r=await f.click(r,'Receive full ₹416.00');assert.match(f.text(r),/Full receipt proposal/u);assert.match(f.text(r),/Large loan/u);assert.match(f.text(r),/Small loan/u);assert.match(f.text(r),/₹416.00 → ₹0.00/u);assert.match(f.text(r),/Cash movement: ₹416.00 · Personal spending: ₹0.00/u);assert.equal(await count(f),baseline);
  const review=r,saved=await f.click(r,'Save');await f.click(review,'Save');assert.equal(await count(f),baseline+1);assert.match(f.text(await f.click(menu,'Receive full ₹416.00')),/Saved ✓/u);assert.equal(await count(f),baseline+1);
  r=await f.send('settle Yash');assert.match(f.text(r),/all settled/u);assert.deepEqual(labels(f,r),[]);assert.equal(await count(f),baseline+1);
  r=await f.click(saved,'Undo 1');await f.click(r,'Save');
  r=await f.send('I paid 6 dinner split weights me 1, Yash 2');assert.match(f.text(r),/Personal share: ₹2.00 · Cash paid: ₹6.00/u);await f.click(r,'Cancel');
  r=await f.send('settle Yash');r=await f.click(r,'Receive full ₹416.00');await f.click(r,'Cancel');assert.doesNotMatch(f.text(await f.click(r,'Save')),/Saved ✓/u);assert.equal(await count(f),baseline+1);
  r=await f.send('settle Yash');r=await f.click(r,'Receive custom amount');assert.match(f.text(await f.send('417')),/exceeds the outstanding/u);assert.equal(await count(f),baseline+1);
  r=await f.send('100');assert.match(f.text(r),/Remaining to allocate: ₹100.00/u);r=await choose(f,r,/Large loan/u);r=await f.click(r,'Allocate remaining ₹100.00');r=await f.click(r,'Review repayment');await f.click(r,'Save');assert.equal(await count(f),baseline+2);
  assert.equal((await f.rpc<{items:{receivable_paise:string}[]}>('phase25_directory',{p_kind:'people',p_query:'Yash'})).items[0].receivable_paise,'31600');assert.equal(f.aiCalls(),0);
 }finally{await f.close();}
});

test('both directions remain separate, full proposals preserve opposite debt, explicit netting is cash/spending zero and natural paid aliases repay safely',async()=>{
 const f=await telegramFixture();try{
  const id=await person(f,'Yash');await loan(f,id,'Lent source','lend','50000');await loan(f,id,'Borrowed source','borrow','20000');let r=await f.send('settle Yash');
  assert.deepEqual(labels(f,r),['Receive repayment','Pay repayment','Explicitly net opposite debts','Cancel']);r=await f.click(r,'Receive repayment');r=await f.click(r,'Receive full ₹500.00');assert.match(f.text(r),/you owe ₹200.00 → ₹200.00/u);await f.click(r,'Cancel');assert.equal(await count(f),2);
  r=await f.send('settle Yash');r=await f.click(r,'Explicitly net opposite debts');r=await choose(f,r,/Lent source/u);r=await f.click(r,'Full ₹500.00');r=await choose(f,r,/Borrowed source/u);r=await f.click(r,'Full ₹200.00');assert.ok(!labels(f,r).includes('Review repayment'));
  r=await choose(f,r,/Lent source/u);r=await f.click(r,'Enter partial amount');r=await f.send('200');r=await f.click(r,'Review repayment');assert.match(f.text(r),/Cash movement: ₹0.00 · Personal spending: ₹0.00/u);
  const saved=await f.click(r,'Save');const net=(await f.admin<{cash:string;personal:string}>("select cash_paise::text cash,personal_paise::text personal from public.phase2_events where kind='net'")).rows[0];assert.deepEqual(net,{cash:'0',personal:'0'});
  r=await f.click(saved,'Undo 1');await f.click(r,'Save');
  const prisha=await person(f,'Prisha');await loan(f,prisha,'Prisha loan','borrow','25900');r=await f.send('settle Prisha');assert.deepEqual(labels(f,r),['Pay full ₹259.00','Pay custom amount','Cancel']);await f.click(r,'Cancel');
  r=await f.send('I paid Prisha 259');assert.match(f.text(r),/Cash movement: [−-]₹259.00 · Personal spending: ₹0.00/u);await f.click(r,'Save');await f.click(r,'Save');
  assert.equal((await f.admin<{n:number}>("select count(*)::int n from public.phase2_events where kind='repay'")).rows[0].n,1);
  await f.click(await f.send('/people alias Prisha | PS'),'Save');await loan(f,prisha,'Alias loan','borrow','100');r=await f.send('I paid 1 to PS');assert.match(f.text(r),/Prisha/u);await f.click(r,'Cancel');assert.equal(f.aiCalls(),0);
  const numeric=await person(f,'Prisha 2');await loan(f,numeric,'Numeric suffix loan','borrow','25900');r=await f.send('I paid 259 to Prisha 2');assert.match(f.text(r),/Prisha 2/u);assert.match(f.text(r),/Pay: ₹259.00/u);await f.click(r,'Save');
  const room=await person(f,'Room 103');await loan(f,room,'Room loan','borrow','10000');await f.click(await f.send('/people alias Room 103 | R 103'),'Save');r=await f.send('I paid ₹100 to R 103');assert.match(f.text(r),/Room 103/u);assert.match(f.text(r),/Pay: ₹100.00/u);await f.click(r,'Cancel');
  const named=await person(f,'Big split Foo, Food'),similar=await person(f,'Big split Foo');await loan(f,named,'Named recipient loan','borrow','10000');await loan(f,similar,'Similar recipient loan','borrow','10000');r=await f.send('I paid 100 to Big split Foo, Food');assert.match(f.text(r),/repay · Big split Foo, Food/u);await f.click(r,'Save');
  assert.equal((await f.rpc<{items:{payable_paise:string}[]}>('phase25_directory',{p_kind:'people',p_query:'Big split Foo, Food'})).items[0].payable_paise,'0');
  assert.equal((await f.rpc<{items:{id:string;payable_paise:string}[]}>('phase25_directory',{p_kind:'people',p_query:'Big split Foo'})).items.find(p=>p.id===similar)!.payable_paise,'10000');
  await person(f,'Rahul borrowed');r=await f.send('I paid 6 dinner split weights me 1, Rahul borrowed 2');assert.match(f.text(r),/Personal share: ₹2.00 · Cash paid: ₹6.00/u);assert.match(f.text(r),/Rahul borrowed: ₹4.00/u);await f.click(r,'Cancel');
 }finally{await f.close();}
});

test('stale full shortcuts make no payment, caps suppress invalid full choices, and paid wording cannot fall into personal spending',async()=>{
 const f=await telegramFixture();try{
  const id=await person(f,'Yash');await loan(f,id,'Base loan','lend','100');let r=await f.send('settle Yash');await loan(f,id,'Changed balance','lend','1');assert.doesNotMatch(f.text(await f.click(r,'Receive full ₹1.00')),/Saved ✓/u);await f.send('/cancel');assert.equal(await count(f),2);
  const big=await person(f,'Large balance');await loan(f,big,'Large A','lend','999999999999');await loan(f,big,'Large B','lend','999999999999');r=await f.send('settle Large balance');assert.deepEqual(labels(f,r),['Receive custom amount','Cancel']);await f.click(r,'Cancel');assert.equal(await count(f),4);
  for(const text of ['I paid Prisha 259','I paid 259 to Prisha','yesterday I paid PS 0.05: cash']){
   const parsed=parseFinancialIntent25(text,new Date('2026-11-29T06:00:00Z'));assert.ok(parsed?.status==='valid'&&parsed.value.kind==='repay');assert.equal(parsePersonalInput(text,new Date()).status,'unsupported');
  }
  for(const [text,name,amount]of [['I paid 259 to Prisha 2','Prisha 2','25900'],['yesterday I paid ₹100 to Room 103: cash','Room 103','10000'],['I paid Prisha 2 259','Prisha 2','25900']]){
    const p=parseFinancialIntent25(text,new Date('2026-11-29T06:00:00Z'));assert.ok(p?.status==='valid'&&p.value.kind==='repay');if(p?.status==='valid'&&p.value.kind==='repay'){assert.equal(p.value.person,name);assert.equal(p.value.amount,amount);}
  }
  for(const text of ['I paid 100 to Big split Foo, Food','borrowed 100 from Big split Foo, Food','balance Big split Foo, Food','settle Big split Foo, Food']){
    const p=parseFinancialIntent25(text,new Date('2026-11-29T06:00:00Z'));assert.ok(p?.status==='valid'&&p.value.kind!=='shared');assert.equal(p.value.person,'Big split Foo, Food');
  }
  for(const text of ['I paid 900 dinner split exact me 300, Rahul 400, Karan 200','I paid 600 dinner split weights me 1, Rahul 2','I paid 1000 dinner split percent me 50%, Rahul 50%','I paid 900 dinner, me 300, Rahul 400, Karan 200','I paid 6 dinner split weights me 1, Rahul borrowed 2','6 dinner split weights me 1, Rahul returned 2','6 dinner split exact me 2, Rahul paid me 4','6 dinner split exact me 2, Rahul paid 4','Paid 6 dinner, me 2, Rahul paid 4']){
    const p=parseFinancialIntent25(text,new Date('2026-11-29T06:00:00Z'));assert.ok(p?.status==='valid'&&p.value.kind==='shared',text);
  }
  for(const text of ['I paid Prisha returned 259','lent Rahul borrowed 500'])assert.equal(parseFinancialIntent25(text,new Date())?.status,'ambiguous');
  assert.equal(parsePersonalInput('10 tea: I paid Prisha 259',new Date()).status,'valid');assert.equal(f.aiCalls(),0);
 }finally{await f.close();}
});

test('lost full-proposal response recovers complete persisted description pages before exposing Save',async()=>{
 const f=await telegramFixture();try{
  const id=await person(f,'Yash'),a='Source '+('x'.repeat(180))+' ALPHA',b='Source '+('x'.repeat(180))+' BETA';
  for(const [key,description,amount]of [['lost-a',a,'100'],['lost-b',b,'200']])await f.rpc('phase25_mutate',{p_source:key,p_action:'lend',p_payload:{date:'2026-11-29',description,person:id,amount}});
  const menu=await f.send('settle Yash'),button=f.messages(menu).flatMap(m=>m.reply_markup?.inline_keyboard.flat()??[]).find(b=>b.text==='Receive full ₹3.00');assert.ok(button);
  let lose=true;const store:Store25={async rpc<T>(name:string,args:Record<string,unknown>){const result=await f.store.rpc<T>(name,args);if(lose&&name==='phase25_complete_flow'&&args.p_action==='receive'){lose=false;throw new StoreError25();}return result;}};
  const engine=new Telegram25(store,f.config),update={update_id:9001,callback_query:{id:'lost-full',from:{id:42},data:button.callback_data,message:{chat:{id:42,type:'private'}}}};
  await assert.rejects(()=>engine.handle(update),StoreError25);assert.equal(await count(f),2);
  const recovered=await engine.handle(update);assert.match(f.text(recovered),/Full receipt proposal/u);assert.ok(f.text(recovered).includes(a));assert.ok(f.text(recovered).includes(b));assert.ok(labels(f,recovered).includes('Save'));assert.deepEqual(await engine.handle(update),recovered);assert.equal(await count(f),2);
  await f.click(recovered,'Save');await f.click(recovered,'Save');assert.equal(await count(f),3);assert.equal(f.aiCalls(),0);
 }finally{await f.close();}
});
