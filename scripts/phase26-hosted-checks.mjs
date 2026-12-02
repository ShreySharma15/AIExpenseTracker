// Local assertions over the read-only synthetic inventory; no production writes.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {decryptBackup} from '../src/server/exports/encryption.ts';
const folder='private/phase26/release',journal=JSON.parse(await readFile(join(folder,'hosted-journal.json'),'utf8')),data=JSON.parse(await readFile(join(folder,'hosted-inventory.json'),'utf8'));
const key=await readFile(join(process.env.LOCALAPPDATA,'ExpenseTrackerRecoveryKeys','20261201T175600Z','archive.key'));
const baseline=JSON.parse(decryptBackup(await readFile(join(folder,'hosted-baseline.enc')),key)),originals=new Set(baseline.tables.phase2_events.map(e=>e.id));
const knownPeople=new Set(journal.contacts.map(p=>p.id)),loan=journal.contacts.find(p=>p.name===journal.prefix+' Loan').id;
function requireInventory(inventory){
 assert.equal(new Set(inventory.events.map(e=>e.id)).size,inventory.events.length,'Duplicate inventory IDs');
 for(const record of journal.records.filter(r=>r.kind!=='personal'))assert.ok(inventory.events.some(e=>e.id===record.id&&e.kind===record.kind),'Missing expected synthetic record');
 assert.equal(inventory.events.filter(e=>e.kind==='shared').length,4,'All four split cases required');
 assert.equal(inventory.events.filter(e=>e.id==='62a6b090-ed8b-4141-b058-7ae26c0055af').length,1,'Manual repayment must be present exactly once');
 assert.ok(inventory.loanOpen.length>=3,'Expected synthetic loan obligations missing');
}
requireInventory(data);
// Negative evidence regressions: empty and omitted-repayment inventories fail closed.
assert.throws(()=>requireInventory({...data,events:[]}));
assert.throws(()=>requireInventory({...data,events:data.events.filter(e=>e.id!=='62a6b090-ed8b-4141-b058-7ae26c0055af')}));
for(const person of journal.contacts){
 assert.ok(!baseline.tables.people.some(p=>p.id===person.id),'Test metadata overlaps original baseline');
 const actual=data.metadata.people.find(p=>p.id===person.id);assert.equal(actual?.name,person.name);
 if(person.alias)assert.ok(actual.aliases.some(a=>a.toLowerCase()===person.alias.toLowerCase()));
}
assert.ok(!baseline.tables.expense_groups.some(g=>g.id===journal.group.id));
assert.equal(data.metadata.group?.id,journal.group.id);assert.equal(data.metadata.group?.name,journal.group.name);
assert.ok(!baseline.tables.expense_categories.some(c=>c.id==='13ac8e3b-4860-4c36-b624-623c5b21461d'));
assert.equal(data.metadata.category?.id,'13ac8e3b-4860-4c36-b624-623c5b21461d');assert.equal(data.metadata.category?.name,journal.prefix+' Category');assert.equal(data.metadata.category?.archived,true);
for(const event of data.events){
 assert.ok(!originals.has(event.id),'Original record must never be adopted into cleanup');
 assert.ok(event.shares.every(s=>s.person===null||knownPeople.has(s.person)));
 assert.ok([...event.obligations,...event.allocations].every(o=>knownPeople.has(o.person)),'Unexpected counterparty');
 if(event.kind==='shared'){
  const expected=journal.records.find(r=>r.id===event.id);assert.ok(expected?.expectedShares);
  assert.deepEqual(event.shares.map(s=>s.paise),expected.expectedShares);
  assert.equal(event.shares.reduce((a,s)=>a+BigInt(s.paise),0n),BigInt(event.amount_paise));
  assert.equal(event.personal_paise,event.shares.find(s=>s.person===null).paise);
  assert.equal(BigInt(event.cash_paise),expected.payer==='Alex'?0n:-BigInt(event.amount_paise));
 }
 if(!event.description.startsWith(journal.prefix)){
  assert.equal(event.description.toLowerCase(),'repayment');assert.equal(event.kind,'receive');assert.equal(event.amount_paise,'75');
  assert.equal(event.allocations.length,1);assert.equal(event.allocations[0].person,loan);
  assert.equal(event.allocations[0].source,journal.records.find(r=>r.kind==='lend').id);
 }
 if(!journal.records.some(r=>r.id===event.id))journal.records.push({id:event.id,kind:event.kind,description:event.description,provenance:event.description.startsWith(journal.prefix)?'unique test prefix and synthetic counterparties':'owner-confirmed Repayment; new75paise allocation solely to known synthetic loan'});
}
assert.equal(data.reconciled,true);
const settled=data.loanOpen.every(o=>BigInt(o.remaining)===0n),net=data.events.some(e=>e.kind==='net'&&!e.voided);
journal.category={...data.metadata.category};
await writeFile(join(folder,'hosted-journal.json'),JSON.stringify(journal,null,2));
const csv=await readFile('C:/Users/dscom/Downloads/stash-filtered-report.csv','utf8');
const rows=csv.replace(/^\ufeff/u,'').trim().split(/\r?\n/u).map(line=>[...line.matchAll(/"((?:[^"]|"")*)"(?:,|$)/gu)].map(m=>m[1].replaceAll('""','"')));
assert.equal(rows.length,4);assert.equal(rows[0][1],'record_type');assert.deepEqual(rows.slice(1).map(r=>r[1]),['total','day','category']);
for(const row of rows.slice(1))assert.equal(row[3],'109');assert.equal(rows[1][4],'302');assert.equal(rows[1][5],'0');
await writeFile(join(folder,'hosted-financial-checks.json'),JSON.stringify({checkedAt:new Date().toISOString(),allSharesExact:true,allCounterpartiesSynthetic:true,manualRepaymentSafelyIdentified:true,loanContactSettled:settled,hostedNetSaved:net,filteredCSVReconciled:true,events:data.events.length},null,2));
console.log(JSON.stringify({allSharesExact:true,manualRepaymentVerified:true,loanContactSettled:settled,netStillPending:!net,filteredCSVReconciled:true,syntheticEvents:data.events.length}));
