// Disposable in-memory rehearsal only. Never connects to or restores production.
import {readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {isolatedDatabase} from '../tests/helpers/isolated-db.ts';
import {restoreLogical} from '../src/server/exports/restore.ts';
import {decryptBackup} from '../src/server/exports/encryption.ts';
import {verifyBundle,validateSnapshot,canonical,recoveryTables} from '../src/domain/recovery.ts';
import {cleanupSQL} from './phase26-cleanup-sql.mjs';

const folder='private/phase26/release';
let stage='load encrypted evidence',db;
const ensure=(condition)=>{if(!condition)throw Error('Safety condition failed');};
try{
 const scriptBytes=await readFile(new URL(import.meta.url)),hash=bytes=>createHash('sha256').update(bytes).digest('hex');
 const scriptSHA256=hash(scriptBytes),journalBytes=await readFile(join(folder,'hosted-journal.json')),journalSHA256=hash(journalBytes);
 const moduleBytes=await readFile(new URL('./phase26-cleanup-sql.mjs',import.meta.url)),moduleSHA256=hash(moduleBytes);
 const key=await readFile(join(process.env.LOCALAPPDATA,'ExpenseTrackerRecoveryKeys','20261201T175600Z','archive.key'));
 const pointer=JSON.parse(await readFile(join(folder,'hosted-current-evidence.json'),'utf8'));
 ensure(/^hosted-current-\d+\.enc$/u.test(pointer.file));
 const cipher=await readFile(join(folder,pointer.file));
 const bundle=verifyBundle(JSON.parse(decryptBackup(cipher,key))),current=bundle.snapshot,owner=current.owner_id;
 const baseline=validateSnapshot(JSON.parse(decryptBackup(await readFile(join(folder,'hosted-baseline.enc')),key)),owner);
 const reviewCipher=await readFile(join(folder,'hosted-cleanup-reviews.enc')),reviews=JSON.parse(decryptBackup(reviewCipher,key));
 // Current approved cleanup has no pending test reviews. Fail closed if that changes.
 ensure(Array.isArray(reviews)&&reviews.length===0);
 const journal=JSON.parse(journalBytes);
 ensure(journal.prefix==='Phase26Test20261202A');
 const people=new Set(journal.contacts.map(p=>p.id)),events=new Set(journal.records.filter(r=>r.kind!=='personal').map(r=>r.id));
 const originalEvents=new Set(baseline.tables.phase2_events.map(r=>r.id));
 const loan=journal.contacts.find(p=>p.name===journal.prefix+' Loan')?.id;
 for(const person of journal.contacts){
  ensure(!baseline.tables.people.some(r=>r.id===person.id));
  ensure(current.tables.people.some(r=>r.id===person.id&&r.display_name===person.name));
 }
 ensure(!baseline.tables.expense_groups.some(r=>r.id===journal.group.id));
 ensure(current.tables.expense_groups.some(r=>r.id===journal.group.id&&r.name===journal.group.name));
 const source=current.tables.phase2_events.filter(r=>events.has(r.id));ensure(source.length===events.size);
 const guardPayer=event=>ensure(event.payer_id==null||people.has(event.payer_id));
 let unknownPayerRejected=false;try{guardPayer({...source[0],payer_id:randomUUID()});}catch{unknownPayerRejected=true;}ensure(unknownPayerRejected);
 for(const event of source){
  ensure(!originalEvents.has(event.id));
  const recorded=journal.records.find(r=>r.id===event.id);ensure(recorded.kind===event.kind&&recorded.description===event.description);
  const allocations=current.tables.phase2_settlements.filter(s=>s.event_id===event.id);
  if(!event.description.startsWith(journal.prefix)){
   // The owner's renamed receipt is identified by its exact synthetic graph.
   ensure(event.id==='62a6b090-ed8b-4141-b058-7ae26c0055af'&&event.kind==='receive'&&event.amount_paise==='75');
   ensure(allocations.length===1);
   const obligation=current.tables.phase2_obligations.find(o=>o.id===allocations[0].obligation_id);
   ensure(obligation?.person_id===loan&&obligation.event_id==='aeac2123-4649-4c10-8a4c-8a520ca72de7');
  }
  guardPayer(event);
  ensure(event.group_id==null||event.group_id===journal.group.id);
 }
 for(const share of current.tables.phase2_shares)if(events.has(share.event_id))ensure(share.person_id==null||people.has(share.person_id));
 for(const obligation of current.tables.phase2_obligations){
  if(events.has(obligation.event_id))ensure(people.has(obligation.person_id));
  if(people.has(obligation.person_id))ensure(events.has(obligation.event_id));
 }
 for(const settlement of current.tables.phase2_settlements){
  const obligation=current.tables.phase2_obligations.find(o=>o.id===settlement.obligation_id);ensure(obligation);
  if(events.has(settlement.event_id)||events.has(obligation.event_id))ensure(events.has(settlement.event_id)&&events.has(obligation.event_id));
 }
 // No unknown financial activity may be hidden by archiving test metadata.
 for(const event of current.tables.phase2_events)if(event.group_id===journal.group.id||people.has(event.payer_id))ensure(events.has(event.id));
 for(const member of current.tables.expense_group_members)if(member.group_id===journal.group.id||people.has(member.person_id))ensure(member.group_id===journal.group.id&&people.has(member.person_id));
 for(const share of current.tables.phase2_shares)if(people.has(share.person_id))ensure(events.has(share.event_id));
 const personal=journal.records.filter(r=>r.kind==='personal');
 for(const revision of current.tables.expense_revisions)if(revision.description?.startsWith(journal.prefix))ensure(personal.some(p=>p.id===revision.expense_id));
 for(const row of personal){
  ensure(!baseline.tables.expenses.some(r=>r.id===row.id));
  const expense=current.tables.expenses.find(r=>r.id===row.id);ensure(expense);
  const revision=current.tables.expense_revisions.find(r=>r.expense_id===row.id&&r.version===expense.current_version);
  ensure(revision?.action==='void'); // Already reversed through the real UI; never rewrite it.
 }
 const ordered=[...source.filter(e=>['receive','repay','net'].includes(e.kind)),...source.filter(e=>!['receive','repay','net'].includes(e.kind))].map(e=>e.id);
 const body=cleanupSQL(owner,journal,ordered,reviews),bodySHA256=hash(body);
 stage='restore isolated PGlite';db=await isolatedDatabase();await restoreLogical(db,bundle);
 async function snapshot(){return validateSnapshot((await db.query('select public.phase25_recovery_snapshot($1) as data',[owner])).rows[0].data,owner);}
 async function authenticate(){await db.exec('set local role authenticated');await db.query("select set_config('request.jwt.claim.sub',$1,true)",[owner]);}
 async function cleanup(failAfterFirst=false){
  await db.query("select pg_advisory_xact_lock(hashtextextended('phase25:'||$1,0)),pg_advisory_xact_lock(hashtextextended('phase2:'||$1,0))",[owner]);
  await db.query('select id from public.people where owner_id=$1 and id=any($2::uuid[]) order by id for update',[owner,'{'+[...people].join(',')+'}']);
  await db.query('select id from public.expense_groups where owner_id=$1 and id=$2 for update',[owner,journal.group.id]);
  await authenticate();
  if(failAfterFirst){await db.query("select public.phase25_mutate($1,$2,'void',jsonb_build_object('id',$3::uuid))",[owner,'phase26-cleanup:'+ordered[0],ordered[0]]);throw Error('Deliberate isolated rollback');}
  await db.exec(body);
 }
 const digest=s=>canonical(s.tables);
 stage='authorization regression';await db.query("select set_config('request.jwt.claim.sub',$1,false)",[owner]);const before=await snapshot();
 await db.exec('begin');await authenticate();
 let refused=false;try{await db.query("select public.phase25_mutate($1,$2,'void',jsonb_build_object('id',$3::uuid))",[randomUUID(),'forbidden-cleanup',ordered[0]]);}catch{refused=true;}finally{await db.exec('rollback');}
 ensure(refused&&digest(await snapshot())===digest(before));
 stage='restricted metadata lock regression';await db.exec('begin');await authenticate();let groupLockDenied=false;
 try{await db.query('select id from public.expense_groups where id=$1 for update',[journal.group.id]);}catch(error){groupLockDenied=error.code==='42501';}finally{await db.exec('rollback');}
 ensure(groupLockDenied&&digest(await snapshot())===digest(before));
 stage='rollback rehearsal';await db.exec('begin');let failed=false;try{await cleanup(true);}catch{failed=true;}finally{await db.exec('rollback');}
 ensure(failed&&digest(await snapshot())===digest(before));
 stage='canonical reversal rehearsal';await db.exec('begin');try{await cleanup();await db.exec('commit');}catch(error){await db.exec('rollback');throw error;}
 const after=await snapshot();
 for(const table of recoveryTables){
  const rows=new Set(after.tables[table].map(canonical));
  for(const row of baseline.tables[table])ensure(rows.has(canonical(row)));
  for(const row of current.tables[table]){
   if(table==='people'&&people.has(row.id)||table==='expense_groups'&&row.id===journal.group.id)continue;
   ensure(rows.has(canonical(row)));
  }
 }
 ensure([...events].every(id=>after.tables.phase2_voids.some(r=>r.event_id===id)));
 ensure(after.tables.people.filter(r=>people.has(r.id)).every(r=>r.archived_at!==null));
 ensure(after.tables.expense_groups.find(r=>r.id===journal.group.id)?.archived_at!=null);
 ensure(after.tables.expense_categories.find(r=>r.id===journal.category.id)?.archived_at!=null);
 ensure(!after.tables.category_learning.some(r=>r.description_key?.startsWith(journal.prefix.toLowerCase())));
 stage='idempotent replay';const post=digest(after);await db.exec('begin');await cleanup();await db.exec('commit');ensure(digest(await snapshot())===post);
 ensure(hash(await readFile(new URL(import.meta.url)))===scriptSHA256);
 ensure(hash(await readFile(join(folder,'hosted-journal.json')))===journalSHA256);
 ensure(hash(await readFile(join(folder,pointer.file)))===hash(cipher));
 ensure(JSON.parse(await readFile(join(folder,'hosted-current-evidence.json'),'utf8')).file===pointer.file);
 ensure(hash(await readFile(new URL('./phase26-cleanup-sql.mjs',import.meta.url)))===moduleSHA256);
 ensure(hash(await readFile(join(folder,'hosted-cleanup-reviews.enc')))===hash(reviewCipher));
 await writeFile(join(folder,'hosted-cleanup-body.sql'),body,{mode:0o600});
 await writeFile(join(folder,'hosted-cleanup-rehearsal.json'),JSON.stringify({checkedAt:new Date().toISOString(),scope:'DISPOSABLE IN-MEMORY ONLY; no production connection',scriptSHA256,moduleSHA256,bodySHA256,reviewCipherSHA256:hash(reviewCipher),captureFile:pointer.file,captureSHA256:hash(cipher),journalSHA256,expectedTablesSHA256:hash(canonical(current.tables)),checks:{loadedInputsUnchanged:true,unauthorizedRejected:true,unknownPayerRejected:true,rollbackExact:true,allOriginalRowsExact:true,allUnrelatedCurrentRowsExact:true,settlementsBeforeSources:true,canonicalVoids:events.size,archivedContacts:people.size,archivedGroups:1,idempotentReplay:true,quotasReplayAuditPreserved:true,reconciled:true},pending:'The exact guarded cleanup body is rehearsed, not yet applied. Fail closed on changed inputs/production tables/pending test reviews; no creation, hard deletion or quota change.'},null,2));
 console.log('PASS isolated restore, authorization, exact rollback, canonical settlement/source reversals, zero test balances, metadata archive, original/quota/replay preservation and idempotent replay. No production writes.');
}catch{console.error('Isolated cleanup rehearsal failed safely at '+stage+'. No rows, SQL payloads, credentials or assertion diffs logged.');process.exitCode=1;}
finally{if(db)await db.close();}
