// Read-only production preservation baseline. Financial contents stay encrypted.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {encryptBackup,decryptBackup} from '../src/server/exports/encryption.ts';
import {validateSnapshot,canonical,recoveryTables,recoveryBundle} from '../src/domain/recovery.ts';
const mode=process.argv[2];assert.ok(['capture','verify'].includes(mode));
process.loadEnvFile('.env.local');const owner=process.env.APP_OWNER_USER_ID;assert.match(owner??'',/^[0-9a-f-]{36}$/iu);
const folder='private/phase26/release',baseline=join(folder,'hosted-baseline.enc');
const key=await readFile(join(process.env.LOCALAPPDATA,'ExpenseTrackerRecoveryKeys','20261201T175600Z','archive.key'));
const env={...process.env,PGSERVICEFILE:resolve('private/pg_service.conf'),PGPASSFILE:resolve('private/pgpass.conf'),PGAPPNAME:'phase26-acceptance-readonly'};
for(const name of ['PGPASSWORD','PGSERVICE','PGDATABASE','PGHOST','PGPORT','PGUSER'])delete env[name];
try{
 const output=execFileSync(resolve('private/postgresql17/pgsql/bin/psql.exe'),['-X','-w','-qAt','-v','ON_ERROR_STOP=1','--dbname=service=expensetracker_source'],{env,input:`begin isolation level repeatable read read only;set local timezone='UTC';set local role authenticated;select set_config('request.jwt.claim.sub','${owner}',true);select public.phase25_recovery_snapshot('${owner}')::text;rollback;`,encoding:'utf8',maxBuffer:64*1024*1024,windowsHide:true,stdio:['pipe','pipe','pipe']});
 const actual=validateSnapshot(JSON.parse(output.trim().split('\n').at(-1)),owner);
 if(mode==='capture'){
  const bytes=Buffer.from(JSON.stringify(actual)),cipher=encryptBackup(bytes,key);assert.ok(decryptBackup(cipher,key).equals(bytes));
  await writeFile(baseline,cipher,{flag:'wx',mode:0o600});
  console.log('PASS encrypted hosted acceptance baseline captured read-only; no financial contents logged.');
 }else{
  const before=validateSnapshot(JSON.parse(decryptBackup(await readFile(baseline),key)),owner),changed=[];
  for(const table of recoveryTables){const rows=new Set(actual.tables[table].map(canonical));if(before.tables[table].some(row=>!rows.has(canonical(row))))changed.push(table);}
  await writeFile(join(folder,'hosted-preservation.json'),JSON.stringify({checkedAt:new Date().toISOString(),originalRowsPreserved:changed.length===0,changedTables:changed,newRowsAllowed:true,policy:'Every original logical row must remain exact; newly added legitimate or synthetic audit rows allowed. Operational cached callback responses are excluded by the canonical snapshot.'},null,2));
  assert.deepEqual(changed,[]);console.log('PASS every original hosted-baseline financial/metadata/quota/replay row preserved; new rows allowed.');
  const currentFile='hosted-current-'+Date.now()+'.enc',plain=Buffer.from(JSON.stringify(recoveryBundle(actual,owner))),cipher=encryptBackup(plain,key);
  assert.ok(decryptBackup(cipher,key).equals(plain));await writeFile(join(folder,currentFile),cipher,{flag:'wx',mode:0o600});
  await writeFile(join(folder,'hosted-current-evidence.json'),JSON.stringify({checkedAt:new Date().toISOString(),file:currentFile,originalRowsPreserved:true},null,2));
 }
}catch{console.error('Acceptance preservation check failed safely; inspect private evidence. No rows, owner IDs or credentials logged.');process.exitCode=1;}
