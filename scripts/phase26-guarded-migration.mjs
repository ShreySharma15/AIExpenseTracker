// Explicit one-time release CLI. No HTTP/reset endpoint; no data deletion.
// Rehearse the exact guarded transaction locally before --apply is permitted.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
const [mode,stamp]=process.argv.slice(2);
assert.ok(['--rehearse','--apply'].includes(mode));assert.match(stamp??'',/^\d{8}T\d{6}Z$/u);
const files=['202611300014_stash_reads_metadata.sql','202611300015_stash_web_reviews.sql','202611300016_stash_catalog_safety.sql','202612010017_stash_personal_confirmation.sql'];
const restore=JSON.parse(await readFile('private/production-recovery/'+stamp+'/restore-evidence.json','utf8'));
assert.equal(restore.exactOriginalTableAndViewFingerprints,true);assert.equal(restore.quotaPreserved,true);assert.equal(restore.allPublicTablesRLS,true);assert.deepEqual(restore.localMigrations,files);
const restoreBinding={stamp,archiveSHA256:restore.encryptedSHA256,target:restore.target,systemIdentifier:restore.identity.systemIdentifier};
const evidenceFile='private/phase26/release/guarded-migration-'+(mode==='--apply'?'production':'rehearsal')+'.json';
const env={...process.env,PGSERVICEFILE:resolve('private/pg_service.conf'),PGPASSFILE:resolve('private/pgpass.conf'),PGAPPNAME:'phase26-guarded-release'};
for(const key of ['PGPASSWORD','PGSERVICE','PGDATABASE','PGHOST','PGPORT','PGUSER','PGOPTIONS'])delete env[key];
const localArgs=['-h','127.0.0.1','-p','55432','-U','expense_local_admin'];
function run(body,args,local=false){return execFileSync(resolve('private/postgresql17/pgsql/bin/psql.exe'),['-X','-w','-qAt','-v','ON_ERROR_STOP=1','-v','VERBOSITY=sqlstate',...args],{env:local?{...env,PGPASSFILE:resolve('private/native-pg17/pgpass.conf')}:env,input:body,encoding:'utf8',windowsHide:true,maxBuffer:64*1024*1024,stdio:['pipe','pipe','pipe']}).trim();}
const preservation=`do $preserve$ declare r record; n bigint; h text; begin
 for r in select * from _phase26_preservation loop
  execute format('select count(*),md5(coalesce(string_agg(to_jsonb(t)::text,E''\\n'' order by to_jsonb(t)::text collate pg_catalog."C"),'''')) from(select %s from public.%I)t',r.columns_sql,r.relation) into n,h;
  if n<>r.rows or h<>r.digest then raise exception 'Original records differ' using errcode='23514'; end if;
  if exists(select 1 from pg_class c join pg_namespace s on s.oid=c.relnamespace where s.nspname='public' and c.relname=r.relation and (c.relrowsecurity is distinct from r.rls or c.relacl::text is distinct from r.acl)) then raise exception 'Original relation privileges differ' using errcode='42501';end if;
 end loop;
 for r in select id from auth.users loop perform set_config('request.jwt.claim.sub',r.id::text,true);if not public.phase2_reconcile() then raise exception 'Financial reconciliation failed' using errcode='23514';end if;end loop;
end $preserve$;`;
const hashes={};let body=`set default_transaction_read_only=off;begin;
set local lock_timeout='8s';set local statement_timeout='90s';set local timezone='UTC';set local datestyle='ISO, YMD';
do $guard$ declare r record; begin
 if current_setting('server_encoding')<>'UTF8' then raise exception 'UTF8 required';end if;
 if to_regprocedure('public.phase26_read(uuid,date,date,jsonb,integer,integer)') is not null or to_regclass('public.phase26_web_reviews') is not null or to_regprocedure('public.phase26_catalog(uuid)') is not null or to_regprocedure('public.phase26_web_confirm(uuid,uuid,boolean,jsonb)') is not null then raise exception 'Unexpected or already applied migration state';end if;
 for r in select c.relname from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' order by c.relname collate pg_catalog."C" loop execute format('lock table public.%I in share mode',r.relname);end loop;
end $guard$;
create temp table _phase26_preservation(relation text,columns_sql text,rows bigint,digest text,rls boolean,acl text) on commit drop;
do $baseline$ declare r record;n bigint;h text;begin
 for r in select c.relname,c.relrowsecurity,c.relacl::text acl,(select string_agg(quote_ident(a.attname),',' order by a.attnum) from pg_attribute a where a.attrelid=c.oid and a.attnum>0 and not a.attisdropped) cols from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind in('r','v') loop
 execute format('select count(*),md5(coalesce(string_agg(to_jsonb(t)::text,E''\\n'' order by to_jsonb(t)::text collate pg_catalog."C"),'''')) from(select %s from public.%I)t',r.cols,r.relname) into n,h;
 insert into _phase26_preservation values(r.relname,r.cols,n,h,r.relrowsecurity,r.acl);
 end loop;
end $baseline$;
`;
for(const file of files){const raw=(await readFile('supabase/migrations/'+file,'utf8')).trim();assert.match(raw,/^begin;[\s\S]*commit;$/u);hashes[file]=createHash('sha256').update(raw).digest('hex');body+=raw.replace(/^begin;/u,'').replace(/commit;$/u,'')+'\n'+preservation+'\n';}
body+=`do $security$ begin
 if exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r' and not c.relrowsecurity) or has_table_privilege('authenticated','public.phase26_web_reviews','SELECT') or has_table_privilege('anon','public.expenses','SELECT') or has_function_privilege('anon','public.phase26_web_confirm(uuid,uuid,boolean,jsonb)','EXECUTE') then raise exception 'Security check failed' using errcode='42501';end if;
end $security$;
notify pgrst,'reload schema';
select jsonb_build_object('originalRelations',count(*),'preserved',true,'reconciledAfterEveryMigration',true,'RLSAndOriginalGrantsPreserved',true) from _phase26_preservation;
commit;`;
const transactionSHA256=createHash('sha256').update(body).digest('hex');
const scriptSHA256=createHash('sha256').update(await readFile(new URL(import.meta.url))).digest('hex');
try{
 let result,rehearsalTarget;
 if(mode==='--rehearse'){
  // Clone the immutable first pre-upgrade restore; never modify it or a service host.
  const first='phase26_production_restore_20261201t174705z',target='phase26_guard_'+stamp.toLowerCase()+'_'+randomUUID().slice(0,8);rehearsalTarget=target;
  assert.match(target,/^phase26_guard_\d{8}t\d{6}z_[0-9a-f]{8}$/u);
  const identity=JSON.parse(run("select jsonb_build_object('systemIdentifier',(select system_identifier::text from pg_control_system()),'port',inet_server_port(),'host',inet_server_addr()::text)",[...localArgs,'-d','postgres'],true));
  assert.equal(identity.systemIdentifier,restoreBinding.systemIdentifier);assert.equal(identity.port,55432);assert.equal(identity.host,'127.0.0.1/32');
  run(`create database ${target} template ${first};`,[...localArgs,'-d','postgres'],true);
  result=run(body,[...localArgs,'-d',target],true);
 }else{
  const confirmation=JSON.parse(await readFile('private/phase26/release/owner-confirmations.json','utf8'));
  assert.equal(confirmation.stamp,stamp);assert.equal(confirmation.newBackupAndKeyOffDevice,true);assert.equal(confirmation.freeBindingUnchanged,true);
  const rehearsal=JSON.parse(await readFile('private/phase26/release/guarded-migration-rehearsal.json','utf8'));assert.equal(rehearsal.success,true);assert.deepEqual(rehearsal.hashes,hashes);assert.equal(rehearsal.transactionSHA256,transactionSHA256);assert.equal(rehearsal.scriptSHA256,scriptSHA256);assert.deepEqual(rehearsal.restoreBinding,restoreBinding);
  assert.equal(execFileSync('git',['diff','--name-only','b11768c','--','src','public','supabase/migrations','package.json','package-lock.json'],{encoding:'utf8',windowsHide:true}).trim(),'','Candidate source changed since verified checkpoint');
  result=run(body,['--dbname=service=expensetracker_source']);
 }
 const summary=JSON.parse(result.split('\n').findLast(line=>line.startsWith('{')));
 assert.equal(summary.preserved,true);
 await writeFile(evidenceFile,JSON.stringify({checkedAt:new Date().toISOString(),success:true,mode,stamp,hashes,transactionSHA256,scriptSHA256,restoreBinding,rehearsalTarget,summary,atomic:true,applied:files},null,2));
 console.log('PASS '+(mode==='--apply'?'production':'isolated rehearsal')+':014–017 atomic, original rows/views/quota/RLS/grants preserved and reconciled after each; schema reload requested.');
}catch(error){await writeFile(evidenceFile,JSON.stringify({checkedAt:new Date().toISOString(),success:false,mode,stamp,hashes,code:/ERROR:\s*([A-Z0-9]{5})/u.exec(error.stderr?.toString()??'')?.[1]??error.code??'not-reported'},null,2));console.error('Guarded migration stopped; transaction rolls back on SQL failure. Inspect private sanitized evidence; do not retry automatically.');process.exitCode=1;}
