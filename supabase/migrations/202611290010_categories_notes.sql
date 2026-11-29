begin;

-- Catalog IDs are stable. Financial rows retain their recorded label as a snapshot.
create table public.expense_categories (
  id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  normalized text not null, builtin_key text, archived_at timestamptz,
  unique(owner_id,id), unique(owner_id,normalized)
);
create table public.category_labels (
  owner_id uuid not null, label text not null check(char_length(label) between 1 and 80), category_id uuid not null,
  primary key(owner_id,label), foreign key(owner_id,category_id) references public.expense_categories(owner_id,id)
);
create table public.category_learning (
  owner_id uuid not null, description_key text not null check(char_length(description_key) between 1 and 200),
  category_id uuid not null, updated_at timestamptz not null default clock_timestamp(),
  primary key(owner_id,description_key), foreign key(owner_id,category_id) references public.expense_categories(owner_id,id)
);
create table public.phase25_requests (
  owner_id uuid not null references auth.users(id), source_key text not null check(length(source_key) between 1 and 140),
  action text not null, payload jsonb not null, result jsonb not null, recorded_at timestamptz not null default clock_timestamp(),
  primary key(owner_id,source_key)
);
create table public.phase2_note_revisions (
  owner_id uuid not null, event_id uuid not null, version integer not null check(version>0),
  note text check(char_length(note)<=500), recorded_at timestamptz not null default clock_timestamp(),
  primary key(owner_id,event_id,version),
  foreign key(owner_id,event_id) references public.phase2_events(owner_id,id)
);

alter table public.expense_revisions add column note text check(char_length(note)<=500);
alter table public.expense_revisions add column category_id uuid references public.expense_categories(id);
alter table public.phase2_events add column note text check(char_length(note)<=500);
alter table public.phase2_events add column metadata_version integer not null default 1 check(metadata_version>0);
alter table public.phase2_events add column category_id uuid references public.expense_categories(id);
create index expense_revisions_note_search on public.expense_revisions(expense_id,version) where note is not null;
create index phase2_notes_owner on public.phase2_note_revisions(owner_id,event_id,version);

create function public.phase25_normalize(p_text text) returns text
language sql immutable set search_path='' as $$ select lower(regexp_replace(normalize(btrim(p_text),NFC),'\s+',' ','g')) $$;
create function public.phase25_authorize(p_owner uuid) returns void
language plpgsql stable set search_path='' as $$
begin
  if p_owner is null or (auth.uid() is distinct from p_owner and auth.role() is distinct from 'service_role') then
    raise exception 'Unauthorized' using errcode='42501';
  end if;
end $$;

create function public.phase25_seed_categories(p_owner uuid) returns void
language plpgsql security definer set search_path='' as $$
declare label text; ident uuid;
begin
  foreach label in array array['Food','Transport','Groceries','Utilities','Shopping','Health','Other',
    'Rent & Housing','Entertainment','Subscriptions','Education','Personal Care','Travel'] loop
    if not exists(select 1 from public.expense_categories where owner_id=p_owner and builtin_key=label) then
      insert into public.expense_categories(owner_id,name,normalized,builtin_key)
      values(p_owner,label,public.phase25_normalize(label),label) on conflict(owner_id,normalized) do nothing;
    end if;
    select id into ident from public.expense_categories where owner_id=p_owner and (builtin_key=label or normalized=public.phase25_normalize(label)) limit 1;
    insert into public.category_labels values(p_owner,public.phase25_normalize(label),ident) on conflict do nothing;
  end loop;
  select id into ident from public.expense_categories where owner_id=p_owner and builtin_key='Rent & Housing';
  insert into public.category_labels values(p_owner,'rent',ident),(p_owner,'housing',ident) on conflict do nothing;
end $$;

-- Backfill identity only: no amounts, recorded labels, dates, versions or balances change.
do $$ declare owner uuid; begin
  for owner in select id from auth.users loop perform public.phase25_seed_categories(owner); end loop;
