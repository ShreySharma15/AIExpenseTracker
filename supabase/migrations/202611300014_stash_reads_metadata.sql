begin;

-- Additive presentation metadata only. No ledger, category name/identity, quota,
-- source, callback, date or financial value is changed by this migration.
alter table public.expense_categories add column style_icon text;
alter table public.expense_categories add column style_color text;
alter table public.expense_groups add column style_icon text;
alter table public.expense_groups add column style_color text;
alter table public.expense_categories add constraint category_style_icon check(style_icon is null or style_icon in ('utensils','car','basket','zap','bag','heart','house','film','repeat','education','sparkles','plane','other'));
alter table public.expense_categories add constraint category_style_color check(style_color is null or style_color in ('blue','mint','peach','violet','gold','rose'));
alter table public.expense_groups add constraint group_style_icon check(style_icon is null or style_icon in ('house','plane','users','heart','basket','other'));
alter table public.expense_groups add constraint group_style_color check(style_color is null or style_color in ('blue','mint','peach','violet','gold','rose'));

create function public.phase26_style(p_owner uuid,p_source text,p_kind text,p_id uuid,p_icon text,p_color text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare saved public.phase25_requests%rowtype; body jsonb:=jsonb_build_object('kind',p_kind,'id',p_id,'icon',p_icon,'color',p_color);
begin
  perform public.phase25_authorize(p_owner);
  if p_source is null or length(p_source) not between 1 and 140 or p_kind not in ('category','group') or p_kind is null then
    raise exception 'Invalid metadata request' using errcode='22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('phase25:'||p_owner::text,0));
  select * into saved from public.phase25_requests where owner_id=p_owner and source_key=p_source;
  if found then
    if saved.action<>'style' or saved.payload<>body then raise exception 'Request reused' using errcode='22023'; end if;
    return saved.result;
  end if;
  if p_kind='category' then
    update public.expense_categories set style_icon=p_icon,style_color=p_color where owner_id=p_owner and id=p_id and archived_at is null;
  else
    update public.expense_groups set style_icon=p_icon,style_color=p_color where owner_id=p_owner and id=p_id and archived_at is null;
  end if;
  if not found then raise exception 'Record unavailable' using errcode='22023'; end if;
  insert into public.phase25_requests(owner_id,source_key,action,payload,result) values(p_owner,p_source,'style',body,body);
  return body;
end $$;

create function public.phase26_read(p_owner uuid,p_start date,p_end date,p_filter jsonb default '{}',p_limit integer default 25,p_offset integer default 0) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare query text:=lower(coalesce(p_filter->>'q','')); cat uuid:=nullif(p_filter->>'category','')::uuid;
  person uuid:=nullif(p_filter->>'person','')::uuid; grp uuid:=nullif(p_filter->>'group','')::uuid;
  state text:=coalesce(p_filter->>'status','active'); typ text:=coalesce(p_filter->>'type','all'); days integer;
begin
  perform public.phase25_authorize(p_owner);
  if p_start is null or p_end is null or not isfinite(p_start) or not isfinite(p_end) or p_start>=p_end or p_end-p_start>36600
    or p_limit is null or p_limit not between 1 and 50 or p_offset is null or p_offset not between 0 and 100000
    or p_filter is null or jsonb_typeof(p_filter)<>'object' or char_length(query)>200
    or state not in ('active','all','voided') or typ not in ('all','expenses','splits','loans','settlements','personal','shared','lend','borrow','receive','repay','net')
    or exists(select 1 from jsonb_object_keys(p_filter) k where k not in ('q','category','person','group','status','type')) then
    raise exception 'Invalid bounded query' using errcode='22023';
  end if;
  days:=case when (statement_timestamp() at time zone 'Asia/Kolkata')::date>=p_start and (statement_timestamp() at time zone 'Asia/Kolkata')::date<p_end
    then (statement_timestamp() at time zone 'Asia/Kolkata')::date-p_start+1 else p_end-p_start end;
  return(with joined as materialized(
    select h.*,c.name as current_category,c.builtin_key,c.style_icon,c.style_color,e.group_id,g.name as group_name,e.payer_id,
      coalesce((select jsonb_agg(p.display_name order by p.display_name,p.id) from public.people p where p.owner_id=p_owner and (
        exists(select 1 from public.phase2_shares s where s.owner_id=p_owner and s.event_id=h.id and s.person_id=p.id)
        or exists(select 1 from public.phase2_obligations o where o.owner_id=p_owner and o.event_id=h.id and o.person_id=p.id)
        or exists(select 1 from public.phase2_settlements a join public.phase2_obligations o on o.owner_id=a.owner_id and o.id=a.obligation_id where a.owner_id=p_owner and a.event_id=h.id and o.person_id=p.id))), '[]'::jsonb) as people_names
    from public.phase25_history_rows h left join public.expense_categories c on c.owner_id=p_owner and c.id=h.category_id
      left join public.phase2_events e on e.owner_id=p_owner and e.id=h.id
      left join public.expense_groups g on g.owner_id=p_owner and g.id=e.group_id
    where h.owner_id=p_owner and h.occurred_on>=p_start and h.occurred_on<p_end
      and (state='all' or (state='voided')=h.voided)
      and(cat is null or h.category_id=cat) and(grp is null or e.group_id=grp)
      and(typ='all' or h.kind=typ or (typ='expenses' and h.kind in ('personal','shared')) or (typ='splits' and h.kind='shared')
        or(typ='loans' and h.kind in ('lend','borrow')) or(typ='settlements' and h.kind in ('receive','repay','net')))
      and(person is null or exists(select 1 from public.phase2_shares s where s.owner_id=p_owner and s.event_id=h.id and s.person_id=person)
        or exists(select 1 from public.phase2_obligations o where o.owner_id=p_owner and o.event_id=h.id and o.person_id=person)
        or exists(select 1 from public.phase2_settlements a join public.phase2_obligations o on o.owner_id=a.owner_id and o.id=a.obligation_id where a.owner_id=p_owner and a.event_id=h.id and o.person_id=person))
  ), rows as materialized(select * from joined where query='' or position(query in lower(description||E'\n'||coalesce(note,'')||E'\n'||coalesce(current_category,category,'')||E'\n'||coalesce(group_name,'')||E'\n'||people_names::text))>0),
  totals as(select coalesce(sum(personal_paise::numeric),0) as personal,coalesce(sum(greatest(-cash_paise::numeric,0)),0) as paid,coalesce(sum(greatest(cash_paise::numeric,0)),0) as received,count(*) as entries from rows)
  select jsonb_build_object('start',p_start,'end',p_end,'days',days,'total',entries,'personal_paise',personal::text,'paid_paise',paid::text,'received_paise',received::text,
    'average_paise',div(personal*2+days,days*2)::text,
    'entries',coalesce((select jsonb_agg(to_jsonb(page) order by occurred_on desc,recorded_at desc,id,kind) from(select * from rows order by occurred_on desc,recorded_at desc,id,kind limit p_limit offset p_offset) page),'[]'::jsonb),
    'categories',coalesce((select jsonb_agg(to_jsonb(a) order by a.personal_paise::numeric desc,a.name,a.category_id) from(
      select category_id,coalesce(current_category,category) as name,builtin_key,style_icon,style_color,sum(personal_paise::numeric)::text as personal_paise,count(*) as entries from rows where personal_paise::numeric>0 group by category_id,coalesce(current_category,category),builtin_key,style_icon,style_color) a),'[]'::jsonb),
    'daily',coalesce((select jsonb_agg(to_jsonb(a) order by day) from(select occurred_on as day,sum(personal_paise::numeric)::text as personal_paise,sum(greatest(-cash_paise::numeric,0))::text as paid_paise,sum(greatest(cash_paise::numeric,0))::text as received_paise,count(*) as entries from rows group by occurred_on) a),'[]'::jsonb),
    'monthly',coalesce((select jsonb_agg(to_jsonb(a) order by month) from(select to_char(occurred_on,'YYYY-MM') as month,sum(personal_paise::numeric)::text as personal_paise from rows group by to_char(occurred_on,'YYYY-MM')) a),'[]'::jsonb),
    'largest',coalesce((select jsonb_agg(to_jsonb(a) order by personal_paise::numeric desc,occurred_on desc,id) from(select id,description,occurred_on,personal_paise from rows where personal_paise::numeric>0 order by personal_paise::numeric desc,occurred_on desc,id limit 5) a),'[]'::jsonb)
  ) from totals);
end $$;

create function public.phase26_detail(p_owner uuid,p_id uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  perform public.phase25_authorize(p_owner);
  if not exists(select 1 from public.phase25_history_rows where owner_id=p_owner and id=p_id) then raise exception 'Record unavailable' using errcode='22023'; end if;
  return jsonb_build_object(
    'entry',(select to_jsonb(h) from public.phase25_history_rows h where owner_id=p_owner and id=p_id),
    'shares',coalesce((select jsonb_agg(to_jsonb(s)||jsonb_build_object('paise',s.paise::text) order by position) from public.phase2_shares s where owner_id=p_owner and event_id=p_id),'[]'::jsonb),
    'obligations',coalesce((select jsonb_agg(to_jsonb(o)) from public.phase2_open_obligations o where owner_id=p_owner and event_id=p_id),'[]'::jsonb),
    'allocations',coalesce((select jsonb_agg(to_jsonb(a)||jsonb_build_object('paise',a.paise::text)) from public.phase2_settlement_details a where owner_id=p_owner and event_id=p_id),'[]'::jsonb),
    'revisions',coalesce((select jsonb_agg(to_jsonb(r)||jsonb_build_object('paise',r.paise::text) order by version desc) from public.expense_revisions r where expense_id=p_id),'[]'::jsonb),
    'notes',coalesce((select jsonb_agg(to_jsonb(n) order by version desc) from public.phase2_note_revisions n where owner_id=p_owner and event_id=p_id),'[]'::jsonb),
    'event',(select to_jsonb(e)||jsonb_build_object('amount_paise',e.amount_paise::text,'personal_paise',e.personal_paise::text,'cash_paise',e.cash_paise::text) from public.phase2_events e where owner_id=p_owner and id=p_id));
end $$;

create function public.phase26_groups(p_owner uuid,p_start date,p_end date,p_limit integer default 20,p_offset integer default 0,p_group uuid default null,p_query text default '',p_archived boolean default false,p_settled boolean default true) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  perform public.phase25_authorize(p_owner);
  if p_start is null or p_end is null or not isfinite(p_start) or not isfinite(p_end) or p_start>=p_end or p_end-p_start>36600 or p_limit is null or p_limit not between 1 and 50 or p_offset is null or p_offset not between 0 and 100000 or char_length(coalesce(p_query,''))>80 then raise exception 'Invalid group range' using errcode='22023'; end if;
  return(with filtered as materialized(
    select g.* from public.expense_groups g where g.owner_id=p_owner and(p_group is null or g.id=p_group)
    and(coalesce(p_query,'')='' or position(public.phase25_normalize(p_query) in public.phase25_normalize(g.name))>0)
    and(p_group is not null or p_archived or g.archived_at is null or exists(select 1 from public.phase2_open_obligations o join public.phase2_events e on e.owner_id=o.owner_id and e.id=o.event_id where o.owner_id=p_owner and e.group_id=g.id and o.remaining_paise::numeric>0))
    and(p_settled or exists(select 1 from public.phase2_open_obligations o join public.phase2_events e on e.owner_id=o.owner_id and e.id=o.event_id where o.owner_id=p_owner and e.group_id=g.id and o.remaining_paise::numeric>0)))
    select jsonb_build_object('total',(select count(*) from filtered),'items',coalesce((select jsonb_agg(to_jsonb(g)||jsonb_build_object(
    'members',(select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'name',p.display_name,'archived',p.archived_at is not null) order by m.position),'[]') from public.expense_group_members m join public.people p on p.owner_id=m.owner_id and p.id=m.person_id where m.owner_id=p_owner and m.group_id=g.id),
    'spending',(select coalesce(sum(e.amount_paise),0)::text from public.phase2_events e where e.owner_id=p_owner and e.group_id=g.id and e.kind='shared' and e.occurred_on>=p_start and e.occurred_on<p_end and not exists(select 1 from public.phase2_voids v where v.owner_id=p_owner and v.event_id=e.id)),
    'personal_paise',(select coalesce(sum(e.personal_paise),0)::text from public.phase2_events e where e.owner_id=p_owner and e.group_id=g.id and e.kind='shared' and e.occurred_on>=p_start and e.occurred_on<p_end and not exists(select 1 from public.phase2_voids v where v.owner_id=p_owner and v.event_id=e.id)),
    'debts',coalesce((select jsonb_agg(to_jsonb(o)||jsonb_build_object('name',p.display_name)) from public.phase2_open_obligations o join public.phase2_events e on e.owner_id=o.owner_id and e.id=o.event_id join public.people p on p.owner_id=o.owner_id and p.id=o.person_id where o.owner_id=p_owner and e.group_id=g.id and o.remaining_paise::numeric>0),'[]'::jsonb)
  ) order by g.name,g.id) from (select * from filtered order by name,id limit p_limit offset p_offset) g),'[]'::jsonb)));
