import {sessionClient} from "@/lib/supabase/server";
const headers={"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"};
export async function GET(){
 try{const db=await sessionClient(),user=await db.auth.getUser();if(user.error||user.data.user?.id!==process.env.APP_OWNER_USER_ID)return new Response(null,{status:401,headers});const claims=await db.auth.getClaims();return Response.json({authenticated:true,expires_at:claims.data?.claims.exp??null},{headers});}
 catch{return new Response(null,{status:503,headers});}
}
