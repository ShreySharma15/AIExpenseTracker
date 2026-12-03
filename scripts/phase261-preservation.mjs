// Read-only production drift/preservation check. Prints no rows or credentials.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {decryptBackup} from '../src/server/exports/encryption.ts';
const stamp=process.argv[2],label=process.argv[3]??'pre-migration';
assert.match(stamp??'',/^\d{8}T\d{6}Z$/u);assert.match(label,/^[a-z-]{1,30}$/u);
const capture=JSON.parse(decryptBackup(await readFile(`private/production-recovery/${stamp}/capture.enc`),await readFile(join(process.env.LOCALAPPDATA,'ExpenseTrackerRecoveryKeys',stamp,'verified-copy.key'))));
const env={...process.env,PGSERVICEFILE:resolve('private/pg_service.conf'),PGPASSFILE:resolve('private/pgpass.conf'),PGAPPNAME:'phase261-readonly-preservation',PGCLIENTENCODING:'UTF8',PGOPTIONS:'-c default_transaction_read_only=on -c statement_timeout=60000'};
for(const key of ['PGPASSWORD','PGSERVICE','PGDATABASE','PGHOST','PGPORT','PGUSER'])delete env[key];
const ident=name=>'"'+name.replaceAll('"','""')+'"';
// Pending UI/outbox caches may expire normally; never exempt financial, quota,
// permanent request/update identities, contacts, category or revision records.
const ephemeral=new Set(['expense_drafts','phase2_drafts','phase25_actions','phase25_input','phase26_web_reviews','telegram_jobs']);
const relations=capture.inventory.relations.filter(r=>['r','v'].includes(r.kind)&&!ephemeral.has(r.name));
let sql="begin isolation level repeatable read read only;set local timezone='UTC';set local search_path=pg_catalog;\n";
for(const relation of relations){const columns=capture.inventory.columns.filter(c=>c.table===relation.name).map(c=>ident(c.name));sql+=`select jsonb_build_object('name','${relation.name}','fingerprint',jsonb_build_object('count',count(*)::text,'md5',md5(coalesce(string_agg(to_jsonb(t)::text,E'\\n' order by to_jsonb(t)::text collate pg_catalog."C"),''))))::text from(select ${columns.join(',')} from public.${ident(relation.name)}) t;\n`;}
sql+='rollback;';
try{
 const output=execFileSync(resolve('private/postgresql17/pgsql/bin/psql.exe'),['-X','-w','-qAt','-v','ON_ERROR_STOP=1','-v','VERBOSITY=sqlstate','--dbname=service=expensetracker_source'],{env,input:sql,encoding:'utf8',windowsHide:true,maxBuffer:64*1024*1024,stdio:['pipe','pipe','pipe']});
 const actual=output.trim().split('\n').filter(Boolean).map(line=>JSON.parse(line)),differences=actual.filter(row=>JSON.stringify(row.fingerprint)!==JSON.stringify(capture.original[row.name])).map(row=>row.name);
 await mkdir('private/phase261/release',{recursive:true});await writeFile(`private/phase261/release/preservation-${label}.json`,JSON.stringify({checkedAt:new Date().toISOString(),stamp,readOnly:true,originalRelationsChecked:actual.length,excludedEphemeralCaches:[...ephemeral],differences,preserved:differences.length===0},null,2));
 assert.equal(differences.length,0,'Original records changed; stop and inspect private evidence.');
 console.log(`PASS ${actual.length} original financial/directory/category/revision/quota/permanent replay relations match the fresh sealed baseline. Ephemeral caches excluded only from cross-time drift, not guarded in-transaction preservation.`);
}catch{console.error('Read-only preservation check failed; STOP. Inspect private evidence. No row/secret output or automatic retry.');process.exitCode=1;}
