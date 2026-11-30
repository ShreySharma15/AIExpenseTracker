// Explicitly read-only production metadata. Never fetch financial rows or provider keys.
import {execFileSync} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const env={...process.env,PGSERVICEFILE:resolve('private/pg_service.conf'),PGPASSFILE:resolve('private/pgpass.conf'),PGAPPNAME:'phase26-readonly-preflight'};
delete env.PGPASSWORD;delete env.PGDATABASE;delete env.PGHOST;delete env.PGPORT;delete env.PGUSER;
const sql=`begin isolation level repeatable read read only;
select jsonb_build_object(
 'read_only',current_setting('transaction_read_only')='on',
 'schema_tables',(select count(*) from information_schema.tables where table_schema='public' and table_type='BASE TABLE'),
 'personal_active',(select count(*) from public.active_expenses),
 'shared_events',(select count(*) from public.phase2_events),
 'categories',(select count(*) from public.expense_categories),
 'flat_active',(select count(*) from public.expense_categories where name='Flat' and archived_at is null),
 'default_categories',(select count(*) from public.expense_categories where builtin_key is not null),
 'quota_rows',(select count(*) from public.ai_requests),
 'phase25_markers',to_regprocedure('public.phase25_history(uuid,date,date,text,uuid,integer,integer,boolean,text)') is not null
   and to_regprocedure('public.phase25_mutate(uuid,text,text,jsonb)') is not null,
 'flow_recovery_marker',exists(select 1 from pg_proc where pronamespace='public'::regnamespace and proname='phase25_complete_flow')
)::text;
rollback;`;
let metadata;
try{
 const out=execFileSync(resolve('private/postgresql17/pgsql/bin/psql.exe'),['-X','-w','-qAt','-v','ON_ERROR_STOP=1','--dbname=service=expensetracker_source'],{env,input:sql,encoding:'utf8',windowsHide:true,stdio:['pipe','pipe','pipe']});
 metadata=JSON.parse(out.trim());
}catch{console.error('Read-only metadata connection/query failed. No retry, secret output or mutation performed.');process.exit(1);}
const response=await fetch('https://expensetracker-psi-bay.vercel.app/',{redirect:'manual'});
metadata.public_dashboard_status=response.status;
metadata.anonymous_redirect_login=new URL(response.headers.get('location')||'/',response.url).pathname==='/login';
metadata.checked_at=new Date().toISOString();
await mkdir('private/phase26',{recursive:true});
await writeFile('private/phase26/baseline-metadata.json',JSON.stringify(metadata,null,2));
// Counts deliberately remain private; the public progress record contains no ledger payloads.
console.log(JSON.stringify({readOnly:metadata.read_only,publicAuthRedirect:metadata.anonymous_redirect_login,phase25Markers:metadata.phase25_markers,flatPreserved:metadata.flat_active>0,privateEvidence:'private/phase26/baseline-metadata.json'}));