end $$;
update public.expense_revisions r set category_id=l.category_id
  from public.expenses e, public.category_labels l
  where e.id=r.expense_id and l.owner_id=e.owner_id and l.label=public.phase25_normalize(r.category);
update public.phase2_events e set category_id=l.category_id from public.category_labels l
  where e.owner_id=l.owner_id and l.label=public.phase25_normalize(e.category) and e.kind='shared';

create function public.phase25_category_guard() returns trigger
language plpgsql security definer set search_path='' as $$
declare owner uuid; cat public.expense_categories%rowtype; old_allowed boolean:=false;
begin
  if TG_TABLE_NAME='expense_revisions' then
    select owner_id into owner from public.expenses where id=NEW.expense_id;
  else
    if NEW.kind<>'shared' then return NEW; end if;
    owner:=NEW.owner_id;
  end if;
  perform public.phase25_seed_categories(owner);
  select c.* into cat from public.expense_categories c join public.category_labels l
    on l.owner_id=c.owner_id and l.category_id=c.id
    where c.owner_id=owner and l.label=public.phase25_normalize(NEW.category)
      and (NEW.category_id is null or NEW.category_id=c.id);
  if not found then raise exception 'Unknown category' using errcode='22023'; end if;
  if TG_TABLE_NAME='expense_revisions' then
    select exists(select 1 from public.expense_revisions r where r.expense_id=NEW.expense_id and r.category_id=cat.id and r.category=NEW.category)
      into old_allowed;
  end if;
  if cat.archived_at is not null and not old_allowed then raise exception 'Category archived' using errcode='22023'; end if;
  NEW.category_id:=cat.id;
  if not old_allowed then NEW.category:=cat.name; end if;
  return NEW;
end $$;
create trigger expense_revision_category before insert on public.expense_revisions
  for each row execute function public.phase25_category_guard();
create trigger shared_event_category before insert on public.phase2_events
  for each row execute function public.phase25_category_guard();
-- Catalog validation replaces the old closed lists, inside this transaction.
alter table public.expense_revisions drop constraint expense_revisions_category_check;
alter table public.phase2_events drop constraint phase2_events_category_check;

