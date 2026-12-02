// One-time guarded synthetic reversals, explicitly authorized by the owner.
// --check is read-only. --apply uses only the exact isolated-rehearsed body.
import {spawn} from 'node:child_process';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {decryptBackup} from '../src/server/exports/encryption.ts';
import {verifyBundle,validateSnapshot,canonical,recoveryTables} from '../src/domain/recovery.ts';
import {cleanupSQL} from './phase26-cleanup-sql.mjs';
const folder='private/phase26/release',mode=process.argv[2],hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const ensure=value=>{if(!value)throw Error('Cleanup safety guard');};
let stage='validate bound rehearsal',session,commitRequested=false,sqlstate='not-reported';
function sourceSession(env){
 const child=spawn(resolve('private/postgresql17/pgsql/bin/psql.exe'),['-X','-w','-qAt','-v','ON_ERROR_STOP=1','-v','VERBOSITY=sqlstate','--dbname=service=expensetracker_source'],{env,windowsHide:true,stdio:['pipe','pipe','pipe']});
 let output='',pending,closed=false;
 child.stdout.on('data',v=>{output+=v;if(output.length>64*1024*1024){child.kill();return;}if(pending&&output.includes(pending.marker)){const value=output.slice(0,output.indexOf(pending.marker)).trim();output=output.slice(output.indexOf(pending.marker)+pending.marker.length).trimStart();const done=pending;pending=null;clearTimeout(done.timer);done.resolve(value);}});
 const reject=()=>{closed=true;if(pending){clearTimeout(pending.timer);pending.reject(Error('Source connection failed'));pending=null;}};
 child.stderr.on('data',value=>{const match=/\b(?:ERROR|FATAL):\s*([A-Z0-9]{5})\b/u.exec(value.toString());if(match)sqlstate=match[1];});child.on('error',reject);child.on('close',reject);
 return {query:sql=>new Promise((resolve,reject)=>{if(pending||closed){reject(Error('Source unavailable'));return;}const marker='DONE_'+randomUUID().replaceAll('-','');const timer=setTimeout(()=>{child.kill();reject(Error('Source timeout'));},45000);pending={marker,resolve,reject,timer};child.stdin.write(sql+'\n\\echo '+marker+'\n');}),close:()=>{if(!closed)child.stdin.end('rollback;\n\\q\n');}};
}
try{
 ensure(['--check','--apply'].includes(mode));
 const executorSHA256=hash(await readFile(new URL(import.meta.url))),coreSHA256=hash(await readFile(new URL('./phase26-cleanup-sql.mjs',import.meta.url)));
 const journalBytes=await readFile(join(folder,'hosted-journal.json')),journal=JSON.parse(journalBytes),proof=JSON.parse(await readFile(join(folder,'hosted-cleanup-rehearsal.json'),'utf8'));
 const confirmations=JSON.parse(await readFile(join(folder,'owner-confirmations.json'),'utf8'));ensure(confirmations.newBackupAndKeyOffDevice===true&&confirmations.freeBindingUnchanged===true);
 const archive=await readFile('backups/pre-phase26-20261201T175600Z.dump.enc');ensure(hash(archive)==='e0ca4d1f7a5e2931bcf59dc3a61d694e93ba1b9efce352ba0efb8966c06e00d8');
 const key=await readFile(join(process.env.LOCALAPPDATA,'ExpenseTrackerRecoveryKeys','20261201T175600Z','archive.key'));decryptBackup(archive,key);
 const cipher=await readFile(join(folder,proof.captureFile)),expected=verifyBundle(JSON.parse(decryptBackup(cipher,key))).snapshot,owner=expected.owner_id;
 const baseline=validateSnapshot(JSON.parse(decryptBackup(await readFile(join(folder,'hosted-baseline.enc')),key)),owner);
 const body=await readFile(join(folder,'hosted-cleanup-body.sql'),'utf8'),reviewCipher=await readFile(join(folder,'hosted-cleanup-reviews.enc'));
 ensure(journal.prefix==='Phase26Test20261202A'&&JSON.parse(decryptBackup(reviewCipher,key)).length===0);
 ensure(coreSHA256===proof.moduleSHA256&&hash(journalBytes)===proof.journalSHA256&&hash(cipher)===proof.captureSHA256&&hash(body)===proof.bodySHA256&&hash(reviewCipher)===proof.reviewCipherSHA256);
 ensure(hash(await readFile(new URL('./phase26-cleanup-rehearsal.mjs',import.meta.url)))===proof.scriptSHA256);
 ensure(Object.values(proof.checks).every(Boolean)&&proof.checks.canonicalVoids===10&&proof.checks.archivedContacts===3);
 ensure(JSON.parse(await readFile(join(folder,'hosted-current-evidence.json'),'utf8')).file===proof.captureFile);
 const ids=new Set(journal.records.filter(r=>r.kind!=='personal').map(r=>r.id)),people=new Set(journal.contacts.map(p=>p.id));
 const events=expected.tables.phase2_events.filter(e=>ids.has(e.id));ensure(events.length===10);
 const ordered=[...events.filter(e=>['receive','repay','net'].includes(e.kind)),...events.filter(e=>!['receive','repay','net'].includes(e.kind))].map(e=>e.id);
 ensure(body===cleanupSQL(owner,journal,ordered));
 const binding={executorSHA256,coreSHA256,bodySHA256:hash(body),captureSHA256:hash(cipher),journalSHA256:hash(journalBytes)};
 if(mode==='--apply'){
  const checked=JSON.parse(await readFile(join(folder,'hosted-cleanup-precheck.json'),'utf8'));
  ensure(canonical(checked.binding)===canonical(binding)&&checked.safe===true&&Date.now()-Date.parse(checked.checkedAt)<15*60*1000);
 }
 const env={...process.env,PGSERVICEFILE:resolve('private/pg_service.conf'),PGPASSFILE:resolve('private/pgpass.conf'),PGAPPNAME:mode==='--apply'?'phase26-approved-synthetic-cleanup':'phase26-cleanup-readonly'};
 for(const name of ['PGPASSWORD','PGSERVICE','PGDATABASE','PGHOST','PGPORT','PGUSER'])delete env[name];
 session=sourceSession(env);stage='locked current production verification';
 await session.query(`begin isolation level read committed ${mode==='--apply'?'read write':'read only'};set local timezone='UTC';set local lock_timeout='5s';set local statement_timeout='30s';select pg_advisory_xact_lock(hashtextextended('phase25:${owner}',0)),pg_advisory_xact_lock(hashtextextended('phase2:${owner}',0));`);
 const pendingSQL=`select count(*)::int from public.phase26_web_reviews where owner_id='${owner}' and state='pending' and (payload->>'description' like 'Phase26Test20261202A%' or exists(select 1 from jsonb_array_elements(coalesce(payload->'items','[]')) i where i->>'description' like 'Phase26Test20261202A%'));`;
 ensure(await session.query(pendingSQL)==='0');
 // Table-level group UPDATE is intentionally not granted to authenticated.
 // Acquire read/row locks in the existing admin session, then restrict ALL
 // subsequent snapshots and mutations to the authenticated owner/RLS role.
 if(mode==='--apply'){stage='test metadata row locks';await session.query(`select id from public.people where owner_id='${owner}' and id in(${[...people].map(id=>"'"+id+"'").join(',')}) order by id for update;select id from public.expense_groups where owner_id='${owner}' and id='${journal.group.id}' for update;`);}
 stage='owner-scoped pre-state verification';await session.query(`set local role authenticated;select set_config('request.jwt.claim.sub','${owner}',true);`);
 async function snapshot(){return validateSnapshot(JSON.parse(await session.query(`select public.phase25_recovery_snapshot('${owner}')::text;`)),owner);}
 const before=await snapshot();ensure(hash(canonical(before.tables))===proof.expectedTablesSHA256);
 for(const table of recoveryTables){const rows=new Set(before.tables[table].map(canonical));for(const row of baseline.tables[table])ensure(rows.has(canonical(row)));}
 if(mode==='--check'){
  await session.query('rollback;');await writeFile(join(folder,'hosted-cleanup-precheck.json'),JSON.stringify({checkedAt:new Date().toISOString(),binding,safe:true,readOnly:true,pendingTestReviews:0,originalRowsExact:true,productionMatchesRehearsal:true},null,2));
  console.log('PASS read-only production cleanup precheck: exact rehearsed snapshot/body, original rows, zero pending test reviews and retained encrypted backup verified.');
 }else{
  // No automatic retry: this durable marker forbids a second application.
  await writeFile(join(folder,'hosted-cleanup-started.json'),JSON.stringify({startedAt:new Date().toISOString(),binding,note:'If completion is uncertain, inspect read-only; never retry automatically.'},null,2),{flag:'wx',mode:0o600});
  stage='canonical synthetic reversal transaction';await session.query(body);
  const after=await snapshot();
  for(const table of recoveryTables){
   const rows=new Set(after.tables[table].map(canonical));
   for(const row of baseline.tables[table])ensure(rows.has(canonical(row)));
   for(const row of before.tables[table]){
    if(table==='people'&&people.has(row.id)||table==='expense_groups'&&row.id===journal.group.id)continue;
    ensure(rows.has(canonical(row)));
   }
  }
  ensure([...ids].every(id=>after.tables.phase2_voids.some(r=>r.event_id===id)));
  ensure(after.tables.people.filter(r=>people.has(r.id)).length===people.size&&after.tables.people.filter(r=>people.has(r.id)).every(r=>r.archived_at!=null));
  ensure(after.tables.expense_groups.find(r=>r.id===journal.group.id)?.archived_at!=null);
  ensure(after.tables.expense_categories.find(r=>r.id===journal.category.id)?.archived_at!=null);
  ensure(!after.tables.category_learning.some(r=>r.description_key?.startsWith(journal.prefix.toLowerCase())));
  const financial=JSON.parse(await session.query(`select jsonb_build_object('reconciled',public.phase2_reconcile(),'nonzeroTestDebts',(select count(*) from public.phase2_open_obligations where owner_id='${owner}' and person_id in(${[...people].map(id=>"'"+id+"'").join(',')}) and remaining_paise::bigint<>0),'activeTestPersonal',(select count(*) from public.active_expenses where owner_id='${owner}' and description like 'Phase26Test20261202A%'))::text;`));
  ensure(financial.reconciled===true&&financial.nonzeroTestDebts===0&&financial.activeTestPersonal===0);
  ensure(hash(await readFile(new URL(import.meta.url)))===executorSHA256&&hash(await readFile(join(folder,'hosted-journal.json')))===binding.journalSHA256&&hash(await readFile(join(folder,'hosted-cleanup-body.sql')))===binding.bodySHA256);
  stage='commit acknowledgement';commitRequested=true;await session.query('commit;');
  await writeFile(join(folder,'hosted-cleanup-production.json'),JSON.stringify({committedAt:new Date().toISOString(),binding,committed:true,canonicalVoids:ids.size,archivedContacts:people.size,archivedGroups:1,pendingTestReviews:0,financial,allOriginalRowsExact:true,allUnrelatedPrecleanupRowsExact:true,quotasReplayAuditPreserved:true,manualNetAndTelegram:'DEFERRED BY OWNER; not executed/passed',note:'Financial records/history retained with canonical voids; archived metadata and alias history retained. No reset/delete/restore/net creation.'},null,2));
  console.log('PASS approved transactional cleanup COMMITTED: 10 canonical synthetic voids; 3 contacts/1 group archived; zero active synthetic financial rows/balances; every original and unrelated row/quota/replay preserved.');
 }
}catch{console.error('Guarded cleanup stopped safely at '+stage+' (SQLSTATE '+sqlstate+'). '+(commitRequested?'COMMIT may have been sent; verify read-only and never retry automatically.':'No commit was requested; closing connection rolls back any open transaction.')+' No financial payloads, credentials or raw SQL logged.');process.exitCode=1;}
finally{session?.close();}
