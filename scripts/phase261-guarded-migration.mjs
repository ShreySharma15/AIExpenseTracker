// Explicit one-time release CLI. No HTTP/reset endpoint; no data deletion.
// Rehearse the exact guarded transaction locally before --apply is permitted.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {decryptBackup} from '../src/server/exports/encryption.ts';
import {createHash,randomUUID} from 'node:crypto';
const [mode,stamp]=process.argv.slice(2);
assert.ok(['--rehearse','--apply'].includes(mode));assert.match(stamp??'',/^\d{8}T\d{6}Z$/u);
const files=['202612020018_shared_metadata.sql','202612030019_telegram_debt_context.sql'];
const restore=JSON.parse(await readFile('private/production-recovery/'+stamp+'/restore-evidence.json','utf8'));
assert.equal(restore.exactOriginalTableAndViewFingerprints,true);assert.equal(restore.quotaPreserved,true);assert.equal(restore.allPublicTablesRLS,true);assert.deepEqual(restore.localMigrations,files);
const restoreBinding={stamp,archiveSHA256:restore.encryptedSHA256,target:restore.target,systemIdentifier:restore.identity.systemIdentifier};
const evidenceFile='private/phase261/release/guarded-migration-'+(mode==='--apply'?'production':'rehearsal')+'.json';
await import('node:fs/promises').then(({mkdir})=>mkdir('private/phase261/release',{recursive:true}));
const env={...process.env,PGSERVICEFILE:resolve('private/pg_service.conf'),PGPASSFILE:resolve('private/pgpass.conf'),PGAPPNAME:'phase261-guarded-release',PGCLIENTENCODING:'UTF8'};
for(const key of ['PGPASSWORD','PGSERVICE','PGDATABASE','PGHOST','PGPORT','PGUSER','PGOPTIONS'])delete env[key];
const localArgs=['-h','127.0.0.1','-p','55432','-U','expense_local_admin'];
function run(body,args,local=false){return execFileSync(resolve('private/postgresql17/pgsql/bin/psql.exe'),['-X','-w','-qAt','-v','ON_ERROR_STOP=1','-v','VERBOSITY=sqlstate',...args],{env:local?{...env,PGPASSFILE:resolve('private/native-pg17/pgpass.conf')}:env,input:body,encoding:'utf8',windowsHide:true,maxBuffer:64*1024*1024,stdio:['pipe','pipe','pipe']}).trim();}
const preservation=`do $preserve$ declare r record; n bigint; h text; begin
 for r in select * from _phase261_preservation loop
  execute format('select count(*),md5(coalesce(string_agg(to_jsonb(t)::text,E''\\n'' order by to_jsonb(t)::text collate pg_catalog."C"),'''')) from(select %s from public.%I)t',r.columns_sql,r.relation) into n,h;
  if n<>r.rows or h<>r.digest then raise exception 'Original records differ' using errcode='23514'; end if;
  if exists(select 1 from pg_class c join pg_namespace s on s.oid=c.relnamespace where s.nspname='public' and c.relname=r.relation and (c.relrowsecurity is distinct from r.rls or c.relacl::text is distinct from r.acl)) then raise exception 'Original relation privileges differ' using errcode='42501';end if;
 end loop;
 for r in select id from auth.users loop perform set_config('request.jwt.claim.sub',r.id::text,true);if not public.phase2_reconcile() then raise exception 'Financial reconciliation failed' using errcode='23514';end if;end loop;
end $preserve$;`;
const capture=JSON.parse(decryptBackup(await readFile('private/production-recovery/'+stamp+'/capture.enc'),await readFile(join(process.env.LOCALAPPDATA,'ExpenseTrackerRecoveryKeys',stamp,'verified-copy.key'))));
const ephemeral=new Set(['expense_drafts','phase2_drafts','phase25_actions','phase25_input','phase26_web_reviews','telegram_jobs']);
const expected=Object.fromEntries(Object.entries(capture.original).filter(([name])=>!ephemeral.has(name)));
for(const name of Object.keys(expected))assert.match(name,/^[a-z_][a-z0-9_]*$/u);
const expectedJSON=JSON.stringify(expected).replaceAll("'","''");
const hashes={};let body=`set default_transaction_read_only=off;begin;
set local lock_timeout='8s';set local statement_timeout='90s';set local timezone='UTC';set local datestyle='ISO, YMD';
do $guard$ declare r record; begin
 if current_setting('server_encoding')<>'UTF8' then raise exception 'UTF8 required';end if;
 if to_regclass('public.phase26_web_reviews') is null or to_regprocedure('public.phase26_review_policy(uuid)') is null or to_regprocedure('public.phase261_capture_shared(uuid,uuid)') is not null or exists(select 1 from information_schema.columns where table_schema='public' and table_name='phase2_events' and column_name='coverage') or position('g.name group_name' in pg_get_functiondef('public.phase25_debts(uuid,uuid,text,integer,integer)'::regprocedure))>0 then raise exception 'Unexpected or already applied migration state';end if;
 for r in select c.relname from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' order by c.relname collate pg_catalog."C" loop execute format('lock table public.%I in share mode',r.relname);end loop;
 if exists(select 1 from public.telegram_jobs where stage in('process','send')) then raise exception 'Pending Telegram jobs; stop' using errcode='55000';end if;
end $guard$;
create temp table _phase261_preservation(relation text,columns_sql text,rows bigint,digest text,rls boolean,acl text) on commit drop;
do $baseline$ declare r record;n bigint;h text;begin
 for r in select c.relname,c.relrowsecurity,c.relacl::text acl,(select string_agg(quote_ident(a.attname),',' order by a.attnum) from pg_attribute a where a.attrelid=c.oid and a.attnum>0 and not a.attisdropped) cols from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind in('r','v') loop
 execute format('select count(*),md5(coalesce(string_agg(to_jsonb(t)::text,E''\\n'' order by to_jsonb(t)::text collate pg_catalog."C"),'''')) from(select %s from public.%I)t',r.cols,r.relname) into n,h;
 insert into _phase261_preservation values(r.relname,r.cols,n,h,r.relrowsecurity,r.acl);
 end loop;
end $baseline$;
do $drift$ declare e record; p record; begin
 for e in select key,value from jsonb_each('${expectedJSON}'::jsonb) loop
 select * into p from _phase261_preservation where relation=e.key;
 if not found or p.rows<>(e.value->>'count')::bigint or p.digest<>(e.value->>'md5') then raise exception 'Fresh sealed baseline drift; stop' using errcode='23514';end if;
 end loop;
end $drift$;
`;
for(const file of files){const raw=(await readFile('supabase/migrations/'+file,'utf8')).trim();assert.match(raw,/^begin;[\s\S]*commit;$/u);hashes[file]=createHash('sha256').update(raw).digest('hex');body+=raw.replace(/^begin;/u,'').replace(/commit;$/u,'')+'\n'+preservation+'\n';}
body+=`do $security$ begin
 if exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' and not c.relrowsecurity) or has_table_privilege('authenticated','public.phase26_web_reviews','SELECT') or has_table_privilege('anon','public.expenses','SELECT') or has_function_privilege('anon','public.phase26_web_confirm(uuid,uuid,boolean,jsonb)','EXECUTE') then raise exception 'Security check failed' using errcode='42501';end if;
end $security$;
notify pgrst,'reload schema';
select jsonb_build_object('originalRelations',count(*),'preserved',true,'reconciledAfterEveryMigration',true,'RLSAndOriginalGrantsPreserved',true) from _phase261_preservation;
commit;`;
const transactionSHA256=createHash('sha256').update(body).digest('hex');
const scriptSHA256=createHash('sha256').update(await readFile(new URL(import.meta.url))).digest('hex');
try{
 let result,rehearsalTarget;
 if(mode==='--rehearse'){
  // Clone the immutable first pre-upgrade restore; never modify it or a service host.
  const first='phase26_1_baseline_'+stamp.toLowerCase(),target='phase261_guard_'+stamp.toLowerCase()+'_'+randomUUID().slice(0,8);rehearsalTarget=target;
  assert.match(target,/^phase261_guard_\d{8}t\d{6}z_[0-9a-f]{8}$/u);
  const identity=JSON.parse(run("select jsonb_build_object('systemIdentifier',(select system_identifier::text from pg_control_system()),'port',inet_server_port(),'host',inet_server_addr()::text)",[...localArgs,'-d','postgres'],true));
  assert.equal(identity.systemIdentifier,restoreBinding.systemIdentifier);assert.equal(identity.port,55432);assert.equal(identity.host,'127.0.0.1/32');
  run(`create database ${target} template ${first};`,[...localArgs,'-d','postgres'],true);
  run(body.replace(/commit;$/u,'rollback;'),[...localArgs,'-d',target],true);
  assert.equal(run("select to_regprocedure('public.phase261_capture_shared(uuid,uuid)') is null and not exists(select 1 from information_schema.columns where table_schema='public' and table_name='phase2_events' and column_name='coverage');",[...localArgs,'-d',target],true),'t','Rollback did not restore the baseline');
  result=run(body,[...localArgs,'-d',target],true);
 }else{
  const sourceConfig=await readFile('private/pg_service.conf','utf8');const sourceSection=sourceConfig.split('[expensetracker_source]')[1]?.split(/\r?\n\[/u)[0];assert.ok(sourceSection?.includes('sslmode=verify-full'),'Verified source TLS required');
  const confirmation=JSON.parse(await readFile('private/phase261/release/owner-confirmations.json','utf8'));
  assert.equal(confirmation.stamp,stamp);assert.equal(confirmation.newBackupAndKeyOffDevice,true);assert.equal(confirmation.freeBindingUnchanged,true);
  const rehearsal=JSON.parse(await readFile('private/phase261/release/guarded-migration-rehearsal.json','utf8'));assert.equal(rehearsal.success,true);assert.equal(rehearsal.rollbackRehearsed,true);assert.deepEqual(rehearsal.hashes,hashes);assert.equal(rehearsal.transactionSHA256,transactionSHA256);assert.equal(rehearsal.scriptSHA256,scriptSHA256);assert.deepEqual(rehearsal.restoreBinding,restoreBinding);
  assert.equal(execFileSync('git',['diff','--name-only','aa1301e','--','src','public','supabase/migrations','package.json','package-lock.json'],{encoding:'utf8',windowsHide:true}).trim(),'','Candidate source changed since verified checkpoint');
  assert.equal(execFileSync('git',['ls-files','--others','--exclude-standard','--','src','public','supabase/migrations','package.json','package-lock.json'],{encoding:'utf8',windowsHide:true}).trim(),'','Untracked candidate files; stop');
  result=run(body,['--dbname=service=expensetracker_source']);
 }
 const summary=JSON.parse(result.split('\n').findLast(line=>line.startsWith('{')));
 assert.equal(summary.preserved,true);
 await writeFile(evidenceFile,JSON.stringify({checkedAt:new Date().toISOString(),success:true,mode,stamp,hashes,transactionSHA256,scriptSHA256,restoreBinding,rehearsalTarget,summary,atomic:true,rollbackRehearsed:true,applied:files},null,2));
 console.log('PASS '+(mode==='--apply'?'production':'isolated rehearsal')+':018–019 atomic, original rows/views/quota/RLS/grants preserved and reconciled after each; schema reload requested.');
}catch(error){await writeFile(evidenceFile,JSON.stringify({checkedAt:new Date().toISOString(),success:false,mode,stamp,hashes,code:/ERROR:\s*([A-Z0-9]{5})/u.exec(error.stderr?.toString()??'')?.[1]??error.code??'not-reported'},null,2));console.error('Guarded migration stopped; transaction rolls back on SQL failure. Inspect private sanitized evidence; do not retry automatically.');process.exitCode=1;}
