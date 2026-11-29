import { z } from "zod";
const one = z.discriminatedUnion("method", [
  z.object({ method:z.literal("sendMessage"),chat_id:z.union([z.string(),z.number()]),text:z.string().min(1).max(16384) }).passthrough(),
  z.object({ method:z.literal("answerCallbackQuery"),callback_query_id:z.string() }).passthrough(),
]);
export const outboxSchema = z.union([one,z.object({method:z.literal("batch"),replies:z.array(one).min(1).max(8)})]);
export async function deliverOutbox(raw:unknown, config:{chat:string;token:string},request=fetch):Promise<{result:"ok"|"retry"|"failed";delay?:number}> {
  const parsed=outboxSchema.parse(raw);
  const replies=parsed.method==="batch"?parsed.replies:[parsed];
  if(replies.some(r=>r.method==="sendMessage"&&String(r.chat_id)!==config.chat))return {result:"failed"};
  for(const reply of replies){
    const {method,...payload}=reply;
    const response=await request(`https://api.telegram.org/bot${config.token}/${method}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload),redirect:"error",signal:AbortSignal.timeout(5000),cache:"no-store"});
    const body=await response.json();
    if(response.ok&&body.ok===true)continue;
    // Expired callback acknowledgments must not suppress the durable financial result.
    if(method==="answerCallbackQuery"&&response.status===400)continue;
    if(response.status===429)return {result:"retry",delay:Number(body.parameters?.retry_after)||60};
    return {result:response.status>=500?"retry":"failed"};
  }
  return {result:"ok"};
}
