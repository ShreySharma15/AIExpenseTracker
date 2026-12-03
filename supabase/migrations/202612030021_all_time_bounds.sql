begin;
-- Read-only owner-scoped bounds; no financial rows or existing functions changed.
create function public.phase262_ledger_bounds(p_owner uuid,p_status text default 'active') returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare today date:=(statement_timestamp() at time zone 'Asia/Kolkata')::date;
begin
 perform public.phase25_authorize(p_owner);
 if p_status is null or p_status not in('active','all','voided') then raise exception 'Invalid status' using errcode='22023';end if;
 return jsonb_build_object('today',today,'first',(select min(occurred_on) from public.phase25_history_rows where owner_id=p_owner and occurred_on<=today and(p_status='all' or (p_status='voided')=voided)));
end$$;
revoke all on function public.phase262_ledger_bounds(uuid,text) from public,anon,authenticated;
grant execute on function public.phase262_ledger_bounds(uuid,text) to authenticated,service_role;
-- Existing bounded read already aggregates recorded days/months on the server;
-- allow the full finite date domain for true ledger bounds, preserving its
-- owner/filter/auth/paise behaviour. The app keeps custom ranges at 100 years.
-- Refuse unexpected source rather than silently modifying another signature.
do $$declare body text;begin
 body:=pg_get_functiondef('public.phase26_read(uuid,date,date,jsonb,integer,integer)'::regprocedure);
 if position('or p_end-p_start>36600' in body)=0 then raise exception 'Unexpected read version; review migration before applying';end if;
 execute replace(body,'or p_end-p_start>36600','or p_end-p_start>3652059');
end$$;
commit;
