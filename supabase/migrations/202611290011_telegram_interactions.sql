begin;

create table public.phase25_actions (
  id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id),
  source_key text not null check(length(source_key) between 1 and 140), action text not null,
  payload jsonb not null check(octet_length(payload::text)<=65536), guard jsonb not null default '{}',
  preview text not null check(char_length(preview) between 1 and 3500),
  status text not null default 'pending' check(status in ('pending','saved','cancelled','used','stale')),
  choice text, result jsonb, expires_at timestamptz not null default clock_timestamp()+interval '30 minutes',
  created_at timestamptz not null default clock_timestamp(), unique(owner_id,source_key)
);
create table public.phase25_input (
  owner_id uuid primary key references auth.users(id), state jsonb not null check(octet_length(state::text)<=16384),
  expires_at timestamptz not null default clock_timestamp()+interval '30 minutes'
);
create table public.phase25_input_receipts (
  owner_id uuid not null references auth.users(id), source_key text not null check(length(source_key) between 1 and 140),
  result jsonb not null, created_at timestamptz not null default clock_timestamp(), primary key(owner_id,source_key)
);
create index phase25_actions_cleanup on public.phase25_actions(owner_id,expires_at);

create function public.phase25_bot_authorize(p_owner uuid) returns void language plpgsql stable set search_path='' as $$
begin
  if auth.role() is distinct from 'service_role' or p_owner is null then raise exception 'Unauthorized' using errcode='42501'; end if;
end $$;

create function public.phase25_guard(p_owner uuid,p_guard jsonb) returns boolean
language sql volatile security definer set search_path='' as $$
  select not exists(
    select 1 from jsonb_array_elements(coalesce(p_guard->'people','[]')) x where not exists(
      select 1 from public.people p where p.owner_id=p_owner and p.id=(x->>'id')::uuid and p.archived_at is null
        and p.display_name=x->>'name'))
    and not exists(select 1 from jsonb_array_elements(coalesce(p_guard->'obligations','[]')) x where not exists(
      select 1 from public.phase2_open_obligations o where o.owner_id=p_owner and o.id=(x->>'id')::uuid and o.remaining_paise=x->>'remaining'))
    and not exists(select 1 from jsonb_array_elements(coalesce(p_guard->'balances','[]')) x where
      coalesce((select b.receivable_paise from public.phase2_balances b where b.owner_id=p_owner and b.person_id=(x->>'id')::uuid),'0') is distinct from x->>'receivable'
      or coalesce((select b.payable_paise from public.phase2_balances b where b.owner_id=p_owner and b.person_id=(x->>'id')::uuid),'0') is distinct from x->>'payable')
    and not exists(select 1 from jsonb_array_elements(coalesce(p_guard->'categories','[]')) x where not exists(
      select 1 from public.expense_categories c where c.owner_id=p_owner and c.id=(x->>'id')::uuid and c.archived_at is null and c.name=x->>'name'))
    and (not (p_guard ? 'group') or exists(
      select 1 from public.expense_groups g where g.owner_id=p_owner and g.id=(p_guard->'group'->>'id')::uuid
        and g.archived_at is null and g.name=p_guard->'group'->>'name'
        and coalesce((select jsonb_agg(m.person_id::text order by m.position) from public.expense_group_members m where m.owner_id=p_owner and m.group_id=g.id),'[]'::jsonb)=p_guard->'group'->'members'))
    and not exists(select 1 from jsonb_array_elements(coalesce(p_guard->'personal','[]')) x where not exists(
      select 1 from public.active_expenses e where e.owner_id=p_owner and e.id=(x->>'id')::uuid and e.version=(x->>'version')::integer))
    and not exists(select 1 from jsonb_array_elements(coalesce(p_guard->'events','[]')) x where not exists(
      select 1 from public.phase2_events e where e.owner_id=p_owner and e.id=(x->>'id')::uuid
        and e.metadata_version=(x->>'version')::integer and not exists(select 1 from public.phase2_voids v where v.owner_id=p_owner and v.event_id=e.id)))
