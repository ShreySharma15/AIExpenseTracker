begin;

-- Ephemeral owner-only web reviews. Never exported as ledger data; native
-- encrypted public-schema backups still include them. No public reset/write API.
create table public.phase26_web_reviews(
  id uuid primary key default gen_random_uuid(),owner_id uuid not null references auth.users(id),source_key text not null,
  action text not null,payload jsonb not null,guard jsonb not null,duplicates jsonb not null default '[]',
  state text not null default 'pending' check(state in ('pending','saved','cancelled','expired','stale')),
  result jsonb,created_at timestamptz not null default clock_timestamp(),expires_at timestamptz not null default clock_timestamp()+interval '30 minutes',
  unique(owner_id,source_key),check(length(source_key) between 1 and 140),check(octet_length(payload::text)<=65536)
);
alter table public.phase26_web_reviews enable row level security;
create policy owner_read on public.phase26_web_reviews for select to authenticated using(owner_id=auth.uid());
revoke all on public.phase26_web_reviews from public,anon,authenticated,service_role;
create index phase26_web_review_expiry on public.phase26_web_reviews(owner_id,expires_at);

-- Snapshot authoritative dependencies, never a client-supplied stale guard.
create function public.phase26_web_guard(p_owner uuid,p_action text,p_payload jsonb) returns jsonb
language sql stable security definer set search_path='' as $$
 with ids as (
  select (p_payload->>'person')::uuid id where p_payload->>'person' is not null
  union select (p_payload->>'payer')::uuid where p_payload->>'payer' is not null
  union select (s->>'person_id')::uuid from jsonb_array_elements(coalesce(p_payload->'shares','[]')) s where s->>'person_id' is not null
  union select o.person_id from public.phase2_obligations o join jsonb_array_elements(coalesce(p_payload->'allocations','[]')) a on o.id=(a->>'obligation_id')::uuid where o.owner_id=p_owner
 ) select jsonb_build_object(
  'people',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'name',p.display_name,'archived',p.archived_at) order by p.id) from public.people p join ids on ids.id=p.id where p.owner_id=p_owner),'[]'::jsonb),
  'balances',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'receivable',coalesce(b.receivable_paise,'0'),'payable',coalesce(b.payable_paise,'0')) order by p.id) from public.people p join ids on ids.id=p.id left join public.phase2_balances b on b.owner_id=p_owner and b.person_id=p.id where p.owner_id=p_owner),'[]'::jsonb),
  'group',(select jsonb_build_object('id',g.id,'name',g.name,'archived',g.archived_at,'members',coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'name',p.display_name,'archived',p.archived_at is not null) order by m.position) from public.expense_group_members m join public.people p on p.owner_id=m.owner_id and p.id=m.person_id where m.owner_id=p_owner and m.group_id=g.id),'[]'::jsonb)) from public.expense_groups g where g.owner_id=p_owner and g.id=(p_payload->>'group')::uuid),
  'category',(select jsonb_build_object('id',c.id,'name',c.name,'archived',c.archived_at) from public.expense_categories c where c.owner_id=p_owner and c.id=coalesce((p_payload->>'category_id')::uuid,(select category_id from public.category_labels l where l.owner_id=p_owner and l.label=public.phase25_normalize(p_payload->>'category')))),
  'personal_categories',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'name',c.name,'archived',c.archived_at) order by c.id) from public.expense_categories c where c.owner_id=p_owner and c.id in(select (item->>'category_id')::uuid from jsonb_array_elements(coalesce(p_payload->'items','[]')) item)),'[]'::jsonb),
  'obligations',coalesce((select jsonb_agg(jsonb_build_object('id',o.id,'remaining',o.remaining_paise) order by o.id) from public.phase2_open_obligations o join jsonb_array_elements(coalesce(p_payload->'allocations','[]')) a on o.id=(a->>'obligation_id')::uuid where o.owner_id=p_owner),'[]'::jsonb),
  'replacement',(select jsonb_build_object('id',e.id,'version',e.metadata_version,'voided',exists(select 1 from public.phase2_voids v where v.owner_id=p_owner and v.event_id=e.id)) from public.phase2_events e where e.owner_id=p_owner and e.id=(p_payload->>'replaces')::uuid),
  'action',p_action)
$$;

