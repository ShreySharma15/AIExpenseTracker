import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";

export const recoveryTables=["expense_categories","category_labels","category_learning","expenses","expense_revisions","telegram_corrections","people","person_aliases","expense_groups","expense_group_members","phase2_events","phase2_shares","phase2_obligations","phase2_settlements","phase2_voids","phase2_note_revisions","phase25_requests","ai_requests","phase25_updates"] as const;
export type RecoveryTable=typeof recoveryTables[number];
const schemaVersion=z.union([z.literal(13),z.literal(14),z.literal(15)]);
const snapshotSchema=z.object({schema_version:schemaVersion,currency:z.literal("INR"),timezone:z.literal("Asia/Kolkata"),owner_id:z.uuid(),exported_at:z.iso.datetime({offset:true}),tables:z.record(z.string(),z.array(z.record(z.string(),z.unknown()))),exclusions:z.array(z.string())}).strict();
export type Snapshot25=z.infer<typeof snapshotSchema>;
export type Bundle25={format:"expense-tracker-logical";version:1;manifest:{schema_version:13|14|15;counts:Record<string,number>;sha256:string};snapshot:Snapshot25};
export function canonical(value:unknown):string {
  if(value===null||typeof value!=="object")return JSON.stringify(value);
  if(Array.isArray(value))return "["+value.map(canonical).join(",")+"]";
  return "{"+Object.keys(value).sort().map(k=>JSON.stringify(k)+":"+canonical((value as Record<string,unknown>)[k])).join(",")+"}";
}
export const sha256=(value:string|Uint8Array)=>createHash("sha256").update(value).digest("hex");
/** v13 archives predate nullable presentation columns. Only those absent,
 * default-null additions may differ after an upgrade restore. */
