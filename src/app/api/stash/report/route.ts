import {z} from "zod";
import {sessionClient} from "@/lib/supabase/server";
import {phase2Enabled} from "@/server/phase2";
import {isCalendarDate} from "@/domain/dates";
import {readSchema,stashFilters} from "@/domain/stash";
import {decimalPaise} from "@/domain/money";
import {csvCell} from "@/domain/recovery";
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"};
export async function GET(request:Request){
 const db=await sessionClient(),auth=await db.auth.getUser();
 if(auth.error||auth.data.user?.id!==process.env.APP_OWNER_USER_ID)return new Response(null,{status:401,headers});
 const params=new URL(request.url).searchParams;if([...params.keys()].some(k=>params.getAll(k).length!==1))return new Response(null,{status:400,headers});
 const parsed=z.object({start:z.string().refine(isCalendarDate),end:z.string().refine(isCalendarDate),q:z.string().max(200).optional(),category:z.uuid().optional(),person:z.uuid().optional(),group:z.uuid().optional(),status:z.enum(["active","all","voided"]).optional(),type:z.enum(["all","expenses","splits","loans","settlements","personal","shared","lend","borrow","receive","repay","net"]).optional(),unassigned:z.literal("true").optional()}).strict().safeParse(Object.fromEntries(params));
 if(!parsed.success)return new Response("Invalid bounded report query.",{status:400,headers});
 try{
  const {start,end,...query}=parsed.data,filter=stashFilters(query);if(!phase2Enabled())filter.type="personal";
  const result=await db.rpc("phase26_read",{p_owner:auth.data.user!.id,p_start:start,p_end:end,p_filter:filter,p_limit:1});
  if(result.error)return new Response("Report unavailable. Check the date range and retry.",{status:503,headers});
  const data=readSchema.parse(result.data),rows=[['INR','total',start+' through '+end+' (exclusive)',data.personal_paise,data.paid_paise,data.received_paise],...data.daily.map(d=>['INR','day',d.day,d.personal_paise,d.paid_paise,d.received_paise]),...data.categories.map(c=>['INR','category',c.name,c.personal_paise,'0','0'])];
  const body='\ufeff'+['currency','record_type','date_or_category','personal_paise','paid_paise','received_paise','personal_rupees','paid_rupees','received_rupees'].map(c=>csvCell(c)).join(',')+'\r\n'+rows.map(r=>[...r,...r.slice(3).map(decimalPaise)].map((v,i)=>csvCell(v,i>=3)).join(',')).join('\r\n')+'\r\n';
  if(Buffer.byteLength(body)>4_000_000)return new Response("Narrow the report range before downloading.",{status:413,headers});
  return new Response(body,{headers:{...headers,"Content-Type":"text/csv; charset=utf-8","Content-Disposition":"attachment; filename=stash-filtered-report.csv"}});
 }catch{return new Response("Report unavailable. No changes were made.",{status:503,headers});}
}
