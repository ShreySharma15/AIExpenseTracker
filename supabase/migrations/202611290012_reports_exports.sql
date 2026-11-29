begin;

create view public.phase25_history_rows with(security_invoker=true) as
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
    case when v.event_id is null then e.cash_paise::text else '0' end,e.note,null::text,v.event_id is not null,e.replaces_id
  from public.phase2_events e left join public.phase2_voids v on v.owner_id=e.owner_id and v.event_id=e.id;
revoke all on public.phase25_history_rows from public,anon,authenticated,service_role;
grant select on public.phase25_history_rows to authenticated;

create function public.phase25_history(p_owner uuid,p_start date default null,p_end date default null,p_search text default '',
  p_person uuid default null,p_limit integer default 25,p_offset integer default 0,p_voids boolean default false,p_kind text default null) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform public.phase25_authorize(p_owner);
  if p_limit is null or p_offset is null or p_limit not between 1 and 50 or p_offset not between 0 and 100000 or char_length(coalesce(p_search,''))>200
    or (p_start is not null and p_end is not null and p_start>=p_end)
    or (p_kind is not null and p_kind not in ('personal','shared','lend','borrow','receive','repay','net')) then
    raise exception 'Invalid history query' using errcode='22023';
  end if;
  return (with filtered as materialized (
    select h.* from public.phase25_history_rows h where h.owner_id=p_owner
      and (p_start is null or h.occurred_on>=p_start) and (p_end is null or h.occurred_on<p_end)
      and (p_voids or not h.voided) and (p_kind is null or h.kind=p_kind)
      and (coalesce(p_search,'')='' or position(lower(p_search) in lower(h.description||E'\n'||coalesce(h.note,'')))>0)
      and (p_person is null or (h.kind<>'personal' and (
        exists(select 1 from public.phase2_shares s where s.owner_id=p_owner and s.event_id=h.id and s.person_id=p_person)
        or exists(select 1 from public.phase2_obligations o where o.owner_id=p_owner and o.event_id=h.id and o.person_id=p_person)
        or exists(select 1 from public.phase2_settlements s join public.phase2_obligations o on o.owner_id=s.owner_id and o.id=s.obligation_id
          where s.owner_id=p_owner and s.event_id=h.id and o.person_id=p_person))))
  ) select jsonb_build_object('total',(select count(*) from filtered),'entries',coalesce((select jsonb_agg(to_jsonb(page) order by recorded_at desc,id,kind)
    from (select * from filtered order by recorded_at desc,id,kind limit p_limit offset p_offset) page),'[]'::jsonb)));
end $$;

create function public.phase25_personal_page(p_owner uuid,p_start date,p_end date,p_category text default null,p_search text default '',p_limit integer default 25,p_offset integer default 0)
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  perform public.phase25_authorize(p_owner);
  if p_limit is null or p_offset is null or p_limit not between 1 and 50 or p_offset not between 0 and 100000 or p_start is null or p_end is null
    or not isfinite(p_start) or not isfinite(p_end) or p_start>=p_end or char_length(coalesce(p_search,''))>200 then
    raise exception 'Invalid page' using errcode='22023';
  end if;
  return (with filtered as materialized (
    select e.* from public.active_expenses e left join public.expense_categories c on c.id=e.category_id and c.owner_id=p_owner
      where e.owner_id=p_owner and e.occurred_on>=p_start and e.occurred_on<p_end
      and (coalesce(p_category,'')='' or c.name=p_category or e.category=p_category)
      and (coalesce(p_search,'')='' or position(lower(p_search) in lower(e.description||E'\n'||coalesce(e.note,'')))>0)
  ) select jsonb_build_object('total',(select count(*) from filtered),'entries',coalesce((select jsonb_agg(to_jsonb(page) order by occurred_on desc,recorded_at desc,id)
    from(select * from filtered order by occurred_on desc,recorded_at desc,id limit p_limit offset p_offset) page),'[]'::jsonb)));
end $$;