end $$;

create function public.phase26_people(p_owner uuid,p_query text default '',p_settled boolean default true,p_archived boolean default false,p_limit integer default 20,p_offset integer default 0) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform public.phase25_authorize(p_owner);
  if char_length(coalesce(p_query,''))>80 or p_limit is null or p_limit not between 1 and 20 or p_offset is null or p_offset not between 0 and 100000 then raise exception 'Invalid contact page' using errcode='22023'; end if;
  return(with rows as materialized(select p.*,coalesce(b.receivable_paise,'0') as receivable_paise,coalesce(b.payable_paise,'0') as payable_paise,
    coalesce((select jsonb_agg(to_jsonb(a)) from(select id,alias from public.person_aliases where owner_id=p_owner and person_id=p.id order by alias,id) a),'[]') as aliases
    from public.people p left join public.phase2_balances b on b.owner_id=p_owner and b.person_id=p.id where p.owner_id=p_owner
    and(p_archived or p.archived_at is null or coalesce(b.receivable_paise,'0')::numeric>0 or coalesce(b.payable_paise,'0')::numeric>0)
    and(p_settled or coalesce(b.receivable_paise,'0')::numeric>0 or coalesce(b.payable_paise,'0')::numeric>0)
    and(coalesce(p_query,'')='' or position(public.phase25_normalize(p_query) in public.phase25_normalize(p.display_name))>0 or exists(select 1 from public.person_aliases a where a.owner_id=p_owner and a.person_id=p.id and position(public.phase25_normalize(p_query) in public.phase25_normalize(a.alias))>0)))
    select jsonb_build_object('total',(select count(*) from rows),'items',coalesce((select jsonb_agg(to_jsonb(p) order by display_name,id) from(select * from rows order by display_name,id limit p_limit offset p_offset) p),'[]')));