create function public.phase25_context(p_owner uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  perform public.phase25_authorize(p_owner);
  perform pg_advisory_xact_lock(hashtextextended('phase25:'||p_owner::text,0));
  perform public.phase25_seed_categories(p_owner);
  return jsonb_build_object('categories',coalesce((select jsonb_agg(jsonb_build_object(
    'id',c.id,'name',c.name,'archived',c.archived_at is not null,'aliases',
    coalesce((select jsonb_agg(label order by label) from public.category_labels l where l.owner_id=p_owner and l.category_id=c.id),'[]'::jsonb)) order by c.name,c.id)
    from public.expense_categories c where c.owner_id=p_owner),'[]'::jsonb),
    'learned',coalesce((select jsonb_object_agg(description_key,category_id) from public.category_learning where owner_id=p_owner),'{}'::jsonb));
end $$;

create function public.phase25_category(p_owner uuid,p_op text,p_id uuid,p_name text default null) returns uuid
language plpgsql security definer set search_path='' as $$
declare ident uuid:=coalesce(p_id,gen_random_uuid()); label_key text:=public.phase25_normalize(p_name); existing uuid;
begin
  perform public.phase25_authorize(p_owner);
  perform pg_advisory_xact_lock(hashtextextended('phase25:'||p_owner::text,0));
  perform public.phase25_seed_categories(p_owner);
  if p_op='forget' then
    delete from public.category_learning where owner_id=p_owner and description_key=label_key; return null;
  end if;
  if p_op='archive' then
    update public.expense_categories set archived_at=coalesce(archived_at,clock_timestamp()) where id=ident and owner_id=p_owner;
    if not found then raise exception 'Category unavailable' using errcode='22023'; end if;
    return ident;
  end if;
  if label_key is null or char_length(label_key) not between 1 and 80 or p_op not in ('add','rename','alias') then
    raise exception 'Invalid category operation' using errcode='22023';
  end if;
  select category_id into existing from public.category_labels where owner_id=p_owner and label=label_key;
  if existing is not null and existing<>ident then raise exception 'Category name or alias already used' using errcode='22023'; end if;
  if p_op='add' then
    insert into public.expense_categories(id,owner_id,name,normalized) values(ident,p_owner,btrim(p_name),label_key);
  else
    if not exists(select 1 from public.expense_categories where id=ident and owner_id=p_owner and archived_at is null) then
      raise exception 'Category unavailable' using errcode='22023';
    end if;
    if p_op='rename' then update public.expense_categories set name=btrim(p_name),normalized=label_key where id=ident and owner_id=p_owner; end if;
  end if;
  insert into public.category_labels values(p_owner,label_key,ident) on conflict do nothing;
  return ident;
end $$;

-- Canonical financial function replacements are appended below. Only note/category
-- fields are added; existing owner checks, locks, paise and revision logic remain.

create function public.phase25_note(p_text text) returns text language plpgsql immutable set search_path='' as $$
declare result text;
begin
  result:=nullif(btrim(p_text,E' \t\n\r\f\v'||chr(160)||chr(5760)||chr(8192)||chr(8193)||chr(8194)||chr(8195)||chr(8196)||chr(8197)||chr(8198)||chr(8199)||chr(8200)||chr(8201)||chr(8202)||chr(8232)||chr(8233)||chr(8239)||chr(8287)||chr(12288)||chr(65279)),'');
  if char_length(result)>500 then raise exception 'Note exceeds 500 characters' using errcode='22023'; end if;
  return result;
end $$;


create or replace function public.add_expenses(p_owner uuid, p_source text, p_items jsonb)
returns uuid[] language plpgsql security definer set search_path = ''
as $$
declare
  item jsonb;
  entry_id uuid;
  entry_key text;
  result uuid[] := array[]::uuid[];
  item_no integer := 0;
begin
  if p_owner is null or (auth.uid() is distinct from p_owner and auth.role() is distinct from 'service_role') then
    raise exception 'Unauthorized owner' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('phase25:'||p_owner::text,0));
  if p_source is null or length(p_source) not between 1 and 140
     or jsonb_typeof(p_items) is distinct from 'array' then
    raise exception 'Invalid batch';
  end if;
  if jsonb_array_length(p_items) not between 1 and 12 then
    raise exception 'Invalid batch size';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_owner::text || ':' || p_source, 0));
  select array_agg(e.id order by split_part(e.source_key, ':', -1)::integer) into result
    from public.expenses e
    where e.owner_id = p_owner and left(e.source_key, length(p_source) + 1) = p_source || ':'
      and substr(e.source_key, length(p_source) + 2) ~ '^[0-9]+$';
  if result is not null then return result; end if;
  result := array[]::uuid[];
  for item in select value from jsonb_array_elements(p_items) loop
    item_no := item_no + 1;
    entry_key := p_source || ':' || item_no;
    insert into public.expenses(owner_id, source_key, current_version)
      values (p_owner, entry_key, 1)
      on conflict (owner_id, source_key) do nothing
      returning id into entry_id;
    if found then
      insert into public.expense_revisions(expense_id, version, action, occurred_on, paise, description, category, coverage, note, category_id)
      values (entry_id, 1, 'create', (item->>'occurred_on')::date, (item->>'paise')::bigint,
              btrim(item->>'description'), item->>'category', item->>'coverage', public.phase25_note(item->>'note'), nullif(item->>'category_id','')::uuid);
    else
      select e.id into strict entry_id from public.expenses e where e.owner_id = p_owner and e.source_key = entry_key;
    end if;
    result := array_append(result, entry_id);
  end loop;
  return result;
end
$$;

create or replace function public.change_expense(p_owner uuid, p_id uuid, p_version integer, p_item jsonb)
returns integer language plpgsql security definer set search_path = ''
as $$
declare
  current_row public.expense_revisions%rowtype;
  next_version integer;