create function public.phase25_report_at(p_owner uuid,p_start date,p_end date,p_now timestamptz,p_phase2 boolean default true) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare today date:=(p_now at time zone 'Asia/Kolkata')::date; days integer;
begin
  perform public.phase25_authorize(p_owner);
  if p_start is null or p_end is null or not isfinite(p_start) or not isfinite(p_end) or p_start>=p_end or p_end-p_start>36600 then
    raise exception 'Choose a bounded reporting period' using errcode='22023';
  end if;
  days:=case when today>=p_start and today<p_end then today-p_start+1 else p_end-p_start end;
  return (with rows as materialized(select * from public.phase25_history_rows where owner_id=p_owner and not voided and occurred_on>=p_start and occurred_on<p_end and(coalesce(p_phase2,false) or kind='personal')),
    totals as(select coalesce(sum(personal_paise::numeric),0) as personal,coalesce(sum(greatest(-cash_paise::numeric,0)),0) as paid,
      coalesce(sum(greatest(cash_paise::numeric,0)),0) as received,count(*) as entries from rows)
    select jsonb_build_object('start',p_start,'end',p_end,'days',days,'personal_paise',personal::text,'paid_paise',paid::text,'received_paise',received::text,
      'average_paise',div(personal*2+days,days*2)::text,'entries',entries,
      'categories',coalesce((select jsonb_agg(to_jsonb(cats) order by name,category_id) from (
        select r.category_id,coalesce(c.name,r.category) as name,sum(r.personal_paise::numeric)::text as personal_paise,count(*) as entries
        from rows r left join public.expense_categories c on c.id=r.category_id and c.owner_id=p_owner
        where r.personal_paise::numeric>0 group by r.category_id,coalesce(c.name,r.category)) cats),'[]'::jsonb)) from totals);
end $$;

create function public.phase25_report(p_owner uuid,p_start date,p_end date,p_previous_start date default null,p_previous_end date default null,p_phase2 boolean default true) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
  perform public.phase25_authorize(p_owner); result:=public.phase25_report_at(p_owner,p_start,p_end,statement_timestamp(),p_phase2);
  if p_previous_start is not null and p_previous_end is not null then
    result:=result||jsonb_build_object('previous',public.phase25_report_at(p_owner,p_previous_start,p_previous_end,statement_timestamp(),p_phase2));
  end if;
  return result;
end $$;

create function public.phase25_quota_at(p_owner uuid,p_now timestamptz) returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object('limit',10,'used',count(*),'remaining',greatest(10-count(*),0),'day',(p_now at time zone 'America/Los_Angeles')::date,
    'reset_at',(((p_now at time zone 'America/Los_Angeles')::date+1)::timestamp at time zone 'America/Los_Angeles'),
    'interval_seconds',15)
  from public.ai_requests where owner_id=p_owner and quota_date=(p_now at time zone 'America/Los_Angeles')::date
$$;
create function public.phase25_quota(p_owner uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin perform public.phase25_authorize(p_owner); return public.phase25_quota_at(p_owner,statement_timestamp()); end $$;

create function public.phase25_directory(p_owner uuid,p_kind text,p_query text default '',p_limit integer default 10,p_offset integer default 0,p_archived boolean default false) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare query text:=public.phase25_normalize(coalesce(p_query,''));
begin
  perform public.phase25_authorize(p_owner);
  if p_limit is null or p_offset is null or p_limit not between 1 and 20 or p_offset not between 0 and 100000 or char_length(query)>80 then raise exception 'Invalid directory query' using errcode='22023'; end if;
  if p_kind='people' then
    return(with candidates as materialized(
      select p.*,public.phase25_normalize(p.display_name)=query or exists(select 1 from public.person_aliases a where a.owner_id=p_owner and a.person_id=p.id and public.phase25_normalize(a.alias)=query) as exact
        from public.people p where p.owner_id=p_owner and (p_archived or p.archived_at is null)
        and (query='' or position(query in public.phase25_normalize(p.display_name))>0 or exists(select 1 from public.person_aliases a where a.owner_id=p_owner and a.person_id=p.id and position(query in public.phase25_normalize(a.alias))>0))
    ) select jsonb_build_object('total',(select count(*) from candidates),'items',coalesce((select jsonb_agg(to_jsonb(page) order by exact desc,display_name,id) from (
      select p.*,coalesce(b.receivable_paise,'0') as receivable_paise,coalesce(b.payable_paise,'0') as payable_paise,
        coalesce((select jsonb_agg(to_jsonb(a)) from(select id,alias from public.person_aliases where owner_id=p_owner and person_id=p.id order by alias,id limit 20) a),'[]'::jsonb) as aliases
        from candidates p left join public.phase2_balances b on b.owner_id=p_owner and b.person_id=p.id
        order by p.exact desc,p.display_name,p.id limit p_limit offset p_offset) page),'[]'::jsonb)));
  elsif p_kind='groups' then
    return(with candidates as materialized(select g.*,public.phase25_normalize(g.name)=query as exact from public.expense_groups g
      where g.owner_id=p_owner and (p_archived or g.archived_at is null) and(query='' or position(query in public.phase25_normalize(g.name))>0))
      select jsonb_build_object('total',(select count(*) from candidates),'items',coalesce((select jsonb_agg(to_jsonb(page) order by exact desc,name,id) from (
        select g.*,coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'name',p.display_name,'saved',p.is_saved,'archived',p.archived_at is not null) order by m.position)
          from public.expense_group_members m join public.people p on p.owner_id=m.owner_id and p.id=m.person_id where m.owner_id=p_owner and m.group_id=g.id),'[]'::jsonb) as members
        from candidates g order by g.exact desc,g.name,g.id limit p_limit offset p_offset) page),'[]'::jsonb)));
  else raise exception 'Unsupported directory' using errcode='22023';
  end if;