create function public.phase26_web_prepare(p_owner uuid,p_source text,p_action text,p_payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare prior public.phase25_requests%rowtype; pending public.phase26_web_reviews%rowtype; evidence jsonb:='[]'; item jsonb; guard jsonb; saved jsonb;
begin
  perform public.phase25_authorize(p_owner);
  if p_action is null or p_action not in ('personal_add','shared','lend','borrow','receive','repay','net')
    or p_source is null or p_source not like 'web26:%' or length(p_source)>140 or jsonb_typeof(p_payload) is distinct from 'object' or octet_length(p_payload::text)>65536 then
    raise exception 'Invalid web request' using errcode='22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('phase25:'||p_owner::text,0));
  perform pg_advisory_xact_lock(hashtextextended('phase2:'||p_owner::text,0));
  select * into prior from public.phase25_requests where owner_id=p_owner and source_key=p_source;
  if found then
    if prior.action='closed' then return jsonb_build_object('status','closed'); end if;
    if prior.action<>p_action or prior.payload<>p_payload then raise exception 'Request changed' using errcode='22023'; end if;
    return jsonb_build_object('status','saved','result',prior.result);
  end if;
  select * into pending from public.phase26_web_reviews where owner_id=p_owner and source_key=p_source;
  if found then
    if pending.action<>p_action or pending.payload<>p_payload then raise exception 'Request changed' using errcode='22023'; end if;
    if pending.state='pending' and pending.expires_at<=clock_timestamp() then
      update public.phase26_web_reviews set state='expired' where id=pending.id;
      insert into public.phase25_requests(owner_id,source_key,action,payload,result) values(p_owner,p_source,'closed','{}','{"status":"expired"}') on conflict do nothing;
      return jsonb_build_object('status','expired');
    end if;
    return jsonb_build_object('status',case when pending.state='pending' and pending.expires_at<=clock_timestamp() then 'expired' else pending.state end,'token',pending.id,'duplicates',pending.duplicates,'result',pending.result,'balances',pending.guard->'balances','dependencies',pending.guard);
  end if;
  if p_action='personal_add' then
    if jsonb_typeof(p_payload->'items') is distinct from 'array' or jsonb_array_length(p_payload->'items')<>1 then raise exception 'One personal entry required' using errcode='22023'; end if;
    perform public.phase25_validate_personal(p_owner,p_payload->'items');item:=p_payload->'items'->0;
    select coalesce(jsonb_agg(to_jsonb(m)),'[]') into evidence from(
      select e.id,r.description,r.note,r.category,r.occurred_on,r.paise::text from public.expenses e join public.expense_revisions r on r.expense_id=e.id and r.version=e.current_version
        join public.expense_revisions first on first.expense_id=e.id and first.version=1
      where e.owner_id=p_owner and r.action<>'void' and first.recorded_at>=clock_timestamp()-interval '5 minutes'
        and r.paise=(item->>'paise')::bigint and r.occurred_on=(item->>'occurred_on')::date and r.category_id=(item->>'category_id')::uuid
        and public.phase25_normalize(r.description)=public.phase25_normalize(item->>'description') order by first.recorded_at desc,e.id limit 1) m;
    if jsonb_array_length(evidence)=0 then
      saved:=public.phase25_mutate(p_owner,p_source,p_action,p_payload);return jsonb_build_object('status','saved','result',saved);
    end if;
  end if;
  if p_action in ('receive','repay','net') then
    if p_payload->>'person' is null or jsonb_typeof(p_payload->'allocations') is distinct from 'array' or jsonb_array_length(p_payload->'allocations') not between 1 and 20
      or exists(select 1 from jsonb_array_elements(p_payload->'allocations') a where not exists(
        select 1 from public.phase2_open_obligations o where o.owner_id=p_owner and o.id=(a->>'obligation_id')::uuid and o.person_id=(p_payload->>'person')::uuid
          and o.remaining_paise::numeric>=(a->>'paise')::numeric and (a->>'paise')::numeric>0
          and(p_action='net' or o.direction=case p_action when 'receive' then 'receivable' else 'payable' end))) then
      raise exception 'Allocation does not match the selected person or outstanding amount' using errcode='22023';
    end if;
  end if;
  guard:=public.phase26_web_guard(p_owner,p_action,p_payload);
  if (p_payload->>'replaces' is not null and (
    guard->'replacement'->>'voided' is distinct from 'false'
    or guard->'replacement'->>'id' is distinct from p_payload->'expected'->'replacement'->>'id'
    or guard->'replacement'->>'version' is distinct from p_payload->'expected'->'replacement'->>'version'))
  or (p_payload ? 'expected' and (
    exists(select 1 from jsonb_array_elements(p_payload->'expected'->'people') expected where not exists(
      select 1 from public.people p where p.owner_id=p_owner and p.id=(expected->>'id')::uuid and p.display_name=expected->>'name' and(p.archived_at is not null)=(expected->>'archived')::boolean))
    or(p_payload->'expected'->'group'<>'null'::jsonb and (
      guard->'group'->>'name' is distinct from p_payload->'expected'->'group'->>'name'
      or coalesce((select jsonb_agg(m->'id' order by ord) from jsonb_array_elements(guard->'group'->'members') with ordinality x(m,ord)),'[]') is distinct from p_payload->'expected'->'group'->'members'))
  )) then
    insert into public.phase25_requests(owner_id,source_key,action,payload,result) values(p_owner,p_source,'closed','{}','{"status":"stale"}') on conflict do nothing;
    return jsonb_build_object('status','stale','dependencies',guard,'balances',guard->'balances');
  end if;
  insert into public.phase26_web_reviews(owner_id,source_key,action,payload,guard,duplicates) values(p_owner,p_source,p_action,p_payload,guard,evidence) returning * into pending;
  return jsonb_build_object('status','pending','token',pending.id,'duplicates',evidence,'balances',guard->'balances','dependencies',guard);
end $$;

create function public.phase26_web_finish(p_owner uuid,p_token uuid,p_cancel boolean default false) returns jsonb
language plpgsql security definer set search_path='' as $$
declare row public.phase26_web_reviews%rowtype; payload jsonb; fresh jsonb; saved jsonb;
begin
  perform public.phase25_authorize(p_owner);
  perform pg_advisory_xact_lock(hashtextextended('phase25:'||p_owner::text,0));
  perform pg_advisory_xact_lock(hashtextextended('phase2:'||p_owner::text,0));
  select * into row from public.phase26_web_reviews where owner_id=p_owner and id=p_token for update;
  if not found then return jsonb_build_object('status','closed'); end if;
  if row.state='saved' then return jsonb_build_object('status','saved','result',row.result); end if;
  if row.state<>'pending' then return jsonb_build_object('status',row.state); end if;
  if p_cancel then
    update public.phase26_web_reviews set state='cancelled' where id=row.id;
    insert into public.phase25_requests(owner_id,source_key,action,payload,result) values(p_owner,row.source_key,'closed','{}','{"status":"cancelled"}') on conflict do nothing;
    return jsonb_build_object('status','cancelled');
  end if;
  if row.expires_at<=clock_timestamp() then
    update public.phase26_web_reviews set state='expired' where id=row.id;
    insert into public.phase25_requests(owner_id,source_key,action,payload,result) values(p_owner,row.source_key,'closed','{}','{"status":"expired"}') on conflict do nothing;
    return jsonb_build_object('status','expired');
  end if;
  -- Legacy owner metadata writers do not all take the advisory owner lock.
  -- Lock canonical parent rows before re-reading the guard, including real
  -- row waits; a rename/group change cannot slip between review and posting.
  perform 1 from public.people p where p.owner_id=p_owner and p.id in(select (x->>'id')::uuid from jsonb_array_elements(row.guard->'people') x) order by p.id for share;
  perform 1 from public.expense_groups g where g.owner_id=p_owner and g.id=(row.guard->'group'->>'id')::uuid for update;
  if row.guard is distinct from public.phase26_web_guard(p_owner,row.action,row.payload) then
    update public.phase26_web_reviews set state='stale' where id=row.id;
    insert into public.phase25_requests(owner_id,source_key,action,payload,result) values(p_owner,row.source_key,'closed','{}','{"status":"stale"}') on conflict do nothing;
    return jsonb_build_object('status','stale','dependencies',public.phase26_web_guard(p_owner,row.action,row.payload));
  end if;
  payload:=row.payload;
  if jsonb_typeof(coalesce(payload->'new_people','[]'))<>'array' or jsonb_array_length(coalesce(payload->'new_people','[]'))>19 then raise exception 'Invalid participants' using errcode='22023'; end if;
  for fresh in select * from jsonb_array_elements(coalesce(payload->'new_people','[]')) loop
    if exists(select 1 from public.people p where p.owner_id=p_owner and p.archived_at is null and (
      public.phase25_normalize(p.display_name)=public.phase25_normalize(fresh->>'name') or exists(select 1 from public.person_aliases a where a.owner_id=p_owner and a.person_id=p.id and public.phase25_normalize(a.alias)=public.phase25_normalize(fresh->>'name')))) then
      raise exception 'Participant now matches a saved contact; choose explicitly' using errcode='40001';
    end if;
    insert into public.people(id,owner_id,display_name,is_saved) values((fresh->>'id')::uuid,p_owner,btrim(fresh->>'name'),false);
  end loop;
  -- The canonical payload keeps staged contact identities for replay integrity;
  -- canonical financial functions ignore the extra metadata field.
  saved:=public.phase25_mutate(p_owner,row.source_key,row.action,payload);
  update public.phase26_web_reviews set state='saved',result=saved where id=row.id;
  return jsonb_build_object('status','saved','result',saved);
end $$;

create function public.phase26_web_status(p_owner uuid,p_token uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  perform public.phase25_authorize(p_owner);
  return coalesce((select jsonb_build_object('action',action,'state',state) from public.phase26_web_reviews where owner_id=p_owner and id=p_token),'{}'::jsonb);
end $$;

create function public.phase26_web_cleanup(p_owner uuid) returns void language plpgsql security definer set search_path='' as $$
begin
  perform public.phase25_bot_authorize(p_owner);
  perform pg_advisory_xact_lock(hashtextextended('phase25:'||p_owner::text,0));
  insert into public.phase25_requests(owner_id,source_key,action,payload,result)
    select owner_id,source_key,'closed','{}','{"status":"closed"}' from public.phase26_web_reviews
    where owner_id=p_owner and expires_at<clock_timestamp()-interval '7 days' on conflict do nothing;
  delete from public.phase26_web_reviews where owner_id=p_owner and expires_at<clock_timestamp()-interval '7 days';
end $$;

revoke all on function public.phase26_web_guard(uuid,text,jsonb),public.phase26_web_prepare(uuid,text,text,jsonb),public.phase26_web_finish(uuid,uuid,boolean),public.phase26_web_status(uuid,uuid),public.phase26_web_cleanup(uuid) from public,anon,authenticated,service_role;
grant execute on function public.phase26_web_prepare(uuid,text,text,jsonb),public.phase26_web_finish(uuid,uuid,boolean),public.phase26_web_status(uuid,uuid) to authenticated;
grant execute on function public.phase26_web_cleanup(uuid) to service_role;
-- Atomic, version-bound correction including recovery of a committed lost response.
create function public.phase26_personal_edit(p_owner uuid,p_id uuid,p_version integer,p_patch jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare prior public.phase25_requests%rowtype; source text:='web25:edit:'||p_id::text||':'||p_version::text; original public.expense_revisions%rowtype; saved jsonb;
begin
 perform public.phase25_authorize(p_owner);
 perform pg_advisory_xact_lock(hashtextextended('phase25:'||p_owner::text,0));
 select * into prior from public.phase25_requests where owner_id=p_owner and source_key=source;
 if found then
  if prior.action<>'personal_edit' or prior.payload->'patch' is distinct from p_patch or prior.payload->>'id' is distinct from p_id::text or prior.payload->>'version' is distinct from p_version::text then raise exception 'Correction request changed' using errcode='22023';end if;
  return jsonb_build_object('status','saved','result',prior.result);
 end if;
 select r.* into original from public.expenses e join public.expense_revisions r on r.expense_id=e.id and r.version=e.current_version where e.owner_id=p_owner and e.id=p_id for update of e;
 if not found or original.version<>p_version or original.action='void' then return '{"status":"stale"}'::jsonb;end if;
 saved:=public.phase25_mutate(p_owner,source,'personal_edit',jsonb_build_object('id',p_id,'version',p_version,'patch',p_patch,'learn',original.category_id is distinct from (p_patch->>'category_id')::uuid));
 return jsonb_build_object('status','saved','result',saved);
end $$;
revoke all on function public.phase26_personal_edit(uuid,uuid,integer,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.phase26_personal_edit(uuid,uuid,integer,jsonb) to authenticated;
commit;