$$;

create function public.phase25_prune(p_owner uuid) returns void language plpgsql security definer set search_path='' as $$
begin
  perform public.phase25_bot_authorize(p_owner);
  insert into public.phase25_requests(owner_id,source_key,action,payload,result)
    select owner_id,source_key,'closed','{}','{"status":"closed"}' from public.phase25_actions
    where owner_id=p_owner and action<>'controls' and expires_at<clock_timestamp()-interval '7 days'
    on conflict do nothing;
  delete from public.phase25_actions where owner_id=p_owner and expires_at<clock_timestamp()-interval '7 days';
  delete from public.phase25_input where owner_id=p_owner and expires_at<=clock_timestamp();
  delete from public.phase25_input_receipts where owner_id=p_owner and created_at<clock_timestamp()-interval '7 days';
end $$;

create function public.phase25_stage(p_owner uuid,p_source text,p_action text,p_payload jsonb,p_preview text,p_guard jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare row public.phase25_actions%rowtype; previous public.phase25_requests%rowtype; fresh uuid; active_input public.phase25_input%rowtype;
begin
  perform public.phase25_bot_authorize(p_owner);
  perform pg_advisory_xact_lock(hashtextextended('phase25:'||p_owner::text,0));
  perform public.phase25_prune(p_owner);
  select * into previous from public.phase25_requests where owner_id=p_owner and source_key=p_source;
  if found then return jsonb_build_object('status',case when previous.action='closed' then 'closed' else 'saved' end,'result',previous.result,'action',previous.action); end if;
  if p_action not in ('personal_add','personal_edit','personal_void','shared','lend','borrow','receive','repay','net','void','note',
    'controls','flow','person_add','person_edit','person_archive','alias_add','alias_remove','group','group_archive','category_add','category_rename','category_archive','category_alias','forget')
    or jsonb_typeof(p_payload) is distinct from 'object' or jsonb_typeof(p_guard) is distinct from 'object' then
    raise exception 'Invalid review action' using errcode='22023';
  end if;
  if p_action='flow' and coalesce((p_payload->>'await_input')::boolean,false)
    and not exists(select 1 from public.phase25_actions where owner_id=p_owner and source_key=p_source) then
    select * into active_input from public.phase25_input where owner_id=p_owner and expires_at>clock_timestamp() for update;
    if found and (not(active_input.state ? 'flow_token') or active_input.state->>'flow_token' is distinct from p_guard->>'_parent') then return jsonb_build_object('status','busy'); end if;
  end if;
  insert into public.phase25_actions(owner_id,source_key,action,payload,preview,guard)
    values(p_owner,p_source,p_action,p_payload,p_preview,p_guard) on conflict(owner_id,source_key) do nothing returning id into fresh;
  select * into row from public.phase25_actions where owner_id=p_owner and source_key=p_source;
  if row.expires_at<=clock_timestamp() or row.status in ('cancelled','stale') then return jsonb_build_object('status','closed'); end if;
  if fresh is not null and p_action='flow' and coalesce((p_payload->>'await_input')::boolean,false) then
    insert into public.phase25_input(owner_id,state) values(p_owner,jsonb_build_object('kind','flow','flow_token',row.id,'payload',row.payload))
      on conflict(owner_id) do update set state=excluded.state,expires_at=clock_timestamp()+interval '30 minutes';
  elsif fresh is not null and p_guard ? '_parent' then
    delete from public.phase25_input where owner_id=p_owner and state->>'flow_token'=p_guard->>'_parent';
  end if;
  return jsonb_build_object('status',row.status,'token',row.id,'preview',row.preview,'action',row.action,'result',row.result,
    'duplicates',row.guard->'duplicate_evidence','payload',row.payload);
end $$;

create function public.phase25_manage(p_owner uuid,p_action text,p_payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare ident uuid; members uuid[]; label text; normalized text;
begin
  perform public.phase25_bot_authorize(p_owner);
  ident:=coalesce((p_payload->>'id')::uuid,gen_random_uuid());
  case p_action
    when 'person_add' then
      label:=btrim(p_payload->>'name'); normalized:=public.phase25_normalize(label);
      if exists(select 1 from public.people p where p.owner_id=p_owner and p.archived_at is null and
        (public.phase25_normalize(p.display_name)=normalized or exists(select 1 from public.person_aliases a where a.owner_id=p_owner and a.person_id=p.id and public.phase25_normalize(a.alias)=normalized))) then
        raise exception 'A contact or alias already matches; choose explicitly' using errcode='22023';
      end if;
      insert into public.people(id,owner_id,display_name,is_saved) values(ident,p_owner,label,coalesce((p_payload->>'saved')::boolean,true));
    when 'person_edit' then
      label:=btrim(p_payload->>'name'); normalized:=public.phase25_normalize(label);
      if exists(select 1 from public.people where owner_id=p_owner and id<>ident and archived_at is null and public.phase25_normalize(display_name)=normalized)
        or exists(select 1 from public.person_aliases where owner_id=p_owner and person_id<>ident and public.phase25_normalize(alias)=normalized) then
        raise exception 'Name or alias ambiguous' using errcode='22023';
      end if;
      update public.people set display_name=label,is_saved=coalesce((p_payload->>'saved')::boolean,is_saved) where owner_id=p_owner and id=ident and archived_at is null;
      if not found then raise exception 'Contact unavailable' using errcode='22023'; end if;
    when 'person_archive' then
      update public.people set archived_at=coalesce(archived_at,clock_timestamp()) where owner_id=p_owner and id=ident;
      if not found then raise exception 'Contact unavailable' using errcode='22023'; end if;
    when 'alias_add' then
      label:=btrim(p_payload->>'name'); normalized:=public.phase25_normalize(label);
      if not exists(select 1 from public.people where owner_id=p_owner and id=(p_payload->>'person')::uuid and archived_at is null) then
        raise exception 'Contact unavailable' using errcode='22023';
      end if;
      if exists(select 1 from public.people where owner_id=p_owner and id<>(p_payload->>'person')::uuid and public.phase25_normalize(display_name)=normalized)
        or exists(select 1 from public.person_aliases where owner_id=p_owner and person_id<>(p_payload->>'person')::uuid and public.phase25_normalize(alias)=normalized) then
        raise exception 'Alias ambiguous; resolve explicitly' using errcode='22023';
      end if;
      insert into public.person_aliases(id,owner_id,person_id,alias) values(ident,p_owner,(p_payload->>'person')::uuid,label);
    when 'alias_remove' then
      delete from public.person_aliases where owner_id=p_owner and id=ident;
    when 'group' then
      select array_agg(value::uuid order by ord) into members from jsonb_array_elements_text(p_payload->'members') with ordinality x(value,ord);
      if coalesce(cardinality(members),0) not between 1 and 20 or
        (select count(*) from public.people where owner_id=p_owner and id=any(members) and archived_at is null and is_saved)<>cardinality(members) then
        raise exception 'Choose unique active saved members' using errcode='22023';
      end if;
      insert into public.expense_groups(id,owner_id,name) values(ident,p_owner,btrim(p_payload->>'name'))
        on conflict(id) do update set name=excluded.name where expense_groups.owner_id=p_owner and expense_groups.archived_at is null;
      if not found then raise exception 'Group unavailable' using errcode='22023'; end if;
      delete from public.expense_group_members where owner_id=p_owner and group_id=ident;
      insert into public.expense_group_members(owner_id,group_id,person_id,position)
        select p_owner,ident,member,ord::integer from unnest(members) with ordinality x(member,ord);
    when 'group_archive' then
      update public.expense_groups set archived_at=coalesce(archived_at,clock_timestamp()) where owner_id=p_owner and id=ident;
      if not found then raise exception 'Group unavailable' using errcode='22023'; end if;
    when 'category_add','category_rename','category_archive','category_alias','forget' then
      ident:=public.phase25_category(p_owner,case p_action when 'category_add' then 'add' when 'category_rename' then 'rename'
        when 'category_archive' then 'archive' when 'category_alias' then 'alias' else 'forget' end,
        case when p_action='category_add' then ident else (p_payload->>'id')::uuid end,p_payload->>'name');
    else raise exception 'Unsupported management action' using errcode='22023';
  end case;
  return jsonb_build_object('id',ident);
end $$;

create function public.phase25_finish(p_owner uuid,p_token uuid,p_cancel boolean) returns jsonb
language plpgsql security definer set search_path='' as $$
declare row public.phase25_actions%rowtype; saved jsonb; contact jsonb; failure boolean:=false;
begin
  perform public.phase25_bot_authorize(p_owner);
  perform pg_advisory_xact_lock(hashtextextended('phase25:'||p_owner::text,0));
  select * into row from public.phase25_actions where owner_id=p_owner and id=p_token for update;
  if not found or row.expires_at<=clock_timestamp() then return jsonb_build_object('status','closed'); end if;
  if row.status='saved' then return jsonb_build_object('status','saved','result',row.result); end if;
  if row.status<>'pending' or row.action='controls' then return jsonb_build_object('status','closed'); end if;
  if p_cancel then
    update public.phase25_actions set status='cancelled' where id=row.id;
    insert into public.phase25_requests(owner_id,source_key,action,payload,result) values(p_owner,row.source_key,'closed','{}','{"status":"closed"}') on conflict do nothing;
    return jsonb_build_object('status','closed');
  end if;
  perform pg_advisory_xact_lock(hashtextextended('phase2:'||p_owner::text,0));
  perform 1 from public.people p where p.owner_id=p_owner and p.id in
    (select (x->>'id')::uuid from jsonb_array_elements(coalesce(row.guard->'people','[]')) x) for share;
  if row.guard ? 'group' then
    perform 1 from public.expense_groups g where g.owner_id=p_owner and g.id=(row.guard->'group'->>'id')::uuid for update;
  end if;
  begin
    if not public.phase25_guard(p_owner,row.guard) then raise exception 'Preview changed' using errcode='40001'; end if;
    for contact in select value from jsonb_array_elements(coalesce(row.payload->'new_people','[]')) loop
      perform public.phase25_manage(p_owner,'person_add',contact);
    end loop;
    if row.action in ('person_add','person_edit','person_archive','alias_add','alias_remove','group','group_archive',
      'category_add','category_rename','category_archive','category_alias','forget') then
      saved:=public.phase25_manage(p_owner,row.action,row.payload);
      -- A durable result also prevents a redelivered original command from staging again.
      insert into public.phase25_requests(owner_id,source_key,action,payload,result)
        values(p_owner,row.source_key,row.action,row.payload,saved) on conflict do nothing;
    else
      saved:=public.phase25_mutate(p_owner,row.source_key,row.action,row.payload-'new_people');
    end if;
  exception when data_exception or check_violation or unique_violation or foreign_key_violation or serialization_failure then
    failure:=true;
  end;
  if failure then
    update public.phase25_actions set status='stale' where id=row.id;
    insert into public.phase25_requests(owner_id,source_key,action,payload,result) values(p_owner,row.source_key,'closed','{}','{"status":"stale"}') on conflict do nothing;
    return jsonb_build_object('status','stale');
  end if;
  update public.phase25_actions set status='saved',result=saved where id=row.id;
  return jsonb_build_object('status','saved','result',saved);
end $$;

create function public.phase25_validate_personal(p_owner uuid,p_items jsonb) returns void
language plpgsql security definer set search_path='' as $$
declare item jsonb; number bigint; cat uuid; note text;
begin
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) not between 1 and 12 then raise exception 'Invalid batch' using errcode='22023'; end if;
  perform public.phase25_seed_categories(p_owner);
  for item in select value from jsonb_array_elements(p_items) loop
    if jsonb_typeof(item) is distinct from 'object' or coalesce(item->>'paise','')!~'^[0-9]{1,12}$' then raise exception 'Invalid amount' using errcode='22023'; end if;
    number:=(item->>'paise')::bigint;
    if number not between 1 and 999999999999 or char_length(btrim(coalesce(item->>'description',''))) not between 1 and 200
      or char_length(item->>'coverage')>120 or coalesce(item->>'occurred_on','')!~'^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
      raise exception 'Invalid expense' using errcode='22023';
    end if;
    perform (item->>'occurred_on')::date; note:=public.phase25_note(item->>'note');
    select c.id into cat from public.expense_categories c join public.category_labels l on l.owner_id=c.owner_id and l.category_id=c.id
      where c.owner_id=p_owner and c.archived_at is null and l.label=public.phase25_normalize(item->>'category')
        and (item->>'category_id' is null or c.id=(item->>'category_id')::uuid);
    if not found then raise exception 'Choose an active category' using errcode='22023'; end if;
  end loop;
end $$;

create function public.phase25_review_personal(p_owner uuid,p_source text,p_items jsonb,p_preview text,p_force_review boolean default false) returns jsonb
language plpgsql security definer set search_path='' as $$
declare duplicates jsonb; saved jsonb; pending public.phase25_actions%rowtype; guard jsonb;
begin
  perform public.phase25_bot_authorize(p_owner);
  perform pg_advisory_xact_lock(hashtextextended('phase25:'||p_owner::text,0));
  if exists(select 1 from public.phase25_requests where owner_id=p_owner and source_key=p_source) then
    if exists(select 1 from public.phase25_requests where owner_id=p_owner and source_key=p_source and action='closed') then return jsonb_build_object('status','closed'); end if;
    saved:=public.phase25_mutate(p_owner,p_source,'personal_add',jsonb_build_object('items',p_items));
    return jsonb_build_object('status','saved','result',saved);
  end if;
  select * into pending from public.phase25_actions where owner_id=p_owner and source_key=p_source;
  if found then return public.phase25_stage(p_owner,p_source,pending.action,pending.payload,pending.preview,pending.guard); end if;
  perform public.phase25_validate_personal(p_owner,p_items);
  with incoming as (
    select ord::integer as position,value as item,coalesce((value->>'category_id')::uuid,
      (select category_id from public.category_labels where owner_id=p_owner and label=public.phase25_normalize(value->>'category'))) as category_id
      from jsonb_array_elements(p_items) with ordinality x(value,ord)
  ), matches as (
    select i.position,null::integer as matched_position,e.id,r.note,r.occurred_on::text as occurred_on,r.paise::text as paise,r.description,r.category from incoming i join public.expenses e on e.owner_id=p_owner
    join public.expense_revisions r on r.expense_id=e.id and r.version=e.current_version and r.action<>'void'
    join public.expense_revisions first on first.expense_id=e.id and first.version=1
    where first.recorded_at>=clock_timestamp()-interval '5 minutes' and r.paise=(i.item->>'paise')::bigint
      and r.occurred_on=(i.item->>'occurred_on')::date and public.phase25_normalize(r.description)=public.phase25_normalize(i.item->>'description')
      and r.category_id=i.category_id
    union all
    select i.position,j.position,null::uuid,j.item->>'note',j.item->>'occurred_on',j.item->>'paise',j.item->>'description',j.item->>'category' from incoming i join incoming j on i.position>j.position
      and public.phase25_normalize(i.item->>'description')=public.phase25_normalize(j.item->>'description')
      and (i.item->>'paise')::bigint=(j.item->>'paise')::bigint and i.item->>'occurred_on'=j.item->>'occurred_on'
      and i.category_id=j.category_id
  ) select coalesce(jsonb_agg(to_jsonb(sample) order by position),'[]'::jsonb) into duplicates
    from(select distinct on(position) * from matches order by position,id nulls last,matched_position) sample;
  if jsonb_array_length(duplicates)>0 or p_force_review then
    select jsonb_build_object('categories',jsonb_agg(jsonb_build_object('id',c.id,'name',c.name))) into guard
      from public.expense_categories c where c.owner_id=p_owner and c.id in(select coalesce((i->>'category_id')::uuid,
        (select category_id from public.category_labels where owner_id=p_owner and label=public.phase25_normalize(i->>'category'))) from jsonb_array_elements(p_items) i);
    guard:=guard||jsonb_build_object('duplicate_evidence',duplicates,'ai_request',p_force_review);
    return public.phase25_stage(p_owner,p_source,'personal_add',jsonb_build_object('items',p_items),p_preview,guard)
      || jsonb_build_object('duplicates',duplicates);
  end if;
  saved:=public.phase25_mutate(p_owner,p_source,'personal_add',jsonb_build_object('items',p_items));
  return jsonb_build_object('status','saved','result',saved);
end $$;

-- Additional control/input RPCs follow; all callback state stays server side.

create function public.phase25_controls(p_owner uuid,p_source text,p_kind text,p_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare snapshot jsonb; guard jsonb; ver integer;
begin
  perform public.phase25_bot_authorize(p_owner);
  if p_kind='personal' then
    select to_jsonb(e),e.version into snapshot,ver from public.active_expenses e where e.owner_id=p_owner and e.id=p_id;
    guard:=jsonb_build_object('personal',jsonb_build_array(jsonb_build_object('id',p_id,'version',ver)));
  elsif p_kind='phase2' then
    select to_jsonb(e),e.metadata_version into snapshot,ver from public.phase2_events e where e.owner_id=p_owner and e.id=p_id
      and not exists(select 1 from public.phase2_voids v where v.owner_id=p_owner and v.event_id=e.id);
    guard:=jsonb_build_object('events',jsonb_build_array(jsonb_build_object('id',p_id,'version',ver)));
  else raise exception 'Unsupported entity' using errcode='22023';
  end if;
  if snapshot is null then return jsonb_build_object('status','closed'); end if;
  return public.phase25_stage(p_owner,p_source,'controls',jsonb_build_object('entity',p_kind,'id',p_id,'version',ver,'snapshot',snapshot),'Choose a correction.',guard);
end $$;

create function public.phase25_open_control(p_owner uuid,p_source text,p_token uuid,p_choice text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare row public.phase25_actions%rowtype; response jsonb; entity text; action text;
begin
  perform public.phase25_bot_authorize(p_owner);
  perform pg_advisory_xact_lock(hashtextextended('phase25:'||p_owner::text,0));
  select * into row from public.phase25_actions where id=p_token and owner_id=p_owner for update;
  if not found or row.expires_at<=clock_timestamp() or row.action<>'controls' then return jsonb_build_object('status','closed'); end if;
  if not public.phase25_guard(p_owner,row.guard) then
    update public.phase25_actions set status='stale' where id=row.id;
    return jsonb_build_object('status','stale');
  end if;
  if row.status='used' and row.choice=p_choice then
    if p_choice='undo' or exists(select 1 from public.phase25_input where owner_id=p_owner and expires_at>clock_timestamp()
      and state->>'control_token'=row.id::text) then return row.result; end if;
    return jsonb_build_object('status','closed');
  end if;
  if row.status<>'pending' then return jsonb_build_object('status','closed'); end if;
  entity:=row.payload->>'entity';
  if p_choice='undo' then
    action:=case when entity='personal' then 'personal_void' else 'void' end;
    response:=public.phase25_stage(p_owner,p_source,action,row.payload-'snapshot'-'entity',
      'Confirm reversal. This retains audit history and cannot reverse a source with active settlements.',row.guard);
  else
    if p_choice not in ('paise','description','category','occurred_on','note') or (entity='phase2' and p_choice<>'note') then
      raise exception 'Unsupported field' using errcode='22023';
    end if;
    if exists(select 1 from public.phase25_input where owner_id=p_owner and expires_at>clock_timestamp()) then return jsonb_build_object('status','busy'); end if;
    response:=jsonb_build_object('status','input','field',p_choice,'entity',entity);
    insert into public.phase25_input(owner_id,state) values(p_owner,row.payload||jsonb_build_object('field',p_choice,'guard',row.guard,'control_token',row.id))
      on conflict(owner_id) do update set state=excluded.state,expires_at=clock_timestamp()+interval '30 minutes';
  end if;
  update public.phase25_actions set status='used',choice=p_choice,result=response where id=row.id;
  return response;
end $$;

create function public.phase25_money(p_paise bigint) returns text language plpgsql immutable set search_path='' as $$
declare digits text:=(abs(p_paise)/100)::text; formatted text;
begin
  formatted:=right(digits,3); digits:=left(digits,greatest(length(digits)-3,0));
  while length(digits)>0 loop
    formatted:=right(digits,2)||','||formatted; digits:=left(digits,greatest(length(digits)-2,0));
  end loop;
  return case when p_paise<0 then '−' else '' end||'₹'||formatted||'.'||lpad((abs(p_paise)%100)::text,2,'0');
end $$;

create function public.phase25_input_value(p_owner uuid,p_source text,p_op text,p_value jsonb default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare pending public.phase25_input%rowtype; result jsonb; patch jsonb; field text; selected public.expense_categories%rowtype; value text;
  preview text; before_value text; after_value text;
begin
  perform public.phase25_bot_authorize(p_owner);
  perform pg_advisory_xact_lock(hashtextextended('phase25:'||p_owner::text,0));
  select r.result into result from public.phase25_input_receipts r where r.owner_id=p_owner and r.source_key=p_source;
  if found then return result; end if;
  select * into pending from public.phase25_input where owner_id=p_owner and expires_at>clock_timestamp() for update;
  if not found then return jsonb_build_object('status','none'); end if;
  if p_op='get' then return jsonb_build_object('status','input','state',pending.state); end if;
  if p_op='cancel' then
    update public.phase25_actions set status='cancelled' where owner_id=p_owner
      and id=coalesce((pending.state->>'flow_token')::uuid,(pending.state->>'control_token')::uuid) and status in ('pending','used');
    delete from public.phase25_input where owner_id=p_owner;
    result:=jsonb_build_object('status','closed');
  elsif p_op in ('value','clear') then
    field:=pending.state->>'field';
    if not public.phase25_guard(p_owner,pending.state->'guard') then
      delete from public.phase25_input where owner_id=p_owner; result:=jsonb_build_object('status','stale');
    else
      if p_op='clear' and field<>'note' then raise exception 'Only notes can be cleared' using errcode='22023'; end if;
      if p_op='value' and jsonb_typeof(p_value) is distinct from 'string' then raise exception 'Enter a text value' using errcode='22023'; end if;
      value:=p_value#>>'{}';
      case field
        when 'note' then patch:=jsonb_build_object('note',case when p_op='clear' then null else public.phase25_note(value) end);
        when 'paise' then
          if coalesce(value,'')!~'^[0-9]{1,12}$' or value::bigint not between 1 and 999999999999 then raise exception 'Invalid amount' using errcode='22023'; end if;
          patch:=jsonb_build_object('paise',value);
        when 'description' then
          if char_length(btrim(coalesce(value,''))) not between 1 and 200 then raise exception 'Invalid description' using errcode='22023'; end if;
          patch:=jsonb_build_object('description',btrim(value));
        when 'occurred_on' then
          if coalesce(value,'')!~'^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then raise exception 'Use an ISO date' using errcode='22023'; end if;
          perform value::date; patch:=jsonb_build_object('occurred_on',value);
        when 'category' then
          select c.* into selected from public.expense_categories c join public.category_labels l on l.owner_id=c.owner_id and l.category_id=c.id
            where c.owner_id=p_owner and c.archived_at is null and l.label=public.phase25_normalize(value);
          if not found then raise exception 'Choose an active category' using errcode='22023'; end if;
          patch:=jsonb_build_object('category',selected.name,'category_id',selected.id);
        else raise exception 'Unsupported field' using errcode='22023';
      end case;
      before_value:=pending.state->'snapshot'->>field; after_value:=patch->>field;
      if field='paise' then
        before_value:=public.phase25_money(before_value::bigint); after_value:=public.phase25_money(after_value::bigint);
      end if;
      preview:='Review change · '||(pending.state->'snapshot'->>'description')||' · '||(pending.state->'snapshot'->>'occurred_on')||E'\n'
        ||field||E'\nBefore: '||coalesce(before_value,'(empty)')||E'\nAfter: '||coalesce(after_value,'(remove note)');
      if pending.state->>'entity'='personal' then
        result:=public.phase25_stage(p_owner,p_source,'personal_edit',jsonb_build_object('id',pending.state->'id','version',pending.state->'version',
          'patch',patch,'learn',field='category'),
          preview,pending.state->'guard');
      else
        result:=public.phase25_stage(p_owner,p_source,'note',jsonb_build_object('id',pending.state->'id','version',pending.state->'version','note',patch->'note'),
          preview,pending.state->'guard');
      end if;
      delete from public.phase25_input where owner_id=p_owner;
    end if;
  else raise exception 'Unsupported input operation' using errcode='22023';
  end if;
  insert into public.phase25_input_receipts(owner_id,source_key,result) values(p_owner,p_source,result);
  return result;
end $$;

create function public.phase25_replay(p_owner uuid,p_source text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
  perform public.phase25_bot_authorize(p_owner);
  select jsonb_build_object('status','saved','action',r.action,'result',r.result) into result
    from public.phase25_requests r where r.owner_id=p_owner and r.source_key=p_source;
  if found then return result; end if;
  select r.result into result from public.phase25_input_receipts r where r.owner_id=p_owner and r.source_key=p_source;
  return result;
end $$;

do $$ declare rel text; begin
  foreach rel in array array['phase25_actions','phase25_input','phase25_input_receipts'] loop
    execute format('alter table public.%I enable row level security',rel);
    execute format('revoke all on public.%I from public,anon,authenticated,service_role',rel);
  end loop;
end $$;
revoke all on function public.phase25_bot_authorize(uuid),public.phase25_guard(uuid,jsonb),public.phase25_manage(uuid,text,jsonb),public.phase25_money(bigint),
  public.phase25_validate_personal(uuid,jsonb) from public,anon,authenticated,service_role;
revoke all on function public.phase25_stage(uuid,text,text,jsonb,text,jsonb),public.phase25_finish(uuid,uuid,boolean),
  public.phase25_review_personal(uuid,text,jsonb,text,boolean),public.phase25_controls(uuid,text,text,uuid),
  public.phase25_open_control(uuid,text,uuid,text),public.phase25_input_value(uuid,text,text,jsonb),public.phase25_replay(uuid,text)
  from public,anon,authenticated,service_role;
grant execute on function public.phase25_stage(uuid,text,text,jsonb,text,jsonb),public.phase25_finish(uuid,uuid,boolean),
  public.phase25_review_personal(uuid,text,jsonb,text,boolean),public.phase25_controls(uuid,text,text,uuid),
  public.phase25_open_control(uuid,text,uuid,text),public.phase25_input_value(uuid,text,text,jsonb),public.phase25_replay(uuid,text)
  to service_role;
revoke all on function public.phase25_prune(uuid) from public,anon,authenticated,service_role;
grant execute on function public.phase25_prune(uuid) to service_role;

commit;