end $$;

create function public.phase25_debts(p_owner uuid,p_person uuid,p_direction text default null,p_limit integer default 10,p_offset integer default 0) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform public.phase25_authorize(p_owner);
  if p_limit is null or p_offset is null or p_limit not between 1 and 20 or p_offset not between 0 and 100000 or (p_direction is not null and p_direction not in ('receivable','payable')) then
    raise exception 'Invalid debt query' using errcode='22023';
  end if;
  return(with rows as materialized(select * from public.phase2_open_obligations where owner_id=p_owner and person_id=p_person
    and remaining_paise::bigint>0 and(p_direction is null or direction=p_direction))
    select jsonb_build_object('total',(select count(*) from rows),'items',coalesce((select jsonb_agg(to_jsonb(page) order by occurred_on,id)
      from(select * from rows order by occurred_on,id limit p_limit offset p_offset) page),'[]'::jsonb)));
end $$;

create function public.phase25_balances(p_owner uuid,p_limit integer default 10,p_offset integer default 0) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform public.phase25_authorize(p_owner);
  if p_limit is null or p_offset is null or p_limit not between 1 and 20 or p_offset not between 0 and 100000 then raise exception 'Invalid balance query' using errcode='22023'; end if;
  return(with balances as materialized(select b.*,p.display_name,p.archived_at from public.phase2_balances b join public.people p on p.owner_id=b.owner_id and p.id=b.person_id
    where b.owner_id=p_owner and(b.receivable_paise::numeric>0 or b.payable_paise::numeric>0))
    select jsonb_build_object('receivable_paise',coalesce((select sum(receivable_paise::numeric)::text from balances),'0'),
      'payable_paise',coalesce((select sum(payable_paise::numeric)::text from balances),'0'),'total',(select count(*) from balances),
      'items',coalesce((select jsonb_agg(to_jsonb(page) order by display_name,person_id) from(select * from balances order by display_name,person_id limit p_limit offset p_offset) page),'[]'::jsonb)));
end $$;

-- Versioned logical snapshot follows. No callback/session tokens or platform secrets.

