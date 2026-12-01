// Read-only export compatibility on an isolated upgraded restore. No row output.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const stamp=process.argv[2];assert.match(stamp??'',/^\d{8}T\d{6}Z$/u);
const restored=JSON.parse(await readFile('private/production-recovery/'+stamp+'/restore-evidence.json','utf8'));
assert.equal(restored.target,'phase26_production_restore_'+stamp.toLowerCase());assert.equal(restored.exactOriginalTableAndViewFingerprints,true);
const adapter=await import(pathToFileURL(resolve('private/phase26-rollback/src/domain/recovery.ts')).href);
const env={...process.env,PGPASSFILE:resolve('private/native-pg17/pgpass.conf')};
for(const name of ['PGPASSWORD','PGSERVICE','PGSERVICEFILE','PGDATABASE','PGHOST','PGPORT','PGUSER'])delete env[name];
function sql(body){return execFileSync(resolve('private/postgresql17/pgsql/bin/psql.exe'),['-X','-w','-qAt','-v','ON_ERROR_STOP=1','-h','127.0.0.1','-p','55432','-U','expense_local_admin','-d',restored.target],{env,input:body,encoding:'utf8',windowsHide:true,maxBuffer:64*1024*1024,stdio:['pipe','pipe','pipe']}).trim().split('\n').at(-1);}
try{
 const owners=JSON.parse(sql("begin read only;select coalesce(jsonb_agg(id),'[]')::text from auth.users;rollback;"));
 for(const owner of owners){assert.match(owner,/^[0-9a-f-]{36}$/u);
  const snapshot=JSON.parse(sql(`begin read only;set local timezone='UTC';set local role authenticated;select set_config('request.jwt.claim.sub','${owner}',true);select public.phase25_recovery_snapshot('${owner}')::text;rollback;`));
  assert.equal(snapshot.schema_version,14);const bundle=adapter.recoveryBundle(snapshot,owner);adapter.verifyBundle(bundle,owner);
  for(const scope of Object.keys(adapter.csvScopes))assert.ok(adapter.csvExport(snapshot,scope,owner).startsWith('\ufeff'));
 }
 await writeFile('private/phase26/release/rollback-export-evidence.json',JSON.stringify({checkedAt:new Date().toISOString(),source:'cd84ac9 plus current src/domain/recovery.ts only',isolated:true,jsonAndAllCsvScopes:true,ownerCount:owners.length,schema:14},null,2));
 console.log('PASS isolated upgraded-owner JSON/checksum and every CSV scope with the actual rollback adapter; no rows logged.');
}catch{console.error('Rollback export compatibility failed; no rows or credentials logged.');process.exitCode=1;}
