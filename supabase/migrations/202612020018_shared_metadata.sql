begin;

-- Nullable additions preserve existing rows and the logical recovery inventory.
alter table public.phase2_events add column coverage text check(char_length(coverage)<=120);
alter table public.phase2_note_revisions
  add column description text check(char_length(btrim(description)) between 1 and 200),
  add column category text,
  add column category_id uuid,
  add column occurred_on date check(occurred_on between '0001-01-01' and '9999-12-31'),
  add column coverage text check(char_length(coverage)<=120),
  add foreign key(owner_id,category_id) references public.expense_categories(owner_id,id);

-- Legacy note-only revisions remain intact. Capture a complete snapshot at the
-- first metadata edit, and at each subsequent version; never rewrite a snapshot.
create function public.phase261_capture_shared(p_owner uuid,p_id uuid) returns void
language sql security definer set search_path='' as $$
 insert into public.phase2_note_revisions(owner_id,event_id,version,note,description,category,category_id,occurred_on,coverage)
 select owner_id,id,metadata_version,note,description,category,category_id,occurred_on,coverage
 from public.phase2_events where owner_id=p_owner and id=p_id and kind='shared'
 on conflict(owner_id,event_id,version) do update set
   description=excluded.description,category=excluded.category,category_id=excluded.category_id,
   occurred_on=excluded.occurred_on,coverage=excluded.coverage
 where public.phase2_note_revisions.description is null
$$;

-- Keep the public function OID: cached callers must reach the new wrapper too.
do $$ declare definition text; begin
 definition:=pg_get_functiondef('public.phase25_mutate(uuid,text,text,jsonb)'::regprocedure);
 if position('FUNCTION public.phase25_mutate(' in definition)=0 then raise exception 'Unexpected mutation definition'; end if;
 execute replace(definition,'FUNCTION public.phase25_mutate(','FUNCTION public.phase261_mutate_previous(');
end $$;
revoke all on function public.phase261_mutate_previous(uuid,text,text,jsonb) from public,anon,authenticated,service_role;

create or replace function public.phase25_mutate(p_owner uuid,p_source text,p_action text,p_payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare prior public.phase25_requests%rowtype; current_event public.phase2_events%rowtype;
  patch jsonb; saved jsonb; next_category public.expense_categories%rowtype; new_date date;
begin
 perform public.phase25_authorize(p_owner);
 if p_source is null or length(p_source) not between 1 and 140 or jsonb_typeof(p_payload) is distinct from 'object'
   or octet_length(p_payload::text)>65536 then raise exception 'Invalid request' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended('phase25:'||p_owner::text,0));
 select * into prior from public.phase25_requests where owner_id=p_owner and source_key=p_source;
 if found then
   if prior.action is distinct from p_action or prior.payload is distinct from p_payload then
     raise exception 'Request already used for different details' using errcode='22023'; end if;
   return prior.result;
 end if;
 if p_action in ('shared_metadata','note') then
   perform pg_advisory_xact_lock(hashtextextended('phase2:'||p_owner::text,0));
   select * into current_event from public.phase2_events where owner_id=p_owner and id=(p_payload->>'id')::uuid for update;
 end if;
 if p_action='shared_metadata' or (p_action='note' and current_event.kind='shared') then
   if current_event.id is null or current_event.kind<>'shared' or exists(
     select 1 from public.phase2_voids where owner_id=p_owner and event_id=current_event.id
   ) then raise exception 'Active shared expense unavailable' using errcode='22023'; end if;
   if current_event.metadata_version is distinct from (p_payload->>'version')::integer then
     raise exception 'Entry changed; refresh before editing' using errcode='40001'; end if;
   if p_action='note' and not(p_payload ? 'note') then raise exception 'Supply a text or null note' using errcode='22023'; end if;
   patch:=case when p_action='note' then jsonb_build_object('note',p_payload->'note') else p_payload->'patch' end;
   if jsonb_typeof(patch) is distinct from 'object' or patch='{}' or exists(
     select 1 from jsonb_object_keys(patch) k where k not in ('description','category_id','occurred_on','note','coverage')
   ) then raise exception 'Only shared metadata can be edited here' using errcode='22023'; end if;
   if patch ? 'description' and (jsonb_typeof(patch->'description') is distinct from 'string'
     or char_length(btrim(patch->>'description')) not between 1 and 200) then
     raise exception 'Description must have 1 to 200 characters' using errcode='22023'; end if;
   if patch ? 'occurred_on' then
     if coalesce(patch->>'occurred_on','')!~'^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then raise exception 'Choose a calendar date' using errcode='22023'; end if;
     new_date:=(patch->>'occurred_on')::date;
     if not isfinite(new_date) or new_date not between '0001-01-01' and '9999-12-31' then raise exception 'Choose a calendar date' using errcode='22023'; end if;
   else new_date:=current_event.occurred_on; end if;
   if patch ? 'note' and jsonb_typeof(patch->'note') not in ('string','null') then raise exception 'Supply a text or null note' using errcode='22023'; end if;
   if patch ? 'coverage' and (jsonb_typeof(patch->'coverage') not in ('string','null') or char_length(patch->>'coverage')>120) then
     raise exception 'Coverage must have at most 120 characters' using errcode='22023'; end if;
   if patch ? 'category_id' then
     select * into next_category from public.expense_categories where owner_id=p_owner and id=(patch->>'category_id')::uuid for share;
     if not found or(next_category.archived_at is not null and next_category.id is distinct from current_event.category_id) then
       raise exception 'Choose an active category' using errcode='22023'; end if;
   end if;
   perform public.phase261_capture_shared(p_owner,current_event.id);
   update public.phase2_events set
     description=case when patch ? 'description' then btrim(patch->>'description') else description end,
     occurred_on=new_date,
     category_id=case when patch ? 'category_id' then next_category.id else category_id end,
     category=case when patch ? 'category_id' and next_category.id is distinct from current_event.category_id then next_category.name else category end,
     note=case when patch ? 'note' then public.phase25_note(patch->>'note') else note end,
     coverage=case when patch ? 'coverage' then nullif(btrim(patch->>'coverage'),'') else coverage end,
     metadata_version=metadata_version+1
   where owner_id=p_owner and id=current_event.id;
   perform public.phase261_capture_shared(p_owner,current_event.id);
   saved:=jsonb_build_object('id',current_event.id,'version',current_event.metadata_version+1);
   insert into public.phase25_requests(owner_id,source_key,action,payload,result) values(p_owner,p_source,p_action,p_payload,saved);
   return saved;
 end if;
 if p_action='shared' and p_payload ? 'coverage' and(jsonb_typeof(p_payload->'coverage') not in ('string','null') or char_length(p_payload->>'coverage')>120) then
   raise exception 'Coverage must have at most 120 characters' using errcode='22023'; end if;
 saved:=public.phase261_mutate_previous(p_owner,p_source,p_action,p_payload);
 if p_action='shared' then
   update public.phase2_events set coverage=nullif(btrim(p_payload->>'coverage'),'') where owner_id=p_owner and id=(saved->>'id')::uuid;
   perform public.phase261_capture_shared(p_owner,(saved->>'id')::uuid);
 end if;
 return saved;
