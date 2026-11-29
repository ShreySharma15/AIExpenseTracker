import assert from 'node:assert/strict';
import { Telegram25,type Store25,type Response25,type Message25,type Options25 } from '../../src/server/telegram/phase25-engine.ts';
import { isolatedDatabase } from './isolated-db.ts';
export async function telegramFixture(){
  const owner='ae000000-0000-4000-8000-000000000001',db=await isolatedDatabase([owner]);let sequence=0,aiCalls=0;
  const service=()=>db.exec("reset role;set role service_role;select set_config('request.jwt.claim.role','service_role',false)");await service();
  const store:Store25={async rpc<T>(name:string,args:Record<string,unknown>){
    assert.match(name,/^[a-z0-9_]+$/u);const keys=Object.keys(args);assert.ok(keys.every(k=>/^p_[a-z0-9_]+$/u.test(k)));
    return (await db.query<{v:T}>(`select public.${name}(${keys.map((k,i)=>`${k}=>$${i+1}`).join(',')}) as v`,keys.map(k=>k==='p_value'||typeof args[k]==='object'&&args[k]!==null?JSON.stringify(args[k]):args[k]))).rows[0].v;
  }};
  const config:Options25={owner,user:'42',chat:'42',bot:'11',phase2:true,enabled:true,aiLimit:10,now:()=>new Date('2026-11-29T06:00:00Z'),ai:async()=>{aiCalls++;throw Error('No provider request expected');}};
  const engine=new Telegram25(store,config);
  const messages=(response:Response25|null)=>response?.method==='batch'?response.replies.filter((p):p is Message25=>p.method==='sendMessage'):response?[response]:[];
  const text=(response:Response25|null)=>messages(response).map(m=>m.text).join('\n');
  const send=(value:string)=>engine.handle({update_id:++sequence,message:{message_id:sequence,date:1795932000,from:{id:42},chat:{id:42,type:'private'},text:value}});
  const click=(response:Response25|null,label:string)=>{
    const b=messages(response).flatMap(m=>m.reply_markup?.inline_keyboard.flat()??[]).find(b=>b.text===label);assert.ok(b,'Expected button '+label);
    return engine.handle({update_id:++sequence,callback_query:{id:'cb'+sequence,from:{id:42},data:b.callback_data,message:{chat:{id:42,type:'private'}}}});
  };
  const admin=async<T>(sql:string,args:unknown[]=[])=>{await db.exec('reset role');try{return await db.query<T>(sql,args);}finally{await service();}};
  const rpc=<T>(name:string,args:Record<string,unknown>={})=>store.rpc<T>(name,{p_owner:owner,...args});
  return {owner,db,engine,config,store,send,click,text,messages,admin,rpc,aiCalls:()=>aiCalls,close:()=>db.close()};
}
