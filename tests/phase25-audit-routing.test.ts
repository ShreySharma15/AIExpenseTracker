import assert from 'node:assert/strict';
import {test} from 'node:test';
import {telegramFixture} from './helpers/telegram-fixture.ts';

test('A02 actual routing accepts quoted note batches and /add, rejects malformed and mixed financial batches atomically',async()=>{
  const f=await telegramFixture();try{
    for(const input of ['200 groceries: "bread; milk"; 80 auto: office','/add 201 groceries: "bread; milk"; 81 auto: office','202 groceries: "borrowed USD 9; split 50"\n82 auto: office','/add 203 groceries: "first\nsecond"\n83 auto: office'])assert.match(f.text(await f.send(input)),/Saved ✓/u,input);
    assert.equal((await f.admin<{n:number}>('select count(*)::int as n from public.expenses')).rows[0].n,8);
    for(const input of ['200 groceries: "open; 80 auto: office','/add 200 groceries: "open; 80 auto','150 lunch; lent Someone 5'])assert.doesNotMatch(f.text(await f.send(input)),/Saved ✓/u);
    assert.equal((await f.admin<{n:number}>('select count(*)::int as n from public.expenses')).rows[0].n,8);assert.equal(f.aiCalls(),0);
  }finally{await f.close();}
});
test('A04 actual financial routing rejects foreign currencies before drafts or contacts but preserves currency words inside notes',async()=>{
  const f=await telegramFixture();try{
    for(const input of ['900 USD dinner split Me, Test','900 € dinner split Me, Test','Test paid 900 GBP dinner split me, Test','900 EUR dinner, me 300, Test 600','lent USD Test 500','borrowed 500 from EUR Test','repaid £Test 100','Test USD returned 200','/add 10 USD lunch','10 ₹$ lunch'])assert.match(f.text(await f.send(input)),/Only INR/u,input);
    assert.equal((await f.admin<{n:number}>('select count(*)::int as n from public.phase25_actions')).rows[0].n,0);
    assert.equal((await f.admin<{n:number}>('select count(*)::int as n from public.people')).rows[0].n,0);
    assert.match(f.text(await f.send('0.05 tea: USD $ EUR € are literal notes')),/Saved ✓/u);
    let r=await f.send('/people add Test');await f.click(r,'Save');
    r=await f.send('1 dinner split Me, Test: USD $ note');assert.match(f.text(r),/USD \$ note/u);await f.click(r,'Cancel');assert.equal(f.aiCalls(),0);
  }finally{await f.close();}
});
test('A05 actual pending management, finance and control callbacks respect both feature flags and allow safe cancellation',async()=>{
  const f=await telegramFixture();try{
    let r=await f.send('/people add Pause test');f.config.phase2=false;assert.match(f.text(await f.click(r,'Save')),/paused/u);await f.click(r,'Cancel');
    f.config.phase2=true;r=await f.send('/people add Pause test');await f.click(r,'Save');
    const actions:[string,Record<string,unknown>][]=[['person_edit',{name:'Changed'}],['person_archive',{}],['alias_add',{name:'Alias'}],['alias_remove',{}],['group',{name:'Group',members:[]}],['group_archive',{}],['lend',{}],['borrow',{}],['receive',{}],['repay',{}],['net',{}],['shared',{}],['void',{}],['note',{}]];
    for(const [action,payload] of actions){
      const row=await f.rpc<{token:string}>('phase25_stage',{p_source:'pause-'+action,p_action:action,p_payload:payload,p_preview:'Synthetic review'});
      const response={method:'sendMessage' as const,chat_id:'42',text:'Review',link_preview_options:{is_disabled:true as const},reply_markup:{inline_keyboard:[[{text:'Save',callback_data:'v25:'+row.token.replaceAll('-','')+':save'},{text:'Cancel',callback_data:'v25:'+row.token.replaceAll('-','')+':cancel'}]]}};
      f.config.phase2=false;assert.match(f.text(await f.click(response,'Save')),/paused/u,action);await f.click(response,'Cancel');f.config.phase2=true;
    }
    r=await f.send('/categories add Pause category');f.config.enabled=false;assert.match(f.text(await f.click(r,'Save')),/paused/u);await f.click(r,'Cancel');f.config.enabled=true;
    r=await f.send('1 meal split Me, Pause test');await f.click(r,'Save');const recent=await f.send('/last meal');
    f.config.phase2=false;assert.match(f.text(await f.click(recent,'Edit 1')),/paused/u);assert.match(f.text(await f.click(recent,'Undo 1')),/paused/u);
    assert.match(f.text(await f.send('0.05 personal while shared paused')),/Saved ✓/u);
    r=await f.send('/categories add Allowed while Phase Two paused');assert.match(f.text(await f.click(r,'Save')),/Saved/u);
    f.config.enabled=false;assert.equal(await f.send('0.05 paused enhanced'),null);f.config.enabled=true;
    assert.equal((await f.admin<{n:number}>('select count(*)::int as n from public.people')).rows[0].n,1);
    assert.equal((await f.admin<{n:number}>('select count(*)::int as n from public.phase2_events')).rows[0].n,1);
  }finally{await f.close();}
});
test('A06 duplicate reviews include original and incoming details/notes, including batch positions and null metadata',async()=>{
  const f=await telegramFixture();try{
    await f.send('0.05 tea: original duplicate note');let r=await f.send('0.05 tea: changed duplicate note');
    assert.match(f.text(r),/original duplicate note/u);assert.match(f.text(r),/changed duplicate note/u);assert.match(f.text(r),/₹0.05 — tea/u);assert.match(f.text(r),/Food · 2026-11-29/u);assert.doesNotMatch(f.text(r),/[a-f0-9]{8}-[a-f0-9]{4}-/u);
    await f.click(r,'Save anyway');await f.click(r,'Save anyway');
    r=await f.send('0.06 auto; 0.06 auto: second');assert.match(f.text(r),/batch entry 1/u);assert.match(f.text(r),/Existing note: \(empty\)/u);assert.match(f.text(r),/second/u);await f.click(r,'Cancel');
    assert.equal((await f.admin<{n:number}>('select count(*)::int as n from public.expenses')).rows[0].n,2);
    const labels=['alpha','beta','gamma','delta','epsilon','zeta','eta','theta','iota','kappa','lambda','mu'];
    const items=labels.map(label=>({occurred_on:'2026-11-29',paise:'9',description:'large '+label,category:'Food',note:('old '+label+':').padEnd(500,'x')}));
    await f.rpc('add_expenses',{p_source:'large-existing',p_items:items});
    r=await f.send(labels.map(label=>'0.09 large '+label+', Food').join('; '));assert.equal(r?.method,'batch');assert.ok(f.messages(r).length<=7);
    for(const item of items)assert.ok(f.text(r).includes(item.note),'Existing long note retained in a bounded message');
    await f.click(r,'Cancel');assert.equal((await f.admin<{n:number}>('select count(*)::int as n from public.expenses')).rows[0].n,14);
  }finally{await f.close();}
});