end $$;

-- Same logical table inventory, extended nullable metadata columns; old v13
-- exports remain restorable with defaults. New exports declare schema 14.
create or replace function public.phase25_recovery_snapshot(p_owner uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  perform public.phase25_authorize(p_owner);
  return (with base as(select public.phase25_snapshot(p_owner) as body)
    select body||jsonb_build_object('schema_version',14,'tables',(body->'tables')||jsonb_build_object('phase25_updates',coalesce((
      select jsonb_agg(jsonb_build_object('owner_id',owner_id,'source_key',source_key,'fingerprint',fingerprint,'created_at',created_at,'expires_at',expires_at,'response',null) order by source_key)
      from public.phase25_updates where owner_id=p_owner),'[]'::jsonb))) from base);
end $$;

revoke all on function public.phase26_style(uuid,text,text,uuid,text,text),public.phase26_read(uuid,date,date,jsonb,integer,integer),public.phase26_detail(uuid,uuid),public.phase26_groups(uuid,date,date,integer,integer,uuid,text,boolean,boolean),public.phase26_people(uuid,text,boolean,boolean,integer,integer) from public,anon,authenticated,service_role;
grant execute on function public.phase26_style(uuid,text,text,uuid,text,text),public.phase26_read(uuid,date,date,jsonb,integer,integer),public.phase26_detail(uuid,uuid),public.phase26_groups(uuid,date,date,integer,integer,uuid,text,boolean,boolean),public.phase26_people(uuid,text,boolean,boolean,integer,integer) to authenticated;
commit;