end $$;

revoke all on function public.phase261_capture_shared(uuid,uuid),public.phase25_mutate(uuid,text,text,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.phase25_mutate(uuid,text,text,jsonb) to authenticated,service_role;

-- Metadata revisions are already in the exported table inventory. v13/v14
-- remain restorable with these additions defaulting to null.
create or replace function public.phase25_recovery_snapshot(p_owner uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 perform public.phase25_authorize(p_owner);
 return(with base as(select public.phase25_snapshot(p_owner) body)
   select body||jsonb_build_object('schema_version',15,'tables',(body->'tables')||jsonb_build_object('phase25_updates',coalesce((
     select jsonb_agg(jsonb_build_object('owner_id',owner_id,'source_key',source_key,'fingerprint',fingerprint,'created_at',created_at,'expires_at',expires_at,'response',null) order by source_key)
     from public.phase25_updates where owner_id=p_owner),'[]'::jsonb))) from base);
end $$;

-- Canonical coverage participates in all existing reads, reports and exports.
create or replace view public.phase25_history_rows with(security_invoker=true) as
  select e.owner_id,e.id,'personal'::text as kind,r.version,r.occurred_on,r.recorded_at,r.description,r.category,r.category_id,
    r.paise::text as amount_paise,case when r.action='void' then '0' else r.paise::text end as personal_paise,
    case when r.action='void' then '0' else (-r.paise)::text end as cash_paise,r.note,r.coverage,r.action='void' as voided,
    null::uuid as replaces_id
  from public.expenses e join public.expense_revisions r on r.expense_id=e.id and r.version=e.current_version
  union all
  select e.owner_id,e.id,e.kind,e.metadata_version,e.occurred_on,
    greatest(e.recorded_at,coalesce((select max(n.recorded_at) from public.phase2_note_revisions n where n.owner_id=e.owner_id and n.event_id=e.id),e.recorded_at)),
    e.description,e.category,e.category_id,e.amount_paise::text,
    case when v.event_id is null then e.personal_paise::text else '0' end,
    case when v.event_id is null then e.cash_paise::text else '0' end,e.note,e.coverage,v.event_id is not null,e.replaces_id
  from public.phase2_events e left join public.phase2_voids v on v.owner_id=e.owner_id and v.event_id=e.id;


-- Include removed original participants in reviewed replacement balance impacts.
create or replace function public.phase26_web_guard(p_owner uuid,p_action text,p_payload jsonb) returns jsonb
language sql stable security definer set search_path='' as $$
 with ids as (
  select s.person_id id from public.phase2_shares s where s.owner_id=p_owner and s.event_id=(p_payload->>'replaces')::uuid and s.person_id is not null
  union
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


commit;