begin
  if p_owner is null or (auth.uid() is distinct from p_owner and auth.role() is distinct from 'service_role') then
    raise exception 'Unauthorized owner' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('phase25:'||p_owner::text,0));
  select r.* into current_row from public.expenses e
    join public.expense_revisions r on r.expense_id = e.id and r.version = e.current_version
    where e.id = p_id and e.owner_id = p_owner for update of e;
  if not found then raise exception 'Expense not found'; end if;
  if p_version is distinct from current_row.version or current_row.action = 'void' then
    raise exception 'Expense has changed. Reload and try again.' using errcode = '40001';
  end if;
  next_version := current_row.version + 1;
  if p_item is null then
    insert into public.expense_revisions(expense_id, version, action, occurred_on, paise, description, category, coverage, note, category_id)
    values (p_id, next_version, 'void', current_row.occurred_on, current_row.paise,
            current_row.description, current_row.category, current_row.coverage, current_row.note, current_row.category_id);
  else
    insert into public.expense_revisions(expense_id, version, action, occurred_on, paise, description, category, coverage, note, category_id)
    values (p_id, next_version, 'edit', (p_item->>'occurred_on')::date, (p_item->>'paise')::bigint,
            btrim(p_item->>'description'), p_item->>'category', p_item->>'coverage', case when p_item ? 'note' then public.phase25_note(p_item->>'note') else current_row.note end, nullif(p_item->>'category_id','')::uuid);
  end if;
  update public.expenses set current_version = next_version where id = p_id;
  return next_version;
end
$$;

create function public.phase25_void_for_owner(p_owner uuid,p_id uuid)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare owner uuid := p_owner;
begin
  if owner is null then raise exception 'Unauthorized' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended('phase2:' || owner::text,0));
  if not exists (select 1 from public.phase2_events where owner_id = owner and id = p_id) then
    raise exception 'Entry unavailable' using errcode = '22023';
  end if;
  if exists (
    select 1 from public.phase2_obligations o
    join public.phase2_settlements s on s.owner_id = o.owner_id and s.obligation_id = o.id
    where o.owner_id = owner and o.event_id = p_id and not exists (
      select 1 from public.phase2_voids v where v.owner_id = s.owner_id and v.event_id = s.event_id
    )
  ) then raise exception 'Reverse linked settlements first' using errcode = '23514'; end if;
  insert into public.phase2_voids(owner_id,event_id) values (owner,p_id) on conflict do nothing;
  return p_id;
end $$;

create function public.phase25_shared_for_owner(p_owner uuid,
  p_source text, p_date date, p_description text, p_category text, p_total bigint,
  p_payer uuid, p_group uuid, p_method text, p_shares jsonb, p_replaces uuid default null
)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare owner uuid := p_owner; event uuid;
begin
  if owner is null then raise exception 'Unauthorized' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtextextended('phase2:' || owner::text,0));
  if p_replaces is not null and not exists (
    select 1 from public.phase2_events e where e.owner_id = owner and e.id = p_replaces and e.kind = 'shared'
  ) then raise exception 'Shared expense unavailable' using errcode = '22023'; end if;
  -- An exact replay of a replacement returns its existing row. A new replacement
  -- of an already voided row is rejected, even if all of its amounts are valid.
  if p_replaces is not null and exists (
    select 1 from public.phase2_voids v where v.owner_id = owner and v.event_id = p_replaces
  ) and not exists (
    select 1 from public.phase2_events e where e.owner_id = owner and e.replaces_id = p_replaces and e.source_key = p_source
  ) then raise exception 'Original expense already voided' using errcode = '40001'; end if;
  event := public.phase2_write_shared(owner,p_source,p_date,p_description,p_category,p_total,p_payer,p_group,p_method,p_shares,p_replaces);
  if p_replaces is not null then perform public.phase25_void_for_owner(owner,p_replaces); end if;
  return event;
end $$;


create or replace function public.void_phase2_event(p_id uuid) returns uuid language sql security definer set search_path='' as $$ select public.phase25_void_for_owner(auth.uid(),p_id) $$;
create or replace function public.record_shared_expense(p_source text,p_date date,p_description text,p_category text,p_total bigint,p_payer uuid,p_group uuid,p_method text,p_shares jsonb,p_replaces uuid default null) returns uuid language sql security definer set search_path='' as $$ select public.phase25_shared_for_owner(auth.uid(),p_source,p_date,p_description,p_category,p_total,p_payer,p_group,p_method,p_shares,p_replaces) $$;

