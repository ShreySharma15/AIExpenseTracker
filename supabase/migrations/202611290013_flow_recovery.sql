begin;

-- Permanent update identity with a short-lived response cache; tokens are purged.
create table public.phase25_updates (
  owner_id uuid not null references auth.users(id), source_key text not null check(length(source_key) between 1 and 140),
  fingerprint text not null check(fingerprint~'^[0-9a-f]{64}$'), response jsonb check(octet_length(response::text)<=65536),
  created_at timestamptz not null default clock_timestamp(), expires_at timestamptz not null default clock_timestamp()+interval '7 days',
  primary key(owner_id,source_key)
);
alter table public.phase25_updates enable row level security;
revoke all on public.phase25_updates from public,anon,authenticated,service_role;
create index phase25_updates_cleanup on public.phase25_updates(owner_id,expires_at) where response is not null;

create function public.phase25_cached_update(p_owner uuid,p_source text,p_fingerprint text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare row public.phase25_updates%rowtype;
begin
  perform public.phase25_bot_authorize(p_owner);
  update public.phase25_updates set response=null where owner_id=p_owner and expires_at<=clock_timestamp() and response is not null;
  select * into row from public.phase25_updates where owner_id=p_owner and source_key=p_source;
  if not found then return null; end if;
  if row.fingerprint is distinct from p_fingerprint then return jsonb_build_object('status','conflict'); end if;
  return jsonb_build_object('status',case when row.response is null then 'handled' else 'replay' end,'response',row.response);
end $$;

create function public.phase25_record_update(p_owner uuid,p_source text,p_fingerprint text,p_response jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare row public.phase25_updates%rowtype;
begin
  perform public.phase25_bot_authorize(p_owner);
  insert into public.phase25_updates(owner_id,source_key,fingerprint,response) values(p_owner,p_source,p_fingerprint,p_response) on conflict do nothing;
  select * into row from public.phase25_updates where owner_id=p_owner and source_key=p_source;
  if row.fingerprint is distinct from p_fingerprint then raise exception 'Update identity conflict' using errcode='22023'; end if;
  return row.response;
end $$;

create function public.phase25_action(p_owner uuid,p_token uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare row public.phase25_actions%rowtype;
begin
  perform public.phase25_bot_authorize(p_owner);
  select * into row from public.phase25_actions where owner_id=p_owner and id=p_token;
  if not found or row.expires_at<=clock_timestamp() or row.status in('cancelled','stale') then return jsonb_build_object('status','closed'); end if;
  if not public.phase25_guard(p_owner,row.guard) and row.status='pending' then return jsonb_build_object('status','stale'); end if;
  return jsonb_build_object('status',row.status,'action',row.action,'payload',row.payload,'guard',row.guard,'preview',row.preview,'token',row.id,'result',row.result);
end $$;

create function public.phase25_flow_choice(p_owner uuid,p_source text,p_token uuid,p_choice text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare row public.phase25_actions%rowtype; option jsonb; response jsonb;
begin
  perform public.phase25_bot_authorize(p_owner);
  perform pg_advisory_xact_lock(hashtextextended('phase25:'||p_owner::text,0));
  select * into row from public.phase25_actions where owner_id=p_owner and id=p_token for update;
  if not found or row.action<>'flow' or row.expires_at<=clock_timestamp() then return jsonb_build_object('status','closed'); end if;
  if row.status='used' and row.choice=p_choice then return row.result; end if;
  if row.status<>'pending' then return jsonb_build_object('status','closed'); end if;
  select value into option from jsonb_array_elements(row.payload->'choices') x(value) where value->>'key'=p_choice;
  if not found then return jsonb_build_object('status','closed'); end if;
  if p_choice='cancel' then
    update public.phase25_actions set status='cancelled' where id=row.id;
    delete from public.phase25_input where owner_id=p_owner and state->>'flow_token'=row.id::text;
    insert into public.phase25_requests(owner_id,source_key,action,payload,result) values(p_owner,row.source_key,'closed','{}','{"status":"closed"}') on conflict do nothing;
    return jsonb_build_object('status','closed');
  end if;
  if not public.phase25_guard(p_owner,row.guard) then return jsonb_build_object('status','stale'); end if;
  response:=jsonb_build_object('status','choice','payload',row.payload,'selected',option,'source',p_source,'token',row.id);
  update public.phase25_actions set status='used',choice=p_choice,result=response where id=row.id;
  return response;
end $$;

create or replace function public.phase25_replay(p_owner uuid,p_source text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb; row public.phase25_actions%rowtype;
begin
  perform public.phase25_bot_authorize(p_owner);
  select jsonb_build_object('status',case when r.action='closed' then 'closed' else 'saved' end,'action',r.action,'result',r.result) into result
    from public.phase25_requests r where r.owner_id=p_owner and r.source_key=p_source;
  if found then return result; end if;
  if exists(select 1 from public.expenses where owner_id=p_owner and left(source_key,length(p_source)+1)=p_source||':')
    or exists(select 1 from public.phase2_events where owner_id=p_owner and source_key=p_source)
    or exists(select 1 from public.telegram_corrections where owner_id=p_owner and source_key=p_source) then
    return jsonb_build_object('status','handled');
  end if;
  select * into row from public.phase25_actions where owner_id=p_owner and source_key=p_source;
  if found then
    if row.expires_at<=clock_timestamp() or row.status in('cancelled','stale') then return jsonb_build_object('status','closed'); end if;
    return jsonb_build_object('status',row.status,'token',row.id,'action',row.action,'payload',row.payload,'preview',row.preview,
      'result',row.result,'duplicates',row.guard->'duplicate_evidence');
  end if;
  select r.result into result from public.phase25_input_receipts r where r.owner_id=p_owner and r.source_key=p_source;
  return result;
end $$;

-- Export replay identities, never cached responses or opaque interaction tokens.
create function public.phase25_complete_flow(p_owner uuid,p_source text,p_expected uuid,p_action text,p_payload jsonb,p_preview text,p_guard jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb; pending public.phase25_input%rowtype;
begin
  perform public.phase25_bot_authorize(p_owner);
  perform pg_advisory_xact_lock(hashtextextended('phase25:'||p_owner::text,0));
  select r.result into result from public.phase25_input_receipts r where r.owner_id=p_owner and r.source_key=p_source;
  if found then return result; end if;
  select * into pending from public.phase25_input where owner_id=p_owner and expires_at>clock_timestamp() for update;
  if not found or pending.state->>'flow_token' is distinct from p_expected::text then return jsonb_build_object('status','stale'); end if;
  result:=public.phase25_stage(p_owner,p_source,p_action,p_payload,p_preview,p_guard||jsonb_build_object('_parent',p_expected));
  delete from public.phase25_input where owner_id=p_owner and state->>'flow_token'=p_expected::text;
  insert into public.phase25_input_receipts(owner_id,source_key,result) values(p_owner,p_source,result);
  return result;
end $$;

create function public.phase25_note_prompt(p_owner uuid,p_source text,p_token uuid) returns jsonb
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
  insert into public.phase25_input(owner_id,state) values(p_owner,jsonb_build_object('kind','draft_note','flow_token',row.id,'action',row.action,'payload',row.payload,'guard',row.guard,'preview',row.preview));
  update public.phase25_actions set status='used',choice='note',result=response where id=row.id;
  return response;
end $$;

create function public.phase25_legacy_ai(p_owner uuid,p_source text) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  perform public.phase25_bot_authorize(p_owner);
  return(select jsonb_build_object('items',items) from public.ai_expense_drafts where owner_id=p_owner and source_key=p_source and expires_at>clock_timestamp());
end $$;

create function public.phase25_recovery_snapshot(p_owner uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  perform public.phase25_authorize(p_owner);
  return (with base as(select public.phase25_snapshot(p_owner) as body)
    select body||jsonb_build_object('schema_version',13,'tables',(body->'tables')||jsonb_build_object('phase25_updates',coalesce((
      select jsonb_agg(jsonb_build_object('owner_id',owner_id,'source_key',source_key,'fingerprint',fingerprint,'created_at',created_at,'expires_at',expires_at,'response',null) order by source_key)
      from public.phase25_updates where owner_id=p_owner),'[]'::jsonb))) from base);
end $$;

create function public.phase25_cleanup(p_owner uuid) returns void language plpgsql security definer set search_path='' as $$
begin
  perform public.phase25_bot_authorize(p_owner);
  perform pg_advisory_xact_lock(hashtextextended('phase25:'||p_owner::text,0));
  perform public.phase25_prune(p_owner);
  update public.phase25_updates set response=null where owner_id=p_owner and expires_at<=clock_timestamp() and response is not null;
end $$;
revoke all on function public.phase25_cleanup(uuid) from public,anon,authenticated,service_role;
grant execute on function public.phase25_cleanup(uuid) to service_role;

revoke all on function public.phase25_cached_update(uuid,text,text),public.phase25_record_update(uuid,text,text,jsonb),public.phase25_action(uuid,uuid),
  public.phase25_flow_choice(uuid,text,uuid,text),public.phase25_recovery_snapshot(uuid),public.phase25_complete_flow(uuid,text,uuid,text,jsonb,text,jsonb),
  public.phase25_note_prompt(uuid,text,uuid),public.phase25_legacy_ai(uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.phase25_cached_update(uuid,text,text),public.phase25_record_update(uuid,text,text,jsonb),public.phase25_action(uuid,uuid),
  public.phase25_flow_choice(uuid,text,uuid,text),public.phase25_complete_flow(uuid,text,uuid,text,jsonb,text,jsonb),
  public.phase25_note_prompt(uuid,text,uuid),public.phase25_legacy_ai(uuid,text) to service_role;
grant execute on function public.phase25_recovery_snapshot(uuid) to authenticated,service_role;

commit;
