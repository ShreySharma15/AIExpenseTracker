import { z } from "zod";
import { isCalendarDate } from "../../domain/dates.ts";
import { canonical, csvExport, csvScopes, recoveryBundle, type CsvScope } from "../../domain/recovery.ts";
import type { Store25 } from "../telegram/phase25-engine.ts";
const date=z.string().refine(isCalendarDate);
const querySchema=z.object({start:date.optional(),end:date.optional(),q:z.string().max(200).default(""),person:z.uuid().optional(),limit:z.coerce.number().int().min(1).max(50).default(25),offset:z.coerce.number().int().min(0).max(100000).default(0),voids:z.enum(["true","false"]).default("false"),kind:z.enum(["personal","shared","lend","borrow","receive","repay","net"]).optional(),previous_start:date.optional(),previous_end:date.optional(),format:z.enum(["json","csv"]).default("json"),scope:z.enum(Object.keys(csvScopes) as [CsvScope,...CsvScope[]]).optional()}).strict();
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"};
type Auth={owner:string;store:Store25};
export async function readApi25(request:Request,resource:string,deps:{enabled:boolean;phase2:boolean;authenticate:()=>Promise<Auth|null>}){
  if(!deps.enabled)return new Response(null,{status:404,headers});
  const auth=await deps.authenticate();
  if(!auth)return new Response(null,{status:401,headers});
  const params=new URL(request.url).searchParams;
  if([...params.keys()].some(k=>params.getAll(k).length!==1))return new Response(null,{status:400,headers});
  const parsed=querySchema.safeParse(Object.fromEntries(params));
  if(!parsed.success)return new Response("Invalid bounded query.",{status:400,headers});
  const p=parsed.data;
  if((p.start&&p.end&&p.start>=p.end)||Boolean(p.previous_start)!==Boolean(p.previous_end))return new Response(null,{status:400,headers});
  const call=<T>(name:string,args:Record<string,unknown>={})=>auth.store.rpc<T>(name,{p_owner:auth.owner,...args});
  try{
    if(resource==="quota")return Response.json(await call("phase25_quota"),{headers});
    if(resource==="history")return Response.json(await call("phase25_history",{p_start:p.start??null,p_end:p.end??null,p_search:p.q,p_person:p.person??null,p_limit:p.limit,p_offset:p.offset,p_voids:p.voids==="true",p_kind:deps.phase2?p.kind??null:"personal"}),{headers});
    if(resource==="report"){
      if(!p.start||!p.end)return new Response("Provide start and exclusive end dates.",{status:400,headers});
      return Response.json(await call("phase25_report",{p_start:p.start,p_end:p.end,p_previous_start:p.previous_start??null,p_previous_end:p.previous_end??null,p_phase2:deps.phase2}),{headers});
    }
    if(resource!=="export")return new Response(null,{status:404,headers});
    if(params.has("start")||params.has("end")||params.has("q")||params.has("person")||params.has("kind")||params.has("offset")||params.has("limit")||params.has("voids")||params.has("previous_start")||params.has("previous_end"))return new Response("Exports are full logical snapshots. Use history for filtered reads.",{status:400,headers});
    if(p.format==="csv"&&!p.scope)return new Response("Choose a CSV scope.",{status:400,headers});
    const snapshot=await call("phase25_recovery_snapshot");
    const body=p.format==="csv"?csvExport(snapshot,p.scope!,auth.owner):canonical(recoveryBundle(snapshot,auth.owner));
    if(Buffer.byteLength(body)>4_000_000)return new Response("Export exceeds the HTTP size budget. Use the documented local PostgreSQL backup procedure.",{status:413,headers});
    return new Response(body,{headers:{...headers,"Content-Type":p.format==="csv"?"text/csv; charset=utf-8":"application/json; charset=utf-8","Content-Disposition":`attachment; filename="expense-tracker-${p.format==="csv"?p.scope:"recovery"}.${p.format}"`}});
  }catch{return new Response("Read unavailable. Check migrations and service status; no changes were made.",{status:503,headers});}
}
