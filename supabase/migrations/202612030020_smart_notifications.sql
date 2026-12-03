begin;
-- Additive operational state only. No financial/Auth/quota/replay rows changed.
create table public.notification_preferences(
 owner_id uuid primary key references auth.users(id), value jsonb not null default '{}',
 telegram_not_before timestamptz not null default '-infinity',
 revision bigint not null default 1, enabled_at timestamptz not null default clock_timestamp(), updated_at timestamptz not null default clock_timestamp()
);
create table public.notification_subscriptions(
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id), device_id uuid not null,
 label text not null check(length(label) between 1 and 60), endpoint text, endpoint_hash text not null,
 p256dh text, auth_key text, key_version text not null, generation integer not null default 1,
 active boolean not null default true, created_at timestamptz not null default clock_timestamp(), updated_at timestamptz not null default clock_timestamp(),
 unique(owner_id,device_id), unique(owner_id,endpoint_hash), unique(owner_id,id),
 check(not active or(endpoint is not null and p256dh is not null and auth_key is not null))
);
create table public.notification_events(
 id uuid primary key default gen_random_uuid(),owner_id uuid not null references auth.users(id), event_key text not null,
 types text[] not null, scheduled_at timestamptz not null default clock_timestamp(), period_day date not null default (clock_timestamp() at time zone 'Asia/Kolkata')::date, created_at timestamptz not null default clock_timestamp(), expires_at timestamptz not null,
 unique(owner_id,event_key), unique(owner_id,id)
);
create table public.notification_slots(owner_id uuid not null references auth.users(id),slot_key text not null, event_id uuid not null,
 primary key(owner_id,slot_key),foreign key(owner_id,event_id) references public.notification_events(owner_id,id) on delete cascade);
create table public.notification_deliveries(
 id uuid primary key default gen_random_uuid(),owner_id uuid not null, event_id uuid not null, destination text not null,
 subscription_id uuid, generation integer, channel text not null check(channel in('pwa','telegram')),types text[] not null,
 state text not null default 'queued' check(state in('queued','claimed','attempted','accepted','uncertain','failed','expired','suppressed')),
 lease_token uuid,lease_until timestamptz, attempts integer not null default 0 check(attempts between 0 and 3),next_attempt timestamptz not null default clock_timestamp(),
 expires_at timestamptz not null,created_at timestamptz not null default clock_timestamp(),updated_at timestamptz not null default clock_timestamp(),
 template_id text, image_id text,error_code text,
 unique(owner_id,event_id,destination), foreign key(owner_id,event_id) references public.notification_events(owner_id,id) on delete cascade,
 foreign key(owner_id,subscription_id) references public.notification_subscriptions(owner_id,id)
);
create index notification_queue on public.notification_deliveries(next_attempt) where state='queued';
create table public.notification_attempts(id uuid primary key default gen_random_uuid(),delivery_id uuid not null references public.notification_deliveries(id) on delete cascade,
 owner_id uuid not null references auth.users(id),attempt integer not null, state text not null, created_at timestamptz not null default clock_timestamp());
create table public.notification_signals(owner_id uuid primary key references auth.users(id),changed_at timestamptz not null default clock_timestamp());

