// Read-only inventory of the journal's synthetic scope, including a manually
// named repayment only when it allocates to the known synthetic loan contact.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const journal=JSON.parse(await readFile('private/phase26/release/hosted-journal.json','utf8'));
assert.equal(journal.prefix,'Phase26Test20261202A');
const person=journal.contacts.find(p=>p.name===journal.prefix+' Loan')?.id;
assert.match(person??'',/^[0-9a-f-]{36}$/u);
process.loadEnvFile('.env.local');const owner=process.env.APP_OWNER_USER_ID;assert.match(owner??'',/^[0-9a-f-]{36}$/iu);
const env={...process.env,PGSERVICEFILE:resolve('private/pg_service.conf'),PGPASSFILE:resolve('private/pgpass.conf'),PGAPPNAME:'phase26-hosted-inventory-readonly'};
for(const name of ['PGPASSWORD','PGSERVICE','PGDATABASE','PGHOST','PGPORT','PGUSER'])delete env[name];
const query=`begin isolation level repeatable read read only;set local timezone='UTC';set local role authenticated;select set_config('request.jwt.claim.sub','${owner}',true);
select jsonb_build_object(
'events',(select coalesce(jsonb_agg(to_jsonb(x) order by x.id),'[]') from(select e.id,e.kind,e.description,e.amount_paise::text,e.personal_paise::text,e.cash_paise::text,
exists(select 1 from public.phase2_voids v where v.owner_id=e.owner_id and v.event_id=e.id) voided,
(select coalesce(jsonb_agg(jsonb_build_object('person',s.person_id,'paise',s.paise::text) order by s.position),'[]') from public.phase2_shares s where s.event_id=e.id) shares,
(select coalesce(jsonb_agg(jsonb_build_object('obligation',o.id,'person',o.person_id,'source',o.event_id,'direction',o.direction,'paise',s.paise::text)),'[]') from public.phase2_settlements s join public.phase2_obligations o on o.owner_id=s.owner_id and o.id=s.obligation_id where s.event_id=e.id) allocations,
(select coalesce(jsonb_agg(jsonb_build_object('id',o.id,'person',o.person_id,'direction',o.direction,'paise',o.paise::text)),'[]') from public.phase2_obligations o where o.event_id=e.id) obligations
from public.phase2_events e where e.owner_id='${owner}' and(e.description like '${journal.prefix}%' or exists(select 1 from public.phase2_settlements s join public.phase2_obligations o on o.owner_id=s.owner_id and o.id=s.obligation_id where s.event_id=e.id and o.person_id='${person}')))x),
'loanOpen',(select coalesce(jsonb_agg(jsonb_build_object('id',o.id,'remaining',o.remaining_paise,'direction',o.direction)),'[]') from public.phase2_open_obligations o where o.owner_id='${owner}' and o.person_id='${person}'),
'metadata',jsonb_build_object(
'people',(select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'name',p.display_name,'archived',p.archived_at is not null,'aliases',(select coalesce(jsonb_agg(a.alias),'[]') from public.person_aliases a where a.owner_id=p.owner_id and a.person_id=p.id))),'[]') from public.people p where p.owner_id='${owner}' and p.id in('c82f70cb-9a98-4cb1-95de-9255e9c4f475','3bec4b7c-c3ce-4917-96f8-9859a51b3108','436bde85-aebb-4874-a89f-c9aeb1529c8a')),
'group',(select jsonb_build_object('id',g.id,'name',g.name,'archived',g.archived_at is not null) from public.expense_groups g where g.owner_id='${owner}' and g.id='668fb42b-6c02-47b6-b660-5ff02917af98'),
'category',(select jsonb_build_object('id',c.id,'name',c.name,'archived',c.archived_at is not null) from public.expense_categories c where c.owner_id='${owner}' and c.id='13ac8e3b-4860-4c36-b624-623c5b21461d')),
'reconciled',public.phase2_reconcile())::text;rollback;`;
try{
 const output=execFileSync(resolve('private/postgresql17/pgsql/bin/psql.exe'),['-X','-w','-qAt','-v','ON_ERROR_STOP=1','-v','VERBOSITY=sqlstate','--dbname=service=expensetracker_source'],{env,input:query,encoding:'utf8',maxBuffer:64*1024*1024,windowsHide:true,stdio:['pipe','pipe','pipe']});
 const data=JSON.parse(output.trim().split('\n').at(-1));assert.equal(data.reconciled,true);
 await writeFile('private/phase26/release/hosted-inventory.json',JSON.stringify(data,null,2));console.log(JSON.stringify(data));
}catch(error){console.error('Read-only synthetic inventory failed; SQLSTATE='+(/ERROR:\s*([A-Z0-9]{5})/u.exec(error.stderr?.toString()??'')?.[1]??'not-reported')+'. No rows/credentials logged on failure.');process.exitCode=1;}
