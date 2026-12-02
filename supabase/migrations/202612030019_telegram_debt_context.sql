begin;

-- Read-only enrichment; existing arguments, order, limits, OID and grants remain.
create or replace function public.phase25_debts(p_owner uuid,p_person uuid,p_direction text default null,p_limit integer default 10,p_offset integer default 0) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 perform public.phase25_authorize(p_owner);
 if p_limit is null or p_offset is null or p_limit not between 1 and 20 or p_offset not between 0 and 100000 or(p_direction is not null and p_direction not in ('receivable','payable')) then
   raise exception 'Invalid debt query' using errcode='22023'; end if;
 return(with rows as materialized(
   select o.*,e.metadata_version,e.group_id,g.name group_name from public.phase2_open_obligations o
   join public.phase2_events e on e.owner_id=o.owner_id and e.id=o.event_id
   left join public.expense_groups g on g.owner_id=e.owner_id and g.id=e.group_id
   where o.owner_id=p_owner and o.person_id=p_person and o.remaining_paise::bigint>0 and(p_direction is null or o.direction=p_direction))
   select jsonb_build_object('total',(select count(*) from rows),'items',coalesce((select jsonb_agg(to_jsonb(page) order by occurred_on,id)
   from(select * from rows order by occurred_on,id limit p_limit offset p_offset) page),'[]'::jsonb)));
end $$;

-- Existing event-version guards can additionally bind the displayed group label.
-- Older drafts without these keys retain their original contract.

create or replace function public.phase25_guard(p_owner uuid,p_guard jsonb) returns boolean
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
        and e.metadata_version=(x->>'version')::integer
        and(not(x ? 'group_id') or e.group_id is not distinct from (x->>'group_id')::uuid)
        and(not(x ? 'group_name') or (select g.name from public.expense_groups g where g.owner_id=p_owner and g.id=e.group_id) is not distinct from x->>'group_name') and not exists(select 1 from public.phase2_voids v where v.owner_id=p_owner and v.event_id=e.id)))
$$;


revoke all on function public.phase25_guard(uuid,jsonb) from public,anon,authenticated,service_role;
revoke all on function public.phase25_debts(uuid,uuid,text,integer,integer) from public,anon,authenticated,service_role;
grant execute on function public.phase25_debts(uuid,uuid,text,integer,integer) to authenticated,service_role;
create or replace function public.phase25_finish(p_owner uuid,p_token uuid,p_cancel boolean) returns jsonb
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
  -- Bind displayed source-group labels after real row waits as well.
  perform 1 from public.expense_groups g where g.owner_id=p_owner and g.id in
    (select (x->>'group_id')::uuid from jsonb_array_elements(coalesce(row.guard->'events','[]')) x) order by g.id for share;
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


-- Input state stores only a durable action pointer; hydrate through bot-only
-- get, keeping the existing16KiB state and64KiB payload limits unchanged.
create or replace function public.phase25_stage(p_owner uuid,p_source text,p_action text,p_payload jsonb,p_preview text,p_guard jsonb default '{}') returns jsonb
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
    insert into public.phase25_input(owner_id,state) values(p_owner,jsonb_build_object('kind','flow','flow_token',row.id))
      on conflict(owner_id) do update set state=excluded.state,expires_at=clock_timestamp()+interval '30 minutes';
  elsif fresh is not null and p_guard ? '_parent' then
    delete from public.phase25_input where owner_id=p_owner and state->>'flow_token'=p_guard->>'_parent';
  end if;
  return jsonb_build_object('status',row.status,'token',row.id,'preview',row.preview,'action',row.action,'result',row.result,
    'duplicates',row.guard->'duplicate_evidence','payload',row.payload);
end $$;


create or replace function public.phase25_input_value(p_owner uuid,p_source text,p_op text,p_value jsonb default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare pending public.phase25_input%rowtype; result jsonb; patch jsonb; field text; selected public.expense_categories%rowtype; value text;
  preview text; before_value text; after_value text; flow_row public.phase25_actions%rowtype;
begin
  perform public.phase25_bot_authorize(p_owner);
  perform pg_advisory_xact_lock(hashtextextended('phase25:'||p_owner::text,0));
  select r.result into result from public.phase25_input_receipts r where r.owner_id=p_owner and r.source_key=p_source;
  if found then return result; end if;
  select * into pending from public.phase25_input where owner_id=p_owner and expires_at>clock_timestamp() for update;
  if not found then return jsonb_build_object('status','none'); end if;
  if p_op='get' then
    if pending.state->>'kind' in ('flow','draft_note') then
      select * into flow_row from public.phase25_actions where owner_id=p_owner and id=(pending.state->>'flow_token')::uuid;
      if not found or flow_row.expires_at<=clock_timestamp() or flow_row.status not in ('pending','used') or not public.phase25_guard(p_owner,flow_row.guard) then
        delete from public.phase25_input where owner_id=p_owner;
        if flow_row.id is not null and flow_row.status in ('pending','used') then
          update public.phase25_actions set status='stale' where id=flow_row.id;
          insert into public.phase25_requests(owner_id,source_key,action,payload,result) values(p_owner,flow_row.source_key,'closed','{}','{"status":"stale"}') on conflict do nothing;
        end if;
        return jsonb_build_object('status','stale');
      end if;
      pending.state:=pending.state||jsonb_build_object('payload',flow_row.payload);
      if pending.state->>'kind'='draft_note' then
        pending.state:=pending.state||jsonb_build_object('action',flow_row.action,'guard',flow_row.guard,'preview',flow_row.preview);
      end if;
    end if;
    return jsonb_build_object('status','input','state',pending.state);
  end if;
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


create or replace function public.phase25_note_prompt(p_owner uuid,p_source text,p_token uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare row public.phase25_actions%rowtype; response jsonb;
begin
  perform public.phase25_bot_authorize(p_owner);
  perform pg_advisory_xact_lock(hashtextextended('phase25:'||p_owner::text,0));
  select * into row from public.phase25_actions where owner_id=p_owner and id=p_token for update;
  if not found or row.expires_at<=clock_timestamp() or row.action not in('personal_add','shared','lend','borrow','receive','repay','net') then return jsonb_build_object('status','closed'); end if;
  if row.status='used' and row.choice='note' and exists(select 1 from public.phase25_input where owner_id=p_owner and state->>'flow_token'=row.id::text and expires_at>clock_timestamp()) then return row.result; end if;
  if row.status<>'pending' then return jsonb_build_object('status','closed'); end if;
  if not public.phase25_guard(p_owner,row.guard) then return jsonb_build_object('status','stale'); end if;
  if exists(select 1 from public.phase25_input where owner_id=p_owner and expires_at>clock_timestamp()) then return jsonb_build_object('status','busy'); end if;
  if row.action='personal_add' and jsonb_array_length(row.payload->'items')<>1 then return jsonb_build_object('status','batch_note'); end if;
  response:=jsonb_build_object('status','input','field','note','source',p_source);
  insert into public.phase25_input(owner_id,state) values(p_owner,jsonb_build_object('kind','draft_note','flow_token',row.id));
  update public.phase25_actions set status='used',choice='note',result=response where id=row.id;
  return response;
end $$;


commit;
