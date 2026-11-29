import { PGlite } from "@electric-sql/pglite";
import { verifyBundle, type RecoveryTable } from "../../domain/recovery.ts";
// Foreign-key order, with the personal current-version cycle deferred until commit.
const order:RecoveryTable[]=["expense_categories","category_labels","category_learning","people","person_aliases","expense_groups","expense_group_members","expenses","expense_revisions","telegram_corrections","phase2_events","phase2_shares","phase2_obligations","phase2_settlements","phase2_voids","phase2_note_revisions","phase25_requests","ai_requests","phase25_updates"];
/** Accepts only an already isolated PGlite instance, never a URL or production client. */
export async function restoreLogical(db:PGlite,input:unknown){
  const bundle=verifyBundle(input),s=bundle.snapshot;
  if(!(db instanceof PGlite))throw Error("Restore requires a disposable local PGlite database.");
  await db.transaction(async tx=>{
    for(const table of order){const n=await tx.query<{count:number}>(`select count(*)::int as count from public.${table}`);if(n.rows[0].count!==0)throw Error("Restore target must be empty; nothing was overwritten.");}
    if((await tx.query<{count:number}>("select count(*)::int as count from auth.users")).rows[0].count!==0)throw Error("Restore target auth fixture must be empty.");
    await tx.query("insert into auth.users(id) values($1)",[s.owner_id]);
    await tx.exec("set constraints all deferred");
    // Historical labels/archived categories must remain byte-for-byte snapshots.
    // Disable only category rewrite triggers in this disposable transaction; FKs,
    // CHECK constraints, RLS and financial reconciliation remain verified.
    await tx.exec("alter table public.expense_revisions disable trigger expense_revision_category; alter table public.phase2_events disable trigger shared_event_category");
    for(const table of order){
      const columns=(await tx.query<{column_name:string;is_generated:string}>("select column_name,is_generated from information_schema.columns where table_schema='public' and table_name=$1",[table])).rows.filter(c=>c.is_generated==="NEVER").map(c=>c.column_name);
      let rows=s.tables[table];
      if(table==="phase2_events"){
        const pending=[...rows],sorted:typeof rows=[],done=new Set<unknown>();
        while(pending.length){const index=pending.findIndex(r=>r.replaces_id==null||done.has(r.replaces_id));if(index<0)throw Error("Invalid replacement dependency graph.");const [r]=pending.splice(index,1);sorted.push(r);done.add(r.id);}
        rows=sorted;
      }
      for(const row of rows){
        if(Object.keys(row).some(k=>!columns.includes(k)))throw Error("Recovery row contains unsupported columns.");
        const keys=Object.keys(row);
        await tx.query(`insert into public.${table}(${keys.map(k=>'"'+k+'"').join(",")}) values(${keys.map((_,i)=>"$"+(i+1)).join(",")})`,keys.map(k=>typeof row[k]==="object"&&row[k]!==null?JSON.stringify(row[k]):row[k]));
      }
    }
    await tx.exec("alter table public.expense_revisions enable trigger expense_revision_category; alter table public.phase2_events enable trigger shared_event_category");
    await tx.exec("set constraints all immediate");
    await tx.query("select set_config('request.jwt.claim.sub',$1,true)",[s.owner_id]);
    const reconcile=await tx.query<{ok:boolean}>("select public.phase2_reconcile() as ok");
    if(!reconcile.rows[0].ok)throw Error("Restored financial postings do not reconcile.");
  });
  return bundle.manifest;
}
