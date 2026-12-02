// Read-only capture of uniquely marked pending test reviews, encrypted locally.
import {execFileSync} from 'node:child_process';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {encryptBackup,decryptBackup} from '../src/server/exports/encryption.ts';
import {validateSnapshot} from '../src/domain/recovery.ts';
try{
 process.loadEnvFile('.env.local');const owner=process.env.APP_OWNER_USER_ID;if(!/^[a-f0-9-]{36}$/u.test(owner??''))throw Error('Owner');
 const folder='private/phase26/release',key=await readFile(join(process.env.LOCALAPPDATA,'ExpenseTrackerRecoveryKeys','20261201T175600Z','archive.key'));
 const baseline=validateSnapshot(JSON.parse(decryptBackup(await readFile(join(folder,'hosted-baseline.enc')),key)),owner);
 const env={...process.env,PGSERVICEFILE:resolve('private/pg_service.conf'),PGPASSFILE:resolve('private/pgpass.conf'),PGAPPNAME:'phase26-cleanup-review-readonly'};
 for(const name of ['PGPASSWORD','PGSERVICE','PGDATABASE','PGHOST','PGPORT','PGUSER'])delete env[name];
 const sql=`begin isolation level repeatable read read only;set local timezone='UTC';select coalesce(jsonb_agg(to_jsonb(r) order by r.id),'[]')::text from public.phase26_web_reviews r where owner_id='${owner}' and state='pending' and (payload->>'description' like 'Phase26Test20261202A%' or exists(select 1 from jsonb_array_elements(coalesce(payload->'items','[]')) i where i->>'description' like 'Phase26Test20261202A%'));rollback;`;
 const output=execFileSync(resolve('private/postgresql17/pgsql/bin/psql.exe'),['-X','-w','-qAt','-v','ON_ERROR_STOP=1','-v','VERBOSITY=sqlstate','--dbname=service=expensetracker_source'],{env,input:sql,encoding:'utf8',maxBuffer:8*1024*1024,windowsHide:true,stdio:['pipe','pipe','pipe']});
 const rows=JSON.parse(output.trim());
 for(const row of rows)if(row.owner_id!==owner||Date.parse(row.created_at)<Date.parse(baseline.exported_at)||baseline.tables.phase25_requests.some(r=>r.source_key===row.source_key))throw Error('Review provenance');
 const bytes=Buffer.from(JSON.stringify(rows)),cipher=encryptBackup(bytes,key);if(!decryptBackup(cipher,key).equals(bytes))throw Error('Cipher');
 await writeFile(join(folder,'hosted-cleanup-reviews.enc'),cipher,{mode:0o600});
 console.log('PASS read-only pending synthetic review capture encrypted; count='+rows.length+'. No payloads or credentials logged.');
}catch{console.error('Read-only test-review capture failed safely. No mutation or sensitive diagnostic output.');process.exitCode=1;}