create function public.phase25_mutate(p_owner uuid,p_source text,p_action text,p_payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare prior public.phase25_requests%rowtype; saved jsonb; ids uuid[]; ident uuid; ver integer;
  current_personal public.expense_revisions%rowtype; current_event public.phase2_events%rowtype; item jsonb;
  new_note text; next_category uuid;
begin
  perform public.phase25_authorize(p_owner);
  if p_source is null or length(p_source) not between 1 and 140 or jsonb_typeof(p_payload) is distinct from 'object'
    or octet_length(p_payload::text)>65536 then raise exception 'Invalid request' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended('phase25:'||p_owner::text,0));
  select * into prior from public.phase25_requests where owner_id=p_owner and source_key=p_source;
  if found then
    if prior.action is distinct from p_action or prior.payload is distinct from p_payload then
      raise exception 'Request already used for different details' using errcode='22023';
    end if;
    return prior.result;
  end if;
  case p_action
    when 'personal_add' then
      if exists(select 1 from public.expenses where owner_id=p_owner and left(source_key,length(p_source)+1)=p_source||':') then
        raise exception 'Request predates this interface' using errcode='22023';
      end if;
      ids:=public.add_expenses(p_owner,p_source,p_payload->'items'); saved:=jsonb_build_object('ids',ids);
    when 'personal_edit','personal_void' then
      select r.* into current_personal from public.expenses e join public.expense_revisions r
        on r.expense_id=e.id and r.version=e.current_version
        where e.owner_id=p_owner and e.id=(p_payload->>'id')::uuid for update of e;
      if not found then raise exception 'Expense unavailable' using errcode='22023'; end if;
      ident:=current_personal.expense_id;
      if p_action='personal_edit' then
        if jsonb_typeof(p_payload->'patch') is distinct from 'object' then raise exception 'Invalid patch' using errcode='22023'; end if;
        item:=jsonb_build_object('occurred_on',current_personal.occurred_on,'paise',current_personal.paise::text,
          'description',current_personal.description,'category',current_personal.category,'category_id',current_personal.category_id,
          'coverage',current_personal.coverage,'note',current_personal.note) || (p_payload->'patch');
        if (p_payload->'patch') ? 'category' and not ((p_payload->'patch') ? 'category_id') then item:=item-'category_id'; end if;
      else item:=null;
      end if;
      ver:=public.change_expense(p_owner,ident,(p_payload->>'version')::integer,item);
      if p_action='personal_edit' and coalesce((p_payload->>'learn')::boolean,false) then
        select category_id into next_category from public.expense_revisions where expense_id=ident and version=ver;
        if next_category is distinct from current_personal.category_id then
          insert into public.category_learning(owner_id,description_key,category_id)
            values(p_owner,public.phase25_normalize(item->>'description'),next_category)
            on conflict(owner_id,description_key) do update set category_id=excluded.category_id,updated_at=clock_timestamp();
        end if;
      end if;
      saved:=jsonb_build_object('id',ident,'version',ver);
    when 'note' then
      perform pg_advisory_xact_lock(hashtextextended('phase2:'||p_owner::text,0));
      select * into current_event from public.phase2_events where owner_id=p_owner and id=(p_payload->>'id')::uuid for update;
      if not found or exists(select 1 from public.phase2_voids where owner_id=p_owner and event_id=current_event.id) then
        raise exception 'Entry unavailable' using errcode='22023';
      end if;
      if current_event.metadata_version is distinct from (p_payload->>'version')::integer then
        raise exception 'Entry changed' using errcode='40001';
      end if;
      if not (p_payload ? 'note') or jsonb_typeof(p_payload->'note') not in ('string','null') then
        raise exception 'Supply a text or null note' using errcode='22023';
      end if;
      new_note:=public.phase25_note(p_payload->>'note'); ident:=current_event.id; ver:=current_event.metadata_version+1;
      insert into public.phase2_note_revisions(owner_id,event_id,version,note)
        values(p_owner,ident,current_event.metadata_version,current_event.note) on conflict do nothing;
      update public.phase2_events set note=new_note,metadata_version=ver where id=ident and owner_id=p_owner;
      insert into public.phase2_note_revisions(owner_id,event_id,version,note) values(p_owner,ident,ver,new_note);
      saved:=jsonb_build_object('id',ident,'version',ver);
    when 'shared','lend','borrow','receive','repay','net' then
      if exists(select 1 from public.phase2_events where owner_id=p_owner and source_key=p_source) then
        raise exception 'Request predates this interface' using errcode='22023';
      end if;
      perform pg_advisory_xact_lock(hashtextextended('phase2:'||p_owner::text,0));
      if p_action='shared' then
        ident:=public.phase25_shared_for_owner(p_owner,p_source,(p_payload->>'date')::date,p_payload->>'description',
          p_payload->>'category',(p_payload->>'amount')::bigint,(p_payload->>'payer')::uuid,(p_payload->>'group')::uuid,
          p_payload->>'method',p_payload->'shares',(p_payload->>'replaces')::uuid);
      elsif p_action in ('lend','borrow') then
        ident:=public.phase2_write_loan(p_owner,p_source,(p_payload->>'date')::date,p_payload->>'description',p_action,
          (p_payload->>'person')::uuid,(p_payload->>'amount')::bigint);
      else
        ident:=public.phase2_write_settlement(p_owner,p_source,(p_payload->>'date')::date,p_payload->>'description',p_action,p_payload->'allocations');
      end if;
      new_note:=public.phase25_note(p_payload->>'note');
      update public.phase2_events set note=new_note where id=ident and owner_id=p_owner;
      insert into public.phase2_note_revisions(owner_id,event_id,version,note) values(p_owner,ident,1,new_note);
      saved:=jsonb_build_object('id',ident,'version',1);
    when 'void' then
      ident:=public.phase25_void_for_owner(p_owner,(p_payload->>'id')::uuid); saved:=jsonb_build_object('id',ident);
    else raise exception 'Unsupported operation' using errcode='22023';
  end case;
  insert into public.phase25_requests(owner_id,source_key,action,payload,result) values(p_owner,p_source,p_action,p_payload,saved);
  return saved;