create function public.phase25_snapshot(p_owner uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform public.phase25_authorize(p_owner);
  -- One SELECT snapshot: no pagination between mutable tables and no mixed revisions.
  return jsonb_build_object('schema_version',12,'currency','INR','timezone','Asia/Kolkata','owner_id',p_owner,'exported_at',statement_timestamp(),
    'tables',jsonb_build_object(
      'expense_categories',coalesce((select jsonb_agg(to_jsonb(t) order by id) from public.expense_categories t where owner_id=p_owner),'[]'::jsonb),
      'category_labels',coalesce((select jsonb_agg(to_jsonb(t) order by label) from public.category_labels t where owner_id=p_owner),'[]'::jsonb),
      'category_learning',coalesce((select jsonb_agg(to_jsonb(t) order by description_key) from public.category_learning t where owner_id=p_owner),'[]'::jsonb),
      'expenses',coalesce((select jsonb_agg(to_jsonb(t) order by id) from public.expenses t where owner_id=p_owner),'[]'::jsonb),
      'expense_revisions',coalesce((select jsonb_agg(to_jsonb(t)||jsonb_build_object('paise',t.paise::text) order by expense_id,version)
        from public.expense_revisions t where exists(select 1 from public.expenses e where e.owner_id=p_owner and e.id=t.expense_id)),'[]'::jsonb),
      'telegram_corrections',coalesce((select jsonb_agg(to_jsonb(t) order by source_key) from public.telegram_corrections t where owner_id=p_owner),'[]'::jsonb),
      'people',coalesce((select jsonb_agg(to_jsonb(t) order by id) from public.people t where owner_id=p_owner),'[]'::jsonb),
      'person_aliases',coalesce((select jsonb_agg(to_jsonb(t) order by id) from public.person_aliases t where owner_id=p_owner),'[]'::jsonb),
      'expense_groups',coalesce((select jsonb_agg(to_jsonb(t) order by id) from public.expense_groups t where owner_id=p_owner),'[]'::jsonb),
      'expense_group_members',coalesce((select jsonb_agg(to_jsonb(t) order by group_id,position) from public.expense_group_members t where owner_id=p_owner),'[]'::jsonb),
      'phase2_events',coalesce((select jsonb_agg(to_jsonb(t)||jsonb_build_object('amount_paise',t.amount_paise::text,'personal_paise',t.personal_paise::text,'cash_paise',t.cash_paise::text) order by id)
        from public.phase2_events t where owner_id=p_owner),'[]'::jsonb),
      'phase2_shares',coalesce((select jsonb_agg(to_jsonb(t)||jsonb_build_object('paise',t.paise::text) order by event_id,position) from public.phase2_shares t where owner_id=p_owner),'[]'::jsonb),
      'phase2_obligations',coalesce((select jsonb_agg(to_jsonb(t)||jsonb_build_object('paise',t.paise::text) order by id) from public.phase2_obligations t where owner_id=p_owner),'[]'::jsonb),
      'phase2_settlements',coalesce((select jsonb_agg(to_jsonb(t)||jsonb_build_object('paise',t.paise::text) order by event_id,obligation_id) from public.phase2_settlements t where owner_id=p_owner),'[]'::jsonb),
      'phase2_voids',coalesce((select jsonb_agg(to_jsonb(t) order by event_id) from public.phase2_voids t where owner_id=p_owner),'[]'::jsonb),
      'phase2_note_revisions',coalesce((select jsonb_agg(to_jsonb(t) order by event_id,version) from public.phase2_note_revisions t where owner_id=p_owner),'[]'::jsonb),
      'phase25_requests',coalesce((select jsonb_agg(to_jsonb(t) order by source_key) from public.phase25_requests t where owner_id=p_owner),'[]'::jsonb),
      'ai_requests',coalesce((select jsonb_agg(to_jsonb(t) order by source_key) from public.ai_requests t where owner_id=p_owner),'[]'::jsonb)
    ),'exclusions',jsonb_build_array('auth credentials and sessions','Vault secrets','storage and platform settings','Telegram queue and delivery leases',
      'ephemeral AI/Telegram drafts','Phase 2.5 callback tokens and input state'));
end $$;

revoke all on function public.phase25_history(uuid,date,date,text,uuid,integer,integer,boolean,text),
  public.phase25_personal_page(uuid,date,date,text,text,integer,integer),public.phase25_report_at(uuid,date,date,timestamptz,boolean),
  public.phase25_report(uuid,date,date,date,date,boolean),public.phase25_quota_at(uuid,timestamptz),public.phase25_quota(uuid),
  public.phase25_directory(uuid,text,text,integer,integer,boolean),public.phase25_debts(uuid,uuid,text,integer,integer),
  public.phase25_balances(uuid,integer,integer),public.phase25_snapshot(uuid) from public,anon,authenticated,service_role;
grant execute on function public.phase25_history(uuid,date,date,text,uuid,integer,integer,boolean,text),
  public.phase25_personal_page(uuid,date,date,text,text,integer,integer),public.phase25_report(uuid,date,date,date,date,boolean),public.phase25_quota(uuid),
  public.phase25_directory(uuid,text,text,integer,integer,boolean),public.phase25_debts(uuid,uuid,text,integer,integer),
  public.phase25_balances(uuid,integer,integer),public.phase25_snapshot(uuid) to authenticated,service_role;

commit;
