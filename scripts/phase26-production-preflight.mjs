// Release metadata only: no credentials, Vault values or financial rows in output.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const env={...process.env,PGSERVICEFILE:resolve('private/pg_service.conf'),PGPASSFILE:resolve('private/pgpass.conf'),PGAPPNAME:'phase26-release-readonly'};
for(const key of ['PGPASSWORD','PGDATABASE','PGHOST','PGPORT','PGUSER','PGSERVICE'])delete env[key];
const sql=`begin isolation level repeatable read read only;
select jsonb_build_object(
 'checkedAt',clock_timestamp(),
 'readOnly',current_setting('transaction_read_only')='on',
 'allPublicTablesRLS',(select bool_and(c.relrowsecurity) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r'),
 'cliHistoryTable',to_regclass('supabase_migrations.schema_migrations') is not null,
 'phase25Recovery',to_regprocedure('public.phase25_recovery_snapshot(uuid)') is not null,
 'phase26Read',to_regprocedure('public.phase26_read(uuid,date,date,jsonb,integer,integer)') is not null,
 'phase26Reviews',to_regclass('public.phase26_web_reviews') is not null,
 'phase26Catalog',to_regprocedure('public.phase26_catalog(uuid)') is not null,
 'phase26Confirmation',to_regprocedure('public.phase26_web_confirm(uuid,uuid,boolean,jsonb)') is not null,
 'phase26Policy',to_regprocedure('public.phase26_review_policy(uuid)') is not null,
 'telegramPendingJobs',(select count(*) from public.telegram_jobs where stage in('process','send')),
 'telegramRecentFailedJobs',(select count(*) from public.telegram_jobs where stage='failed' and updated_at>now()-interval '1 hour'),
 'recoveryJob',(select jsonb_build_object('schedule',schedule,'active',active,'vaultNamesOnly',command like '%expense_tracker_recovery_url%' and command like '%expense_tracker_cron_secret%') from cron.job where jobname='expense-tracker-telegram-recovery'),
 'recoveryDestinationMatches',exists(select 1 from vault.decrypted_secrets where name='expense_tracker_recovery_url' and decrypted_secret='https://expensetracker-psi-bay.vercel.app/api/internal/recovery'),
 'recentRecoveryHttp',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from(select created,status_code,timed_out,(content::jsonb->>'failed')::int failed from net._http_response where created>now()-interval '10 minutes' and content ~ '^\\{"processed":[0-9]+,"failed":[0-9]+\\}$' order by created desc limit 5) x),
 'recentCronRuns',(select coalesce(jsonb_agg(to_jsonb(x)),'[]') from(select d.status,d.start_time,d.end_time from cron.job_run_details d join cron.job j on d.jobid=j.jobid where j.jobname='expense-tracker-telegram-recovery' order by d.start_time desc limit 5) x)
)::text;
rollback;`;
try{
 const output=execFileSync(resolve('private/postgresql17/pgsql/bin/psql.exe'),['-X','-w','-qAt','-v','ON_ERROR_STOP=1','--dbname=service=expensetracker_source'],{env,input:sql,encoding:'utf8',windowsHide:true,stdio:['pipe','pipe','pipe']});
 const data=JSON.parse(output.trim());
 await mkdir('private/phase26/release',{recursive:true});await writeFile('private/phase26/release/production-preflight.json',JSON.stringify(data,null,2));
 assert.equal(data.readOnly,true);assert.equal(data.allPublicTablesRLS,true);
 assert.equal(data.recoveryDestinationMatches,true);assert.equal(data.recoveryJob?.active,true);assert.equal(data.recoveryJob?.schedule,'* * * * *');
 assert.equal(data.telegramPendingJobs,0);assert.equal(data.telegramRecentFailedJobs,0);
 assert.ok(data.recentRecoveryHttp.length===5&&data.recentRecoveryHttp.every(r=>r.status_code===200&&!r.timed_out&&r.failed===0),'Five healthy recovery HTTP responses required');
 console.log(JSON.stringify(data));
}catch{console.error('Production preflight failed. No retry, row/secret output or mutation. Inspect private evidence if written.');process.exitCode=1;}
