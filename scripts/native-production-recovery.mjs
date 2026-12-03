// Explicitly authorized read-only production capture; restoration is loopback-only.
// Never prints database errors, row values, credentials or owner identifiers.
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {readFile,writeFile,mkdir,readdir,unlink,stat} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {randomBytes,randomUUID,createHash} from 'node:crypto';
import {encryptBackup,decryptBackup} from '../src/server/exports/encryption.ts';
const bin=resolve('private/postgresql17/pgsql/bin');
const mode=process.argv[2],stamp=process.argv[3];
const phase262=process.argv.includes('--phase262'),phase261=phase262||process.argv.includes('--phase261'),phase26=phase261||process.argv.includes('--phase26');
assert.ok(process.argv.slice(4).every(flag=>['--phase26','--phase261','--phase262'].includes(flag))&&new Set(process.argv.slice(4)).size===process.argv.slice(4).length&&process.argv.slice(4).length<=1,'Choose at most one reviewed release profile');
const releasePhase=phase262?'26_2':phase261?'26_1':phase26?'26':'25';
assert.ok(['capture','restore','verify','rehearse'].includes(mode)&&/^\d{8}T\d{6}Z$/u.test(stamp??''),'Use capture|restore|verify|rehearse YYYYMMDDTHHMMSSZ');
assert.ok(mode!=='rehearse'||phase262,'Rollback rehearsal requires the reviewed Phase2.6.2 profile');
const folder=resolve('private/production-recovery/'+stamp),archive=resolve('backups/pre-phase'+releasePhase+'-'+stamp+'.dump.enc');
const keyFolder=join(process.env.LOCALAPPDATA,'ExpenseTrackerRecoveryKeys',stamp),keyPath=join(keyFolder,'archive.key'),copyPath=join(keyFolder,'verified-copy.key');
const env={...process.env,PGSERVICEFILE:resolve('private/pg_service.conf'),PGPASSFILE:resolve('private/pgpass.conf'),PGAPPNAME:'expense-read-only-backup',PGCLIENTENCODING:'UTF8',PGOPTIONS:'-c default_transaction_read_only=on -c statement_timeout=60000 -c lock_timeout=10000'};
for(const key of ['PGPASSWORD','PGSERVICE','PGDATABASE','PGHOST','PGPORT','PGUSER'])delete env[key];
const localEnv={...env,PGPASSFILE:resolve('private/native-pg17/pgpass.conf'),PGAPPNAME:'expense-isolated-restoration',PGOPTIONS:'-c statement_timeout=60000 -c lock_timeout=15000'};
const target='phase'+releasePhase+'_production_restore_'+stamp.toLowerCase(),local=db=>['-h','127.0.0.1','-p','55432','-U','expense_local_admin','-d',db];
const q=v=>"'"+String(v).replaceAll("'","''")+"'",ident=v=>'"'+String(v).replaceAll('"','""')+'"';
const hash=v=>createHash('sha256').update(v).digest('hex');
let stage='initialization';
function run(name,args,input,settings=localEnv){return new Promise((resolve,reject)=>{
  const child=spawn(join(bin,name+'.exe'),args,{env:settings,windowsHide:true,stdio:['pipe','pipe','pipe']});let out='',err='';child.stdout.setEncoding('utf8');child.stderr.setEncoding('utf8');
  child.stdout.on('data',v=>{out+=v;if(out.length>256*1024*1024)child.kill();});child.stderr.on('data',v=>err+=v);
  child.once('error',()=>reject(Error('tool-start')));child.once('close',code=>code===0?resolve(out.trim()):reject(Object.assign(Error('native-tool'),{state:/ERROR:\s*([A-Z0-9]{5})/u.exec(err)?.[1]??'not-reported'})));
  child.stdin.end(input??'');
});}
const sql=(db,body)=>run('psql',['-X','-w','-qAt','-v','ON_ERROR_STOP=1','-v','VERBOSITY=sqlstate',...local(db)],"set search_path=pg_catalog;set timezone='UTC';"+body);
const json=async(query,body)=>JSON.parse(await query(body));
async function restricted(file,bytes){await mkdir(resolve(file,'..'),{recursive:true});await writeFile(file,bytes,{flag:'wx',mode:0o600});if(process.platform==='win32'){const user=execFileSync('whoami',[],{encoding:'utf8',windowsHide:true}).trim();execFileSync('icacls',[file,'/inheritance:r','/grant:r',user+':(F)'],{stdio:'pipe',windowsHide:true});}}
function sourceSession(){
  const child=spawn(join(bin,'psql.exe'),['-X','-w','-qAt','-v','ON_ERROR_STOP=1','-v','VERBOSITY=sqlstate','--dbname=service=expensetracker_source'],{env,windowsHide:true,stdio:['pipe','pipe','pipe']});let output='',pending,closed=false;child.stdout.setEncoding('utf8');child.stderr.setEncoding('utf8');
  child.stdout.on('data',v=>{output+=v;if(pending&&output.includes(pending.marker)){const body=output.slice(0,output.indexOf(pending.marker)).trim();output=output.slice(output.indexOf(pending.marker)+pending.marker.length).trimStart();const done=pending;pending=null;done.resolve(body);}});
  child.stderr.on('data',()=>{});child.on('error',()=>{closed=true;pending?.reject(Error('source-start'));});child.on('close',code=>{closed=true;pending?.reject(Error('source-connection-'+code));});
  return {query:body=>new Promise((resolve,reject)=>{assert.ok(!pending&&!closed,'Source connection unavailable');const marker='DONE_'+randomUUID().replaceAll('-','');pending={marker,resolve,reject};child.stdin.write(body+'\n\\echo '+marker+'\n');}),close:()=>{if(!closed)child.stdin.end('rollback;\n\\q\n');}};
}
const inventorySql=`select jsonb_build_object(
 'relations',(select coalesce(jsonb_agg(jsonb_build_object('name',c.relname,'kind',c.relkind,'rls',c.relrowsecurity,'options',c.reloptions,'acl',c.relacl::text,'owner',pg_get_userbyid(c.relowner),'view',case when c.relkind='v' then pg_get_viewdef(c.oid,true) end) order by c.relname),'[]') from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind in('r','v','S')),
 'columns',(select coalesce(jsonb_agg(jsonb_build_object('table',c.relname,'name',a.attname,'type',format_type(a.atttypid,a.atttypmod),'notnull',a.attnotnull,'default',pg_get_expr(d.adbin,d.adrelid)) order by c.relname,a.attnum),'[]') from pg_attribute a join pg_class c on c.oid=a.attrelid join pg_namespace n on n.oid=c.relnamespace left join pg_attrdef d on d.adrelid=c.oid and d.adnum=a.attnum where n.nspname='public' and c.relkind in('r','v') and a.attnum>0 and not a.attisdropped),
 'constraints',(select coalesce(jsonb_agg(jsonb_build_object('name',r.conname,'table',c.relname,'definition',pg_get_constraintdef(r.oid,true),'validated',r.convalidated) order by c.relname,r.conname),'[]') from pg_constraint r join pg_class c on c.oid=r.conrelid join pg_namespace n on n.oid=c.relnamespace where n.nspname='public'),
 'indexes',(select coalesce(jsonb_agg(jsonb_build_object('table',tablename,'name',indexname,'definition',indexdef) order by tablename,indexname),'[]') from pg_indexes where schemaname='public'),
 'policies',(select coalesce(jsonb_agg(to_jsonb(p) order by tablename,policyname),'[]') from pg_policies p where schemaname='public'),
 'functions',(select coalesce(jsonb_agg(jsonb_build_object('signature',p.proname||'('||pg_get_function_identity_arguments(p.oid)||')','definition',pg_get_functiondef(p.oid),'definer',p.prosecdef,'config',p.proconfig,'acl',p.proacl::text,'owner',pg_get_userbyid(p.proowner)) order by p.proname,pg_get_function_identity_arguments(p.oid)),'[]') from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.prokind='f'),
 'triggers',(select coalesce(jsonb_agg(jsonb_build_object('name',t.tgname,'table',c.relname,'definition',pg_get_triggerdef(t.oid,true)) order by c.relname,t.tgname),'[]') from pg_trigger t join pg_class c on c.oid=t.tgrelid join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and not t.tgisinternal),
 'default_acls',(select coalesce(jsonb_agg(jsonb_build_object('owner',pg_get_userbyid(d.defaclrole),'kind',d.defaclobjtype,'acl',d.defaclacl::text) order by d.defaclobjtype,pg_get_userbyid(d.defaclrole)),'[]') from pg_default_acl d join pg_namespace n on n.oid=d.defaclnamespace where n.nspname='public')
 )::text;`;
