-- Read-only markers; no financial rows, secrets or Vault values are displayed.
select
  to_regprocedure('public.phase25_context(uuid)') is not null as migration_010,
  to_regprocedure('public.phase25_stage(uuid,text,text,jsonb,text,jsonb)') is not null as migration_011,
  to_regprocedure('public.phase25_report(uuid,date,date,date,date,boolean)') is not null as migration_012,
  to_regprocedure('public.phase25_cleanup(uuid)') is not null as migration_013;

select c.relname as table_name,c.relrowsecurity as rls_enabled
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relkind='r' and c.relname in
  ('expense_categories','category_labels','category_learning','phase25_requests','phase2_note_revisions',
   'phase25_actions','phase25_input','phase25_input_receipts','phase25_updates')
order by c.relname;

select not has_function_privilege('anon',to_regprocedure('public.phase25_recovery_snapshot(uuid)'),'execute') as anonymous_export_denied,
  not has_function_privilege('authenticated',to_regprocedure('public.phase25_finish(uuid,uuid,boolean)'),'execute') as browser_confirmation_rpc_denied,
  not has_table_privilege('service_role',to_regclass('public.phase25_actions'),'select') as raw_callback_read_denied;
-- Function privilege results are null while their migration is absent.
