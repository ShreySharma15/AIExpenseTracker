import { sessionClient } from "@/lib/supabase/server";
import { phase25Enabled } from "@/server/phase25";
import { phase2Enabled } from "@/server/phase2";
import { readApi25 } from "@/server/exports/api";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(request:Request,context:{params:Promise<{resource:string}>}){
  return readApi25(request,(await context.params).resource,{enabled:phase25Enabled(),phase2:phase2Enabled(),authenticate:async()=>{
    const db=await sessionClient();const {data,error}=await db.auth.getUser();
    if(error||!data.user||data.user.id!==process.env.APP_OWNER_USER_ID)return null;
    return {owner:data.user.id,store:{async rpc<T>(name:string,args:Record<string,unknown>){const {data,error}=await db.rpc(name,args);if(error)throw Error("Owner-scoped read failed");return data as T;}}};
  }});
}