end $$;

create or replace view public.active_expenses with(security_invoker=true) as
  select e.id,e.owner_id,r.version,r.occurred_on,r.paise::text as paise,r.description,r.category,r.coverage,r.recorded_at,r.note,r.category_id
  from public.expenses e join public.expense_revisions r on r.expense_id=e.id and r.version=e.current_version where r.action<>'void';

do $$ declare rel text; begin
  foreach rel in array array['expense_categories','category_labels','category_learning','phase25_requests','phase2_note_revisions'] loop
    execute format('alter table public.%I enable row level security',rel);
    execute format('create policy owner_read on public.%I for select to authenticated using(owner_id=auth.uid())',rel);
    execute format('revoke all on public.%I from public,anon,authenticated,service_role',rel);
    execute format('grant select on public.%I to authenticated',rel);
  end loop;
end $$;
revoke all on function public.phase25_normalize(text),public.phase25_note(text),public.phase25_authorize(uuid),
  public.phase25_seed_categories(uuid),public.phase25_category_guard(),public.phase25_void_for_owner(uuid,uuid),
  public.phase25_shared_for_owner(uuid,text,date,text,text,bigint,uuid,uuid,text,jsonb,uuid) from public,anon,authenticated,service_role;
revoke all on function public.phase25_context(uuid),public.phase25_category(uuid,text,uuid,text),public.phase25_mutate(uuid,text,text,jsonb)
  from public,anon,authenticated,service_role;
grant execute on function public.phase25_context(uuid),public.phase25_category(uuid,text,uuid,text),public.phase25_mutate(uuid,text,text,jsonb)
  to authenticated,service_role;

commit;
