begin;
-- Every web entry now requires an explicit confirmation. Prepare may persist
-- only an ephemeral review; canonical financial posting stays in web_finish.
-- Existing saved request replay and all guards/duplicate evidence are retained.
create or replace function public.phase26_web_prepare(p_owner uuid,p_source text,p_action text,p_payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare prior public.phase25_requests%rowtype; pending public.phase26_web_reviews%rowtype; evidence jsonb:='[]'; item jsonb; guard jsonb;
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

revoke all on function public.phase26_web_prepare(uuid,text,text,jsonb) from public,anon,service_role;
grant execute on function public.phase26_web_prepare(uuid,text,text,jsonb) to authenticated;
create function public.phase26_web_confirm(p_owner uuid,p_token uuid,p_cancel boolean default false,p_duplicate_ids jsonb default '[]') returns jsonb
language plpgsql security definer set search_path='' as $$
declare row public.phase26_web_reviews%rowtype; payload jsonb; fresh jsonb; saved jsonb; evidence jsonb;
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
  -- A matching purchase may arrive via Telegram or another reviewed draft
  -- after Prepare. Compare explicit client acknowledgement to CURRENT evidence
  -- while holding the canonical owner locks. Persisting a warning is not consent:
  -- a lost warning response retried with old/empty IDs must warn again.
  if row.action='personal_add' then
    select coalesce(jsonb_agg(to_jsonb(m)),'[]') into evidence from (
      select e.id,r.description,r.note,r.category,r.occurred_on,r.paise::text
      from public.expenses e join public.expense_revisions r on r.expense_id=e.id and r.version=e.current_version
      join public.expense_revisions first on first.expense_id=e.id and first.version=1
      where e.owner_id=p_owner and r.action<>'void' and first.recorded_at>=clock_timestamp()-interval '5 minutes'
        and r.paise=(row.payload->'items'->0->>'paise')::bigint
        and r.occurred_on=(row.payload->'items'->0->>'occurred_on')::date
        and r.category_id=(row.payload->'items'->0->>'category_id')::uuid
        and public.phase25_normalize(r.description)=public.phase25_normalize(row.payload->'items'->0->>'description')
      order by first.recorded_at desc,e.id limit 1) m;
    if jsonb_array_length(evidence)>0 and (jsonb_typeof(p_duplicate_ids) is distinct from 'array'
      or p_duplicate_ids is distinct from (select jsonb_agg(x->'id') from jsonb_array_elements(evidence) x)) then
      update public.phase26_web_reviews set duplicates=evidence where id=row.id;
      return jsonb_build_object('status','pending','token',row.id,'duplicates',evidence,'dependencies',row.guard,'balances',row.guard->'balances',
        'message','A matching expense already exists. Check it before choosing Save anyway.');
    end if;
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

create or replace function public.phase26_web_finish(p_owner uuid,p_token uuid,p_cancel boolean default false) returns jsonb
language sql security definer set search_path='' as $$
  select public.phase26_web_confirm(p_owner,p_token,p_cancel,'[]'::jsonb)
$$;
revoke all on function public.phase26_web_confirm(uuid,uuid,boolean,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.phase26_web_confirm(uuid,uuid,boolean,jsonb) to authenticated;

-- Fail closed if a new client is used before this additive migration.
create function public.phase26_review_policy(p_owner uuid) returns integer
language plpgsql stable security definer set search_path='' as $$
begin
  perform public.phase25_authorize(p_owner);
  return 2;
end $$;
revoke all on function public.phase26_review_policy(uuid) from public,anon,authenticated,service_role;
grant execute on function public.phase26_review_policy(uuid) to authenticated;
notify pgrst, 'reload schema';
commit;