export function verifyRecoveredTables(snapshot:Snapshot25,actual:Record<string,Record<string,unknown>[]>){
  for(const table of recoveryTables){
    const expected=snapshot.tables[table],rows=actual[table];
    if(!rows||rows.length!==expected.length)throw Error("Restored row count mismatch.");
    const compatible=rows.map(row=>{
      const copy={...row};
      if(snapshot.schema_version===13&&["expense_categories","expense_groups"].includes(table))for(const key of ["style_icon","style_color"]){
        if(!expected.some(item=>Object.hasOwn(item,key))){if(copy[key]!=null)throw Error("Unexpected recovered metadata.");delete copy[key];}
      }
      if(snapshot.schema_version<15){
        const added=table==='phase2_events'?['coverage']:table==='phase2_note_revisions'?['description','category','category_id','occurred_on','coverage']:[];
        for(const key of added)if(!expected.some(item=>Object.hasOwn(item,key))){if(copy[key]!=null)throw Error('Unexpected recovered metadata.');delete copy[key];}
      }
      return copy;
    });
    if(canonical(compatible.map(canonical).sort())!==canonical(expected.map(canonical).sort()))throw Error("Restored snapshot mismatch.");
  }
}
export function validateSnapshot(input:unknown,owner?:string):Snapshot25 {
  const s=snapshotSchema.parse(input);
  if(owner&&s.owner_id!==owner)throw Error("Snapshot owner mismatch.");
  if(Object.keys(s.tables).sort().join()!==[...recoveryTables].sort().join())throw Error("Incomplete or unsupported recovery table inventory.");
  for(const [table,rows]of Object.entries(s.tables))for(const row of rows){
    if(table!=="expense_revisions"&&row.owner_id!==s.owner_id)throw Error("Cross-owner row in recovery snapshot.");
    if(table==="phase25_updates"&&row.response!==null)throw Error("Cached callback responses cannot be exported.");
    for(const [key,value]of Object.entries(row))if((key==="paise"||key.endsWith("_paise"))&&(typeof value!=="string"||!/^[-]?\d+$/u.test(value)))throw Error("Recovery amounts must be integer strings.");
  }
  const expenses=new Set(s.tables.expenses.map(r=>r.id));
  if(s.tables.expense_revisions.some(r=>!expenses.has(r.expense_id)))throw Error("Foreign revision in recovery snapshot.");
  return s;
}
export function recoveryBundle(input:unknown,owner?:string):Bundle25 {
  const snapshot=validateSnapshot(input,owner);
  return {format:"expense-tracker-logical",version:1,manifest:{schema_version:snapshot.schema_version,counts:Object.fromEntries(recoveryTables.map(t=>[t,snapshot.tables[t].length])),sha256:sha256(canonical(snapshot))},snapshot};
}
export function verifyBundle(input:unknown,owner?:string):Bundle25 {
  const envelope=z.object({format:z.literal("expense-tracker-logical"),version:z.literal(1),manifest:z.object({schema_version:schemaVersion,counts:z.record(z.string(),z.number().int().nonnegative()),sha256:z.string().regex(/^[a-f0-9]{64}$/u)}).strict(),snapshot:z.unknown()}).strict().parse(input);
  const expected=recoveryBundle(envelope.snapshot,owner);
  if(envelope.manifest.schema_version!==expected.manifest.schema_version||!timingSafeEqual(Buffer.from(envelope.manifest.sha256,"hex"),Buffer.from(expected.manifest.sha256,"hex"))||canonical(envelope.manifest.counts)!==canonical(expected.manifest.counts))throw Error("Recovery checksum or row counts do not match.");
  return expected;
}
export const csvScopes={personal:"expense_revisions",shared:"phase2_events",allocations:"phase2_shares",loans:"phase2_events",repayments:"phase2_events",settlements:"phase2_settlements",contacts:"people",aliases:"person_aliases",groups:"expense_groups",members:"expense_group_members",obligations:"phase2_obligations",notes:"phase2_note_revisions",categories:"expense_categories"} as const;
export type CsvScope=keyof typeof csvScopes;
export function csvCell(value:unknown,numeric=false){
  let text=value==null?"":typeof value==="object"?canonical(value):String(value);
  if(!numeric&&(/^[\s\u0000-\u001f]*[=+@-]/u.test(text)||/^[\t\r\n]/u.test(text)))text="'"+text;
  return '"'+text.replaceAll('"','""')+'"';
}
export function csvExport(input:unknown,scope:CsvScope,owner?:string){
  const s=validateSnapshot(input,owner);
  const source=s.tables[csvScopes[scope]];
  const phase2=new Map(s.tables.phase2_events.map(r=>[r.id,r]));
  const revisions=new Map(s.tables.expenses.map(r=>[r.id,r.current_version]));
  const voids=new Set(s.tables.phase2_voids.map(r=>r.event_id));
  const rows=source.filter(r=>scope==="shared"?r.kind==="shared":scope==="loans"?["lend","borrow"].includes(String(r.kind)):scope==="repayments"?["receive","repay","net"].includes(String(r.kind)):true).map(r=>{
    const event=phase2.get(r.event_id??r.id);
    const result:Record<string,unknown>={...r,currency:"INR",...(event?{...(scope==='notes'?{current_note:event.note,current_occurred_on:event.occurred_on}:{occurred_on:event.occurred_on,note:event.note}),event_kind:event.kind}:{}),
      status:scope==='notes'?(r.version!==event?.metadata_version?'historical':voids.has(event?.id)?'voided':'current'):scope==="personal"?(revisions.get(r.expense_id)!==r.version?"historical":r.action==="void"?"voided":"active"):event?(voids.has(event.id)?"voided":"active"):r.archived_at?"archived":"active"};
    for(const [key,value]of Object.entries(r))if((key==="paise"||key.endsWith("_paise"))&&typeof value==="string"){
      const n=BigInt(value),abs=n<0n?-n:n;
      result[key.replace(/paise$/u,"rupees")]=(n<0n?"-":"")+(abs/100n)+"."+(abs%100n).toString().padStart(2,"0");
    }
    return result;
  });
  const columns=[...new Set(["currency","status",...rows.flatMap(r=>Object.keys(r))])];
  return "\ufeff"+columns.map(c=>csvCell(c)).join(",")+"\r\n"+rows.map(r=>columns.map(c=>csvCell(r[c],/^(?:paise|.*_paise|rupees|.*_rupees)$/u.test(c)&&typeof r[c]==="string"&&/^-?\d+(?:\.\d{2})?$/u.test(r[c] as string))).join(",")).join("\r\n")+"\r\n";
}
