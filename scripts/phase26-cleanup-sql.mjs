// One-time, owner-scoped reversal SQL; no connection or automatic execution.
export function cleanupSQL(owner,journal,ordered,reviews=[]){
 const uuid=value=>{if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/u.test(value))throw Error('Invalid cleanup identity');return "'"+value+"'::uuid";};
 const text=value=>"'"+value.replaceAll("'","''")+"'";
 const people=journal.contacts.map(p=>uuid(p.id)).join(','),actor=uuid(owner);
 return [
  ...reviews.map(r=>`select public.phase26_web_finish(${actor},${uuid(r.id)},true);`),
  ...ordered.map(id=>`select public.phase25_mutate(${actor},${text('phase26-cleanup:'+id)},'void',jsonb_build_object('id',${uuid(id)}));`),
  `do $$begin if exists(select 1 from public.phase2_open_obligations where owner_id=${actor} and person_id in(${people}) and remaining_paise::bigint<>0) then raise exception 'Cleanup balance guard';end if;end$$;`,
  `select public.save_expense_group(${uuid(journal.group.id)},null,array[]::uuid[],true);`,
  ...journal.contacts.map(p=>`do $$begin update public.people set archived_at=coalesce(archived_at,now()) where owner_id=${actor} and id=${uuid(p.id)} and display_name=${text(p.name)};if not found then raise exception 'Cleanup contact guard';end if;end$$;`),
  `do $$begin if not public.phase2_reconcile() then raise exception 'Cleanup reconciliation guard';end if;end$$;`,
 ].join('\n');
}