-- Raw credentials and queue mutation are never exposed by ordinary table grants.
do $$declare t text;begin foreach t in array array['notification_preferences','notification_subscriptions','notification_events','notification_slots','notification_deliveries','notification_attempts','notification_signals'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant all on public.%I to service_role',t);
 execute format('create policy owner_scope on public.%I for all to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid())',t);
end loop;end$$;

create function public.notification_control(p_owner uuid,p_action text,p_value jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare pref public.notification_preferences%rowtype; sub public.notification_subscriptions%rowtype; v jsonb; n integer; k text;
begin
 perform public.phase25_authorize(p_owner);
 perform pg_advisory_xact_lock(hashtextextended('notifications:'||p_owner::text,0));
 insert into public.notification_preferences(owner_id) values(p_owner) on conflict do nothing;
 select * into pref from public.notification_preferences where owner_id=p_owner;
 if p_action='preferences' then
  if p_value is null or jsonb_typeof(p_value)<>'object' or pg_column_size(p_value)>4096 or exists(select 1 from jsonb_object_keys(p_value) a where a not in
   ('enabled','pwa','telegram','daily','daily_time','daily_channel','weekly','weekly_day','weekly_time','weekly_channel','abnormal','abnormal_channel','multiplier_tenths','minimum_paise','baseline_days','minimum_days','cold_start','cold_start_paise','personality','images','image_percent','quiet','quiet_start','quiet_end','financial_details')) then raise exception 'Invalid preferences' using errcode='22023';end if;
  foreach k in array array['enabled','pwa','telegram','daily','weekly','abnormal','cold_start','images','quiet','financial_details'] loop
   if p_value ? k and jsonb_typeof(p_value->k)<>'boolean' then raise exception 'Invalid boolean' using errcode='22023';end if;
  end loop;
  foreach k in array array['daily_time','weekly_time','quiet_start','quiet_end'] loop
   if p_value ? k and not(p_value->>k ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$') then raise exception 'Invalid time' using errcode='22023';end if;
  end loop;
  foreach k in array array['daily_channel','weekly_channel','abnormal_channel'] loop
   if p_value ? k and p_value->>k not in('inherit','pwa','telegram','both','off') then raise exception 'Invalid channel' using errcode='22023';end if;
  end loop;
  foreach k in array array['weekly_day','multiplier_tenths','baseline_days','minimum_days','image_percent'] loop
   if p_value ? k and(jsonb_typeof(p_value->k)<>'number' or (p_value->>k)::numeric<>trunc((p_value->>k)::numeric)) then raise exception 'Invalid integer' using errcode='22023';end if;
  end loop;
  foreach k in array array['minimum_paise','cold_start_paise','daily_time','weekly_time','quiet_start','quiet_end','daily_channel','weekly_channel','abnormal_channel','personality'] loop
   if p_value ? k and jsonb_typeof(p_value->k)<>'string' then raise exception 'Invalid string' using errcode='22023';end if;
  end loop;
  v:=pref.value||p_value;
  if coalesce((v->>'weekly_day')::numeric,0) not between 0 and 6 or coalesce((v->>'weekly_day')::numeric,0)<>trunc(coalesce((v->>'weekly_day')::numeric,0))
   or coalesce((v->>'multiplier_tenths')::numeric,25) not between 10 and 100
   or coalesce((v->>'baseline_days')::numeric,30) not between 14 and 90 or coalesce((v->>'minimum_days')::numeric,14) not between 7 and coalesce((v->>'baseline_days')::numeric,30)
   or coalesce((v->>'image_percent')::numeric,20) not between 0 and 25
   or coalesce(v->>'minimum_paise','30000') !~ '^[0-9]{1,12}$' or coalesce(v->>'cold_start_paise','100000') !~ '^[0-9]{1,12}$'
   or coalesce(v->>'personality','mixed') not in('normal','funny','savage','mixed')
   or exists(select 1 from jsonb_each(v) j where j.value='null'::jsonb) then raise exception 'Invalid preferences' using errcode='22023';end if;
  update public.notification_preferences set value=v,revision=revision+1,enabled_at=case when coalesce((v->>'enabled')::boolean,false) and not coalesce((pref.value->>'enabled')::boolean,false) then clock_timestamp() else enabled_at end,updated_at=clock_timestamp() where owner_id=p_owner;
  -- Changes are revalidated at dispatch. Master-off fences pending work immediately.
  if not coalesce((v->>'enabled')::boolean,false) then
   update public.notification_deliveries set state='suppressed',error_code='master_disabled',lease_token=null,lease_until=null,updated_at=clock_timestamp() where owner_id=p_owner and state in('queued','claimed');
  end if;
 elsif p_action='register' then
  if length(coalesce(p_value->>'label','')) not between 1 and 60 or length(coalesce(p_value->>'endpoint','')) not between 20 and 2048
   or p_value->>'endpoint' !~ '^https://(fcm\.googleapis\.com/fcm/send/|updates\.push\.services\.mozilla\.com/wpush/v[12]/)[A-Za-z0-9_:%./=-]+$'
   or length(coalesce(p_value->>'p256dh','')) not between 85 and 90 or length(coalesce(p_value->>'auth','')) not between 22 and 24
   or length(coalesce(p_value->>'key_version','')) not between 1 and 100 then raise exception 'Invalid subscription' using errcode='22023';end if;
  select * into sub from public.notification_subscriptions where owner_id=p_owner and device_id=(p_value->>'device')::uuid;
  -- Clearing the HttpOnly device cookie must not strand a still-valid endpoint.
  -- Rebind the same owner's endpoint identity; its accepted/revoked history stays.
  if not found then
   select * into sub from public.notification_subscriptions where owner_id=p_owner and endpoint_hash=md5(p_value->>'endpoint');
   if found then update public.notification_subscriptions set device_id=(p_value->>'device')::uuid where id=sub.id;end if;
  end if;
  -- Identical retry/renewal keeps the generation and queued work intact.
  if found and sub.active and sub.endpoint=p_value->>'endpoint' and sub.p256dh=p_value->>'p256dh' and sub.auth_key=p_value->>'auth' and sub.key_version=p_value->>'key_version' then
   update public.notification_subscriptions set label=p_value->>'label',updated_at=clock_timestamp() where id=sub.id;
   return public.notification_control(p_owner,'get');
  end if;
  select count(*) into n from public.notification_subscriptions where owner_id=p_owner and active and id is distinct from sub.id;
  if n>=5 then raise exception 'Remove a device first' using errcode='22023';end if;
  insert into public.notification_subscriptions(owner_id,device_id,label,endpoint,endpoint_hash,p256dh,auth_key,key_version)
   values(p_owner,(p_value->>'device')::uuid,p_value->>'label',p_value->>'endpoint',md5(p_value->>'endpoint'),p_value->>'p256dh',p_value->>'auth',p_value->>'key_version')
   on conflict(owner_id,device_id) do update set label=excluded.label,endpoint=excluded.endpoint,endpoint_hash=excluded.endpoint_hash,p256dh=excluded.p256dh,auth_key=excluded.auth_key,key_version=excluded.key_version,active=true,generation=public.notification_subscriptions.generation+1,updated_at=clock_timestamp();
  if sub.id is not null and sub.active then
   update public.notification_deliveries set generation=sub.generation+1,state='queued',lease_token=null,lease_until=null,error_code='subscription_renewed'
    where owner_id=p_owner and subscription_id=sub.id and state in('queued','claimed');
  end if;
 elsif p_action='revoke' then
  update public.notification_subscriptions set active=false,endpoint=null,p256dh=null,auth_key=null,generation=generation+1,updated_at=clock_timestamp()
   where owner_id=p_owner and(id=nullif(p_value->>'id','')::uuid or device_id=nullif(p_value->>'device','')::uuid);
  update public.notification_deliveries d set state='suppressed',error_code='device_revoked',lease_token=null,updated_at=clock_timestamp()
   where d.owner_id=p_owner and d.state in('queued','claimed') and exists(select 1 from public.notification_subscriptions s where s.id=d.subscription_id and not s.active);
 elsif p_action='test' then
  if not coalesce((pref.value->>'enabled')::boolean,false) then raise exception 'Enable notifications first' using errcode='22023';end if;
  if exists(select 1 from public.notification_events where owner_id=p_owner and 'test'=any(types) and created_at>clock_timestamp()-interval '1 minute')
   or(select count(*) from public.notification_events where owner_id=p_owner and 'test'=any(types) and created_at>clock_timestamp()-interval '1 hour')>=3
   or(select count(*) from public.notification_events where owner_id=p_owner and 'test'=any(types) and created_at>clock_timestamp()-interval '24 hours')>=5 then raise exception 'Test rate limit: wait before trying again' using errcode='P0001';end if;
  insert into public.notification_events(owner_id,event_key,types,expires_at) values(p_owner,'test:'||gen_random_uuid()::text,array['test'],clock_timestamp()+interval '5 minutes');
 elsif p_action<>'get' then raise exception 'Invalid action' using errcode='22023';end if;
 select * into pref from public.notification_preferences where owner_id=p_owner;
 return jsonb_build_object('preferences',pref.value,'revision',pref.revision,'enabled_at',pref.enabled_at,
  'devices',coalesce((select jsonb_agg(jsonb_build_object('id',id,'label',label,'active',active,'current',coalesce(device_id=nullif(p_value->>'device','')::uuid,false),'updated_at',updated_at) order by created_at) from public.notification_subscriptions where owner_id=p_owner),'[]'),
  'history',coalesce((select jsonb_agg(to_jsonb(h) order by h.created_at desc) from(select id,channel,types,state,attempts,next_attempt,error_code,template_id,image_id,created_at,updated_at from public.notification_deliveries where owner_id=p_owner order by created_at desc limit 50) h),'[]'));
end$$;

create function public.notification_worker(p_owner uuid,p_action text,p_value jsonb default '{}') returns jsonb
language plpgsql security definer set search_path='' as $$
declare pref public.notification_preferences%rowtype;e public.notification_events%rowtype;d public.notification_deliveries%rowtype;s public.notification_subscriptions%rowtype;typ text[];dest text;token uuid;retry_seconds integer;tm timestamptz:=clock_timestamp();day date:=(clock_timestamp() at time zone 'Asia/Kolkata')::date;
begin
 if auth.role() is distinct from 'service_role' or p_owner is null then raise exception 'Unauthorized worker' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended('notifications:'||p_owner::text,0));
 tm:=clock_timestamp();day:=(tm at time zone 'Asia/Kolkata')::date;
 select * into pref from public.notification_preferences where owner_id=p_owner;
 if p_action='context' then
  return jsonb_build_object('today',day,'first',(select min(occurred_on) from public.phase25_history_rows where owner_id=p_owner and kind in('personal','shared') and not voided and occurred_on<=day),
   'digest',(select md5(coalesce(string_agg(h.id::text||':'||h.version::text||':'||h.personal_paise||':'||h.occurred_on::text||':'||coalesce(c.name,h.category,''),',' order by h.id),'')) from public.phase25_history_rows h left join public.expense_categories c on c.owner_id=h.owner_id and c.id=h.category_id where h.owner_id=p_owner and h.kind in('personal','shared') and not h.voided and h.occurred_on between day-90 and day),
   'days',coalesce((select jsonb_agg(to_jsonb(x) order by x.day) from(select occurred_on as day,coalesce(sum(personal_paise::numeric),0)::text as paise,count(*)::int as entries from public.phase25_history_rows where owner_id=p_owner and kind in('personal','shared') and not voided and occurred_on between day-90 and day group by occurred_on)x),'[]'),
   'categories',coalesce((select jsonb_agg(to_jsonb(x) order by x.paise::numeric desc,x.name) from(select coalesce(c.name,h.category,'Other') name,sum(h.personal_paise::numeric)::text as paise from public.phase25_history_rows h left join public.expense_categories c on c.owner_id=h.owner_id and c.id=h.category_id where h.owner_id=p_owner and h.kind in('personal','shared') and not h.voided and h.occurred_on between date_trunc('week',day)::date and day group by h.category_id,coalesce(c.name,h.category,'Other'))x),'[]'));
 elsif p_action='state' then
  return jsonb_build_object('preferences',pref.value,'revision',pref.revision,'enabled_at',pref.enabled_at,
   'devices',coalesce((select jsonb_agg(to_jsonb(device_row)) from public.notification_subscriptions device_row where owner_id=p_owner and active),'[]'),
   'tests',coalesce((select jsonb_agg(to_jsonb(event_row)) from public.notification_events event_row where owner_id=p_owner and 'test'=any(types) and expires_at>tm and not exists(select 1 from public.notification_deliveries delivery_row where delivery_row.event_id=event_row.id)),'[]'),
   'recent_templates',coalesce((select jsonb_agg(template_id) from(select template_id from public.notification_deliveries where owner_id=p_owner and state='accepted' and template_id is not null order by updated_at desc limit 12)t),'[]'));
 elsif p_action='enqueue' then
  if not coalesce((pref.value->>'enabled')::boolean,false) then return 'null';end if;
  if pref.revision is distinct from (p_value->>'revision')::bigint or (not(p_value->'types' ? 'test') and ((p_value->>'due')::timestamptz is null or (p_value->>'due')::timestamptz<pref.enabled_at)) then return 'null';end if;
  typ:=array(select jsonb_array_elements_text(p_value->'types'));
  if cardinality(typ) not between 1 and 2 or not typ<@array['daily','weekly','abnormal','test']::text[] or(p_value->>'expires')::timestamptz>tm+interval '1 hour' then raise exception 'Invalid event' using errcode='22023';end if;
  if (p_value->>'expires')::timestamptz<=tm or (p_value->>'due')::timestamptz>tm or ((p_value->>'due')::timestamptz at time zone 'Asia/Kolkata')::date is distinct from day then return 'null';end if;
  select * into e from public.notification_events where owner_id=p_owner and event_key=p_value->>'key';
  if not found then
   typ:=array(select t from unnest(typ)t where not exists(select 1 from public.notification_slots where owner_id=p_owner and slot_key=t||':'||day::text));
   if cardinality(typ)=0 then return 'null';end if;
   insert into public.notification_events(owner_id,event_key,types,expires_at,scheduled_at) values(p_owner,p_value->>'key',typ,(p_value->>'expires')::timestamptz,(p_value->>'due')::timestamptz) returning * into e;
   insert into public.notification_slots select p_owner,t||':'||day::text,e.id from unnest(typ)t;
  end if;
  for dest in select jsonb_array_elements_text(p_value->'destinations') loop
   if dest='telegram' then s:=null; else select * into s from public.notification_subscriptions where owner_id=p_owner and id=dest::uuid and active; if not found then continue;end if;end if;
   typ:=array(select jsonb_array_elements_text(p_value->'destination_types'->dest));
   typ:=array(select unnest(typ) intersect select unnest(e.types));
   if cardinality(typ)=0 then continue;end if;
   insert into public.notification_deliveries(owner_id,event_id,destination,subscription_id,generation,channel,types,expires_at)
    values(p_owner,e.id,dest,s.id,s.generation,case when dest='telegram' then 'telegram' else 'pwa' end,typ,e.expires_at) on conflict do nothing;
  end loop;return to_jsonb(e.id);
 elsif p_action='claim' then
  -- Expired attempted leases may have reached provider. Never blindly retry them.
  update public.notification_deliveries set state=case when state='attempted' then 'uncertain' else 'queued' end,lease_token=null,lease_until=null,error_code='lease_expired',updated_at=tm where owner_id=p_owner and state in('claimed','attempted') and lease_until<tm;
  update public.notification_deliveries set state='expired',updated_at=tm where owner_id=p_owner and state='queued' and expires_at<=tm;
  if not coalesce((pref.value->>'enabled')::boolean,false) then return 'null';end if;
  select * into d from public.notification_deliveries candidate where owner_id=p_owner and state='queued' and next_attempt<=tm and expires_at>tm and attempts<3
   and(channel<>'telegram' or(pref.telegram_not_before<=tm
    and not exists(select 1 from public.notification_deliveries busy where busy.owner_id=p_owner and busy.channel='telegram' and busy.state in('claimed','attempted') and busy.lease_until>tm)
    and not exists(select 1 from public.telegram_jobs where stage in('process','send') or(stage='done' and updated_at>tm-interval '2 seconds'))))
   order by created_at,id limit 1 for update skip locked;
  if not found then return 'null';end if;token:=gen_random_uuid();
  update public.notification_deliveries set state='claimed',lease_token=token,lease_until=tm+interval '20 seconds',updated_at=tm where id=d.id returning * into d;return to_jsonb(d)||(select jsonb_build_object('period_day',period_day,'scheduled_at',scheduled_at,'event_key',event_key) from public.notification_events where id=d.event_id);
 elsif p_action='begin' then
  select * into d from public.notification_deliveries where owner_id=p_owner and id=(p_value->>'id')::uuid and lease_token=(p_value->>'token')::uuid and state='claimed' and lease_until>tm and expires_at>tm;
  if not found then return 'false';end if;
  if d.channel='telegram' and(pref.telegram_not_before>tm or exists(select 1 from public.telegram_jobs where stage in('process','send') or(stage='done' and updated_at>tm-interval '2 seconds'))) then
   update public.notification_deliveries set state='queued',next_attempt=greatest(tm+interval '2 seconds',pref.telegram_not_before),lease_token=null,lease_until=null,error_code='telegram_paced',updated_at=tm where id=d.id;return 'false';end if;
  if p_value->>'digest' is distinct from (public.notification_worker(p_owner,'context')->>'digest') then
   update public.notification_deliveries set state='queued',next_attempt=tm+interval '1 minute',lease_token=null,lease_until=null,error_code='ledger_changed',updated_at=tm where id=d.id;return 'false';end if;
  if pref.revision<>(p_value->>'revision')::bigint or not coalesce((pref.value->>'enabled')::boolean,false) or(d.subscription_id is not null and not exists(select 1 from public.notification_subscriptions where id=d.subscription_id and active and generation=d.generation)) then
   update public.notification_deliveries set state='suppressed',error_code='consent_or_device_changed',lease_token=null,updated_at=tm where id=d.id;return 'false';end if;
  typ:=array(select jsonb_array_elements_text(p_value->'types'));
  if cardinality(typ)<1 or not typ<@d.types then return 'false';end if;
  update public.notification_deliveries set state='attempted',attempts=attempts+1,types=typ,template_id=left(p_value->>'template',100),image_id=left(p_value->>'image',100),updated_at=tm where id=d.id;
  if d.channel='telegram' then update public.notification_preferences set telegram_not_before=tm+interval '2 seconds' where owner_id=p_owner;end if;
  insert into public.notification_attempts(owner_id,delivery_id,attempt,state) values(p_owner,d.id,d.attempts+1,'attempted');return 'true';
 elsif p_action='finish' then
  if p_value->>'state' not in('accepted','uncertain','failed','suppressed','expired','retry') or coalesce(p_value->>'error','') !~ '^[a-z0-9_]{0,60}$' then raise exception 'Invalid outcome' using errcode='22023';end if;
  retry_seconds:=greatest(1,least(86400,coalesce((p_value->>'retrySeconds')::integer,60)));
  update public.notification_deliveries set state=case when p_value->>'state'='retry' and expires_at<=tm+make_interval(secs=>retry_seconds) then 'expired' when p_value->>'state'='retry' and attempts<3 then 'queued' when p_value->>'state'='retry' then 'failed' else p_value->>'state' end,
   error_code=p_value->>'error',next_attempt=tm+make_interval(secs=>retry_seconds),lease_token=null,lease_until=null,updated_at=tm
   where owner_id=p_owner and id=(p_value->>'id')::uuid and lease_token=(p_value->>'token')::uuid and state in('claimed','attempted') returning * into d;
  if not found then return 'false';end if;
  if d.channel='telegram' then update public.notification_preferences set telegram_not_before=greatest(telegram_not_before,tm+make_interval(secs=>case when p_value->>'state'='retry' then retry_seconds else 2 end)) where owner_id=p_owner;end if;
  update public.notification_attempts set state=d.state where delivery_id=d.id and attempt=d.attempts;
  if p_value->>'error'='subscription_gone' then update public.notification_subscriptions set active=false,endpoint=null,p256dh=null,auth_key=null,generation=generation+1,updated_at=tm where owner_id=p_owner and id=d.subscription_id and generation=d.generation;end if;
  return 'true';
 elsif p_action='cleanup' then
  delete from public.notification_events where owner_id=p_owner and expires_at<tm-interval '90 days';
  return 'true';
 else raise exception 'Invalid worker action' using errcode='22023';end if;
end$$;

create function public.notification_dirty() returns trigger language plpgsql security definer set search_path='' as $$
declare o uuid;previous_timeout text:=current_setting('lock_timeout');begin
 begin
  perform set_config('lock_timeout','5ms',true);
  if TG_TABLE_NAME='expense_revisions' then select owner_id into o from public.expenses where id=new.expense_id;else o:=new.owner_id;end if;
  insert into public.notification_signals(owner_id) values(o) on conflict(owner_id) do update set changed_at=clock_timestamp();
  perform set_config('lock_timeout',previous_timeout,true);
 exception when query_canceled or lock_not_available then perform set_config('lock_timeout',previous_timeout,true);
 when others then perform set_config('lock_timeout',previous_timeout,true);
 end;return new;
end$$;
create trigger notification_personal_dirty after insert on public.expense_revisions for each row execute function public.notification_dirty();
create trigger notification_shared_dirty after insert or update on public.phase2_events for each row execute function public.notification_dirty();
create trigger notification_void_dirty after insert on public.phase2_voids for each row execute function public.notification_dirty();
revoke all on function public.notification_control(uuid,text,jsonb),public.notification_worker(uuid,text,jsonb),public.notification_dirty() from public,anon,authenticated;
grant execute on function public.notification_control(uuid,text,jsonb) to authenticated,service_role;
grant execute on function public.notification_worker(uuid,text,jsonb) to service_role;
commit;
