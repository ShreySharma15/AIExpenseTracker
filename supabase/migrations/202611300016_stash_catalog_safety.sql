begin;
-- Preserve the stable fallback category. No existing label, archive state,
-- historical row or financial record is rewritten by this migration.
create function public.phase26_keep_other() returns trigger language plpgsql set search_path='' as $$
begin
  if OLD.builtin_key='Other' and NEW.archived_at is not null then raise exception 'Keep the fallback category available' using errcode='23514'; end if;
  return NEW;
end $$;
create trigger phase26_other_available before update on public.expense_categories for each row execute function public.phase26_keep_other();
revoke all on function public.phase26_keep_other() from public,anon,authenticated,service_role;

create function public.phase26_catalog(p_owner uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  perform public.phase25_authorize(p_owner);
  return jsonb_build_object(
    'categories',coalesce((select jsonb_agg(to_jsonb(c)||jsonb_build_object('aliases',coalesce((select jsonb_agg(l.label order by l.label) from public.category_labels l where l.owner_id=p_owner and l.category_id=c.id),'[]'::jsonb)) order by c.builtin_key is null,c.name,c.id) from public.expense_categories c where c.owner_id=p_owner),'[]'::jsonb),
    'learning',coalesce((select jsonb_agg(to_jsonb(l)||jsonb_build_object('category_name',c.name,'archived',c.archived_at is not null) order by description_key) from public.category_learning l join public.expense_categories c on c.owner_id=l.owner_id and c.id=l.category_id where l.owner_id=p_owner),'[]'::jsonb),
    'appearance_history',coalesce((select jsonb_agg(to_jsonb(r) order by recorded_at desc,source_key) from(select source_key,payload,recorded_at from public.phase25_requests where owner_id=p_owner and action='style' and payload->>'kind'='category' order by recorded_at desc,source_key limit 100) r),'[]'::jsonb));
end $$;
revoke all on function public.phase26_catalog(uuid) from public,anon,authenticated,service_role;
grant execute on function public.phase26_catalog(uuid) to authenticated;
commit;