async function fingerprints(query,inventory){const result={};for(const rel of inventory.relations.filter(r=>['r','v'].includes(r.kind))){const columns=inventory.columns.filter(c=>c.table===rel.name).map(c=>ident(c.name));result[rel.name]=await json(query,`select jsonb_build_object('count',count(*)::text,'md5',md5(coalesce(string_agg(to_jsonb(t)::text,E'\\n' order by to_jsonb(t)::text collate pg_catalog."C"),'')))::text from(select ${columns.join(',')} from public.${ident(rel.name)}) t;`);}return result;}
async function bootstrap(owners,roles){
  for(const role of roles.filter(r=>!r.startsWith('pg_')&&r!=='expense_local_admin'))await sql('postgres',`do $$begin if not exists(select 1 from pg_roles where rolname=${q(role)}) then create role ${ident(role)} nologin;end if;end$$;`);
  await sql('postgres',`alter role service_role bypassrls;create database ${ident(target)};`);
  await sql(target,`create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;create function auth.role() returns text language sql stable as $$select current_setting('request.jwt.claim.role',true)$$;grant usage on schema auth to authenticated,service_role;${owners.map(id=>`insert into auth.users values(${q(id)});`).join('')}`);
}
function normalize(value){
  const rows=JSON.parse(JSON.stringify(value,(key,v)=>key==='owner'?'ISOLATED_OWNER':typeof v==='string'&&key==='acl'?'{'+v.slice(1,-1).replaceAll('/postgres','/expense_local_admin').replaceAll('/supabase_admin','/expense_local_admin').replaceAll('postgres=','expense_local_admin=').replaceAll('supabase_admin=','expense_local_admin=').split(',').sort().join(',')+'}':v));
  for(const row of rows){
    // NULL table ACL means owner-all/no external grants, equivalent to explicit owner-all.
    if('kind'in row&&'rls'in row&&(row.acl===null||row.acl==='{expense_local_admin=arwdDxtm/expense_local_admin}'))row.acl='OWNER_DEFAULT';
    // 17.12 pg_dump adds an inconsequential UNION column alias to 17.11's deparse.
    if(row.name==='phase2_postings'&&row.view)row.view=row.view.replaceAll("'expense'::text AS text","'expense'::text");
  }
  return rows;
}
async function verifyRoles(owners){
  await sql(target,`set role authenticated;select set_config('request.jwt.claim.sub',${q(randomUUID())},false);do $$begin if exists(select 1 from public.expenses) or exists(select 1 from public.phase2_events) then raise exception 'Cross owner access';end if;end$$;`);
  await assert.rejects(sql(target,'set role anon;select * from public.expenses;'));
  await assert.rejects(sql(target,'set role authenticated;insert into public.phase2_events default values;'));
  for(const owner of owners)await sql(target,`set role authenticated;select set_config('request.jwt.claim.sub',${q(owner)},false);do $$begin if not public.phase2_reconcile() then raise exception 'Financial reconciliation';end if;end$$;`);
}
async function main(){
  if(mode==='capture'){
    stage='source service safety';const config=await readFile(env.PGSERVICEFILE,'utf8');const source=config.split('[expensetracker_source]')[1]?.split(/\r?\n\[/u)[0];assert.ok(source?.includes('sslmode=verify-full')&&source.includes('default_transaction_read_only=on'),'Verified TLS/read-only source required');
    await mkdir(folder,{recursive:true});await mkdir(keyFolder,{recursive:true});
    const user=execFileSync('whoami',[],{encoding:'utf8',windowsHide:true}).trim();execFileSync('icacls',[keyFolder,'/inheritance:r','/grant:r',user+':(OI)(CI)(F)'],{stdio:'pipe',windowsHide:true});
    const key=randomBytes(32);await restricted(keyPath,key);await restricted(copyPath,await readFile(keyPath));
    const session=sourceSession();let snapshot;
    try{
      stage='read-only snapshot';await session.query("begin isolation level repeatable read read only;set local search_path=pg_catalog;set local timezone='UTC';");
      snapshot=await json(session.query,`select jsonb_build_object('id',pg_export_snapshot(),'capturedAt',clock_timestamp(),'major',current_setting('server_version_num')::int/10000,'readOnly',current_setting('transaction_read_only'),'fingerprintAlgorithm','jsonb-text-UTC-byte-C-v1')::text;`);assert.equal(snapshot.major,17);assert.equal(snapshot.readOnly,'on');assert.match(snapshot.id,/^[0-9A-F-]+$/u);
      stage='snapshot inventory';const inventory=await json(session.query,inventorySql);
      assert.equal(inventory.relations.some(r=>r.name==='phase25_actions'),phase26,'Unexpected source schema: stop');
      assert.equal(inventory.relations.some(r=>r.name==='phase26_web_reviews'),phase261,'Unexpected source baseline: stop');
      if(phase261&&!phase262){assert.ok(!inventory.columns.some(c=>c.table==='phase2_events'&&c.name==='coverage'),'018 already applied; stop');assert.ok(!inventory.functions.some(f=>f.signature.startsWith('phase261_capture_shared(')),'018 helper already applied; stop');}
      if(phase262){
        assert.ok(inventory.columns.some(c=>c.table==='phase2_events'&&c.name==='coverage'),'018 baseline required; stop');
        assert.ok(inventory.functions.some(f=>f.signature.startsWith('phase261_capture_shared(')),'018 helper required; stop');
        assert.ok(!inventory.relations.some(r=>r.name.startsWith('notification_')),'020 already/partly applied; stop');
        assert.ok(!inventory.functions.some(f=>f.signature.startsWith('phase262_ledger_bounds(')),'021 already applied; stop');
        const debt=inventory.functions.find(f=>f.signature.startsWith('phase25_debts('));
        assert.ok(debt?.definition.includes('g.name group_name'),'019 context baseline required; stop');
        const read=inventory.functions.find(f=>f.signature.startsWith('phase26_read('));
        assert.ok(read?.definition.includes('or p_end-p_start>36600'),'Unexpected pre021 read version; stop');
      }
      const owners=await json(session.query,"select coalesce(jsonb_agg(id order by id),'[]')::text from auth.users;");
      const roles=await json(session.query,"select jsonb_agg(rolname order by rolname)::text from pg_roles where rolname !~ '^pg_';");
      const extensions=await json(session.query,"select jsonb_agg(jsonb_build_object('name',extname,'version',extversion) order by extname)::text from pg_extension;");
      const original=await fingerprints(session.query,inventory);
      stage='native read-only dump';const plain=join(folder,'capture.dump');await run('pg_dump',['-w','--dbname=service=expensetracker_source','--snapshot='+snapshot.id,'--format=custom','--schema=public','--no-owner','--lock-wait-timeout=15000','--file',plain],null,env);
      stage='archive encryption';assert.ok((await stat(plain)).size<256*1024*1024,'Archive exceeds bounded encryption budget');const bytes=await readFile(plain),cipher=encryptBackup(bytes,key);assert.ok(decryptBackup(cipher,await readFile(copyPath)).equals(bytes));await restricted(archive,cipher);
      await restricted(join(folder,'capture.enc'),encryptBackup(Buffer.from(JSON.stringify({snapshot,inventory,owners,roles,extensions,original})),key));
      await restricted(join(folder,'capture-evidence.json'),JSON.stringify({capturedAt:snapshot.capturedAt,readOnly:true,verifiedClientTLS:true,sourceMajor:17,toolVersion:'17.12',encryptedSHA256:hash(cipher),tables:inventory.relations.filter(r=>r.kind==='r').length,views:inventory.relations.filter(r=>r.kind==='v').length,keyDirectory:keyFolder,restore:'PENDING',exclusions:['Auth credentials/sessions (UUID stubs only)','Vault/Storage/Cron/net/platform','roles ownership mapped locally; no production role passwords']},null,2));
      await unlink(plain);console.log('PASS encrypted consistent public-schema production archive captured; separate key copy verified; plaintext removed.');
    }finally{session.close();}
    return;
  }
  stage='isolated identity';const identity=await json(body=>sql('postgres',body),"select jsonb_build_object('host',inet_server_addr()::text,'port',inet_server_port(),'major',current_setting('server_version_num')::int/10000,'systemIdentifier',(select system_identifier::text from pg_control_system()))::text;");assert.equal(identity.host,'127.0.0.1/32');assert.equal(identity.port,55432);assert.equal(identity.major,17);
  stage='decrypt separately stored key';const key=await readFile(copyPath),cipher=await readFile(archive),capture=JSON.parse(decryptBackup(await readFile(join(folder,'capture.enc')),key));const evidence=JSON.parse(await readFile(join(folder,'capture-evidence.json')));assert.equal(hash(cipher),evidence.encryptedSHA256);
  assert.equal(capture.snapshot.fingerprintAlgorithm,'jsonb-text-UTC-byte-C-v1','Legacy locale-dependent capture requires a new consistent capture, never replace sealed source hashes');
  if(mode==='rehearse'){
    const baseline='phase26_2_baseline_'+stamp.toLowerCase(),read=body=>sql(baseline,body);
    stage='isolated rollback baseline';
    const originalCatalog=await json(read,inventorySql);
    assert.ok(!originalCatalog.relations.some(r=>r.name.startsWith('notification_')),'Baseline is already upgraded');
    assert.deepEqual(await fingerprints(read,capture.inventory),capture.original);
    const files=['202612030020_smart_notifications.sql','202612030021_all_time_bounds.sql'],bodies=[];
    for(const file of files){
      const body=await readFile('supabase/migrations/'+file,'utf8');
      assert.match(body,/^\s*begin;/iu);assert.match(body,/commit;\s*$/iu);
      bodies.push(body.replace(/^\s*begin;/iu,'').replace(/commit;\s*$/iu,''));
    }
    stage='isolated transactional migration rollback';
    await read('begin;'+bodies.join('\n')+`do $$begin if to_regclass('public.notification_preferences') is null or to_regprocedure('public.phase262_ledger_bounds(uuid,text)') is null then raise exception 'Missing rehearsal markers';end if;end$$;rollback;`);
    assert.deepEqual(await json(read,inventorySql),originalCatalog,'Rollback catalog changed');
    assert.deepEqual(await fingerprints(read,capture.inventory),capture.original,'Rollback financial/quota/replay rows changed');
    await restricted(join(folder,'rollback-evidence.json'),JSON.stringify({verifiedAt:new Date().toISOString(),target:baseline,migrations:files,localIdentity:identity,transactionalRollback:true,exactCatalogRestored:true,exactOriginalTableAndViewFingerprints:true,productionTouched:false},null,2));
    console.log('PASS isolated020021 transactional rollback rehearsal; exact original catalog, financial, quota and replay data preserved.');return;
  }
  const plain=join(folder,'restore.dump'),toc=join(folder,'restore.list');
  if(mode==='restore'){
    await restricted(plain,decryptBackup(cipher,key));
    stage='isolated prerequisites';await bootstrap(capture.owners,capture.roles);assert.equal(await sql(target,"select count(*) from pg_tables where schemaname='public';"),'0');
    stage='archive list';const list=await run('pg_restore',['--list',plain]);assert.ok(list.includes('TABLE DATA public expenses')&&list.includes('TABLE DATA public phase2_events'));await restricted(toc,list.split('\n').map(line=>/ SCHEMA - public /u.test(line)?';'+line:line).join('\n'));
    stage='native isolated restore';await run('pg_restore',['-w',...local(target),'--no-owner','--exit-on-error','--single-transaction','--use-list',toc,plain]);
  }
  stage='exact restored records';const actual=await fingerprints(body=>sql(target,body),capture.inventory);const differences=Object.keys(capture.original).filter(k=>JSON.stringify(actual[k])!==JSON.stringify(capture.original[k]));if(differences.length)await writeFile(join(folder,'fingerprint-differences.json'),JSON.stringify({relations:differences}));assert.deepEqual(actual,capture.original);
  stage='restored catalog';const restored=await json(body=>sql(target,body),inventorySql);await writeFile(join(folder,'restored-catalog.enc'),encryptBackup(Buffer.from(JSON.stringify(restored)),key));
  const catalog={};for(const name of Object.keys(capture.inventory)){try{assert.deepEqual(normalize(restored[name]),normalize(capture.inventory[name]));catalog[name]='equivalent (explicit owner/grantor mapping, ACL order/default equivalence, phase2_postings cosmetic text alias)';}catch{catalog[name]='DIFFERENT: inspect encrypted catalogs';}}assert.ok(Object.values(catalog).every(v=>!v.startsWith('DIFFERENT')),'Catalog difference; inspect privately before proceeding');
  stage='restored roles and reconciliation';await verifyRoles(capture.owners);
  if(phase261&&mode==='restore'){stage='immutable isolated pre-upgrade baseline';await sql('postgres',`create database ${ident('phase'+releasePhase+'_baseline_'+stamp.toLowerCase())} template ${ident(target)};`);}
  stage='isolated pending migrations';const files=(await readdir('supabase/migrations')).filter(f=>f>=(phase262?'202612030020':phase261?'202612020018':phase26?'202611300014':'202611290010')&&f<(phase262?'202612030022':phase261?'202612030020':phase26?'202612010018':'202611300014')&&f.endsWith('.sql')).sort();assert.equal(files.length,phase261?2:4);for(const file of files)await sql(target,await readFile('supabase/migrations/'+file,'utf8'));
  stage='original financial and quota preservation';assert.deepEqual(await fingerprints(body=>sql(target,body),capture.inventory),capture.original);await verifyRoles(capture.owners);await sql(target,await readFile('supabase/ops/verify-phase25.sql','utf8'));
  stage='post-upgrade private grants';await assert.rejects(sql(target,'set role authenticated;select * from public.phase25_actions;'));assert.equal(await sql(target,"select bool_and(relrowsecurity) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r';"),'t');
  await restricted(join(folder,'restore-evidence.json'),JSON.stringify({capturedAt:evidence.capturedAt,verifiedAt:new Date().toISOString(),target,identity,encryptedSHA256:evidence.encryptedSHA256,sourceSchema:phase262?'001–019':phase261?'001–017':phase26?'001–013':'001–009',localMigrations:files,catalog,exactOriginalTableAndViewFingerprints:true,quotaPreserved:true,ownerReconciliation:true,nonSuperuserDenial:true,allPublicTablesRLS:true,exclusions:evidence.exclusions,independentConcurrency:'PENDING on restored catalog'},null,2));
  for(const file of [plain,toc])await unlink(file).catch(e=>{if(e.code!=='ENOENT')throw e;});console.log('PASS isolated production public-schema restore, exact original tables/views/catalog, real role denial and reconciliation, pending migration preservation. Plaintext removed.');
}
main().catch(error=>{console.error('Recovery stopped safely at '+stage+'; code='+(error.state??error.code??'not-reported')+'. Private diagnostics only; no automatic retry.');process.exitCode=1;});
