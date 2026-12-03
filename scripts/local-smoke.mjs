// No .env loading: the child build/server receives explicit synthetic settings.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { generateKeyPairSync,sign,createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { readFile,writeFile,mkdir,open,readdir } from "node:fs/promises";
import { resolve } from "node:path";
import { isolatedDatabase } from "../tests/helpers/isolated-db.ts";
const owner="ad000000-0000-4000-8000-000000000001",person="ad000000-0000-4000-8000-000000000002";
const app="http://127.0.0.1:3100",backend="http://127.0.0.1:3101";
const visual=process.argv.includes("--visual-fixtures");
const phase262=process.argv.includes("--phase262-fixtures");
if(phase262&&!visual)throw Error("Phase262 fixtures require --visual-fixtures");
const db=await isolatedDatabase([owner]);
const value=async(sql,args=[]) =>(await db.query(sql,args)).rows[0]?.v;
await db.query("select set_config('request.jwt.claim.sub',$1,false)",[owner]);
const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
let visualData,custom,shared;
if(visual){const {seedVisualFixture}=await import("./stash-visual-fixture.mjs");const seedToday=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());visualData=await seedVisualFixture(db,owner,seedToday);await mkdir("private/phase26",{recursive:true});await writeFile("private/phase26/visual-fixture.json",JSON.stringify(visualData,null,2));}else{
await db.query("insert into public.people(id,owner_id,display_name) values($1,$2,'Synthetic smoke person')",[person,owner]);

await value("select public.phase25_mutate($1,'smoke-seed','personal_add',$2::jsonb) as v",[owner,JSON.stringify({items:[{occurred_on:today,paise:"5",description:"Synthetic smoke tea",category:"Food",note:"local note search marker"}]})]);
custom=await value("select public.phase25_category($1,'add',null,'Hobbies') as v",[owner]);
shared=await value("select public.phase25_mutate($1,'smoke-shared','shared',$2::jsonb) as v",[owner,JSON.stringify({date:today,amount:"100",description:"Synthetic smoke dinner",category:"Hobbies",payer:null,method:"equal",shares:[{person_id:null},{person_id:person}],note:"shared smoke note"})]);
await value("select public.phase25_category($1,'rename',$2,'Leisure') as v",[owner,custom]);
if(process.argv.includes('--phase26-fixtures')){
  const housing=await value("select id as v from public.expense_categories where owner_id=$1 and builtin_key='Rent & Housing'",[owner]);
  await value("select public.phase25_category($1,'rename',$2,'Flat') as v",[owner,housing]);
  await value("select public.phase25_mutate($1,'phase26-demo-purchases','personal_add',$2::jsonb) as v",[owner,JSON.stringify({items:[{occurred_on:today,paise:'30000',description:'Phase26Directory internet setup',category:'Flat',note:'Synthetic preview only'},{occurred_on:today,paise:'25000',description:'Phase26Directory lunch',category:'Food',note:'Synthetic preview only'}]})]);
  await db.query("insert into public.ai_requests(owner_id,source_key,quota_date,requested_at) select $1,'synthetic-preview-quota-'||n,(clock_timestamp() at time zone 'America/Los_Angeles')::date,clock_timestamp()-make_interval(secs=>n*30) from generate_series(1,4) n",[owner]);
  const contacts=[];
  for(let i=1;i<=26;i++){
    const id='ae000000-0000-4000-8000-'+i.toString(16).padStart(12,'0');contacts.push(id);
    await db.query('insert into public.people(id,owner_id,display_name,is_saved) values($1,$2,$3,true)',[id,owner,'Phase26Directory '+String(i).padStart(2,'0')]);
  }
  await value("select public.save_expense_group('ae000000-0000-4000-8000-ffffffffffff','Phase26Directory group',$1::uuid[],false) as v",[[person,contacts.at(-1)]]);
  for(let i=0;i<21;i++)await value("select public.phase25_mutate($1,$2,'lend',$3::jsonb) as v",[owner,'phase26-debt-fixture-'+i,JSON.stringify({date:today,amount:'1',description:'Phase26Directory debt '+i,person})]);
}
}
if(process.argv.includes('--phase261-categories')){
 const {seedCategoryFixture}=await import('./phase261-category-fixture.mjs');
 const evidence=await seedCategoryFixture(db,owner,today,process.argv.includes('--phase261-visibility'));await mkdir('private/phase261',{recursive:true});await writeFile('private/phase261/category-fixture.json',JSON.stringify(evidence,null,2));
}
if(phase262){const {seedPhase262Fixture}=await import("./phase262-fixture.mjs");visualData.phase262=await seedPhase262Fixture(db,owner,today);await mkdir("private/phase262",{recursive:true});await writeFile("private/phase262/visual-fixture.json",JSON.stringify(visualData,null,2));}
await db.exec("set role authenticated;select set_config('request.jwt.claim.role','authenticated',false)");
const {publicKey,privateKey}=generateKeyPairSync("rsa",{modulusLength:2048}),kid="local-smoke-key";
const jwtHead=Buffer.from(JSON.stringify({alg:"RS256",typ:"JWT",kid})).toString("base64url");
const claims={iss:backend+"/auth/v1",sub:owner,aud:"authenticated",role:"authenticated",iat:Math.floor(Date.now()/1000),exp:Math.floor(Date.now()/1000)+86400};
const jwtBody=Buffer.from(JSON.stringify(claims)).toString("base64url"),signed=jwtHead+"."+jwtBody;
const token=signed+"."+sign("RSA-SHA256",Buffer.from(signed),privateKey).toString("base64url");
const user={id:owner,aud:"authenticated",role:"authenticated",email:"synthetic@example.invalid",app_metadata:{provider:"email",providers:["email"]},user_metadata:{},created_at:new Date().toISOString()};
const cookie="sb-127-auth-token=base64-"+Buffer.from(JSON.stringify({access_token:token,refresh_token:"synthetic-refresh",token_type:"bearer",expires_in:86400,expires_at:claims.exp,user})).toString("base64url");
const tables=new Set(["active_expenses","expense_revisions","people","person_aliases","expense_groups","expense_group_members","phase2_balances","phase2_open_obligations","phase2_history","phase2_person_activity","phase2_shares","phase2_settlement_details","phase2_events","phase25_requests"]);
let fixtureReadDelay=0,fixtureFault='';
const fixtureTimings=[];
let fixtureSequence=0;
const serviceDelay=Number(process.argv.find(arg=>arg.startsWith('--service-delay='))?.split('=')[1]??0);
assert.ok(Number.isInteger(serviceDelay)&&serviceDelay>=0&&serviceDelay<=3000);
const api=createServer(async(req,res)=>{
  const url=new URL(req.url,backend);const json=(body,status=200,extra={})=>{res.writeHead(status,{"Content-Type":"application/json",...extra});res.end(JSON.stringify(body));};
  // Disposable loopback fixture instrumentation only; never record bodies,
  // auth headers/cookies/query strings or expose a Next application endpoint.
  if(url.pathname==='/fixture-metrics'){json({scope:'isolated synthetic fixture only',serviceDelay,sequence:fixtureSequence,requests:fixtureTimings});return;}
  const started=performance.now();res.once('finish',()=>{fixtureTimings.push({sequence:++fixtureSequence,route:url.pathname,method:req.method,status:res.statusCode,ms:Math.round((performance.now()-started)*100)/100});if(fixtureTimings.length>2000)fixtureTimings.shift();});
  if(serviceDelay)await new Promise(resolve=>setTimeout(resolve,serviceDelay));
  if(url.pathname==="/session"){res.writeHead(302,{"Set-Cookie":cookie+"; Path=/; HttpOnly; SameSite=Lax",Location:app+(visualData?"?month="+visualData.month:"")});res.end();return;}
  if(url.pathname==="/auth/v1/.well-known/jwks.json"){json({keys:[{...publicKey.export({format:"jwk"}),kid,alg:"RS256",use:"sig"}]});return;}
  const serviceRequest=phase262&&req.headers.authorization==="Bearer synthetic-secret"&&url.pathname.startsWith("/rest/v1/rpc/");
  if(req.headers.authorization!=="Bearer "+token&&!serviceRequest){json({message:"Synthetic authentication required"},401);return;}
  // Local fixture-only fault/latency control, never part of the Next application.
  if(url.pathname==='/fixture-read-delay'&&req.method==='POST'){const ms=Number(url.searchParams.get('ms')),fault=url.searchParams.get('fault')??'';if(!Number.isInteger(ms)||ms<0||ms>3000||!['','phase25_balances','phase26_read'].includes(fault)){json({},400);return;}fixtureReadDelay=ms;fixtureFault=fault;json({configured:true});return;}
  if(url.pathname==="/auth/v1/user"){json(user);return;}
  if(url.pathname==="/auth/v1/logout"){json({});return;}
  try{
    if(url.pathname.startsWith("/rest/v1/rpc/")){
      const name=url.pathname.split("/").pop();if(!/^[a-z0-9_]+$/u.test(name))throw Error("Invalid RPC");
      if(name===fixtureFault){json({code:'LOCAL_FIXTURE_EXPECTED',message:'Synthetic read failure'},503);return;}
      if(name==='phase26_read'&&fixtureReadDelay)await new Promise(resolve=>setTimeout(resolve,fixtureReadDelay));
      let body="";for await(const chunk of req)body+=chunk;const args=JSON.parse(body||"{}");const keys=Object.keys(args);if(keys.some(k=>!/^p_[a-z0-9_]+$/u.test(k)))throw Error("Invalid argument");
      const parameters=keys.map(k=>k==='p_members'&&Array.isArray(args[k])?'{'+args[k].join(',')+'}':["p_value"].includes(k)||typeof args[k]==="object"&&args[k]!==null?JSON.stringify(args[k]):args[k]);
      const invocation=`public.${name}(${keys.map((k,i)=>`${k}=>$${i+1}`).join(",")})`;
      const result=serviceRequest?await db.transaction(async tx=>{await tx.exec("set local role service_role;select set_config('request.jwt.claim.role','service_role',true)");return (await tx.query(`select ${invocation} as v`,parameters)).rows[0]?.v;}):["expense_summary","phase2_month"].includes(name)?(await db.query(`select * from ${invocation}`,parameters)).rows:await value(`select ${invocation} as v`,parameters);json(result);return;
    }
    const table=url.pathname.split("/").pop();if(!tables.has(table)||!['GET','POST','PATCH','DELETE'].includes(req.method)){json({message:"Unsupported local fixture route"},404);return;}
    const parameters=[],where=[];for(const [key,raw]of url.searchParams){
      if(["select","order","limit","offset"].includes(key)||req.method==='POST'&&key==='on_conflict')continue;
      if(!/^[a-z_]+$/u.test(key))throw Error("Invalid column");const dot=raw.indexOf("."),op=raw.slice(0,dot),v=raw.slice(dot+1);
      if(op==="is"&&v==="null"){where.push(`"${key}" is null`);continue;}
      if(op==="in") {const list=v.replace(/^\(|\)$/gu,"").split(",");where.push(`"${key}" in (${list.map(item=>{parameters.push(item);return "$"+parameters.length;}).join(",")})`);continue;}
      const ops={eq:"=",neq:"<>",gte:">=",lt:"<"};if(!ops[op])throw Error("Unsupported filter");parameters.push(v);where.push(`"${key}"${ops[op]}$${parameters.length}`);
    }
    const selected=url.searchParams.get("select")??"*";
    const projection=selected==="*"?"*":selected.split(",").map(c=>{if(!/^[a-z_]+(?::[a-z_]+::text)?$/u.test(c))throw Error("Unsupported select");const [alias,field]=c.split(":");return field?`"${field}"::text as "${alias}"`:`"${alias}"`;}).join(",");
    const filter=where.length?" where "+where.join(" and "):"";
    if(req.method!=='GET'){
      if(!['people','person_aliases'].includes(table))throw Error('Fixture writes only allow contact metadata');
      const allowed=table==='people'?['id','owner_id','display_name','is_saved','archived_at']:['id','owner_id','person_id','alias'];
      let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>65536)throw Error('Fixture body too large');}
      const payload=raw?JSON.parse(raw):{};
      if(req.method==='POST'){
        if(url.searchParams.has('on_conflict')&&url.searchParams.get('on_conflict')!=='id')throw Error('Unsupported conflict target');
        const rows=Array.isArray(payload)?payload:[payload];if(!rows.length||rows.length>20)throw Error('Invalid metadata batch');
        for(const row of rows){const keys=Object.keys(row);if(!keys.length||keys.some(k=>!allowed.includes(k)))throw Error('Invalid metadata columns');await db.query(`insert into public.${table}(${keys.map(k=>'"'+k+'"').join(',')}) values(${keys.map((_,i)=>'$'+(i+1)).join(',')})${url.searchParams.has('on_conflict')?' on conflict(id) do nothing':''}`,keys.map(k=>row[k]));}
        json([],201);return;
      }
      if(!filter)throw Error('Unbounded fixture mutation');
      if(req.method==='DELETE'){await db.query(`delete from public.${table}${filter}`,parameters);json([]);return;}
      const keys=Object.keys(payload);if(!keys.length||keys.some(k=>!allowed.includes(k)||['id','owner_id'].includes(k)))throw Error('Invalid metadata patch');
      const values=keys.map(k=>payload[k]);const shifted=filter.replace(/\$(\d+)/gu,(_,n)=>'$'+(Number(n)+values.length));
      await db.query(`update public.${table} set ${keys.map((k,i)=>'"'+k+'"=$'+(i+1)).join(',')}${shifted}`,[...values,...parameters]);json([]);return;
    }
    const total=(await db.query(`select count(*)::int as n from public.${table}${filter}`,parameters)).rows[0].n;
    const order=(url.searchParams.get("order")??"").split(",").filter(Boolean).map(o=>{if(!/^[a-z_]+\.(?:asc|desc)$/u.test(o))throw Error("Unsupported ordering");const [c,d]=o.split(".");return `"${c}" ${d}`;});
    const limit=Number(url.searchParams.get("limit")??100),offset=Number(url.searchParams.get("offset")??0);if(!Number.isInteger(limit)||limit<0||limit>100||!Number.isInteger(offset)||offset<0)throw Error("Invalid pagination");
    const rows=(await db.query(`select ${projection} from public.${table}${filter}${order.length?" order by "+order.join(","):""} limit ${limit} offset ${offset}`,parameters)).rows;
    for(const row of rows)if(row.occurred_on instanceof Date)row.occurred_on=row.occurred_on.toISOString().slice(0,10);
    const single=req.headers.accept?.includes("vnd.pgrst.object");json(single?rows[0]??null:rows,200,{"Content-Range":`${offset}-${offset+Math.max(0,rows.length-1)}/${total}`});
  }catch(error){const code=typeof error?.code==='string'&&/^[0-9A-Z]{5}$/u.test(error.code)?error.code:'LOCAL_FIXTURE';json({code,message:"Local fixture query failed"},400);}
});
await new Promise((resolve,reject)=>{api.once("error",reject);api.listen(3101,"127.0.0.1",resolve);});
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>["PATH","SystemRoot","WINDIR","TEMP","TMP","COMSPEC","PATHEXT","USERPROFILE","APPDATA","LOCALAPPDATA"].some(n=>n.toLowerCase()===k.toLowerCase())));
// Next reads its env files itself. Predefine every key as empty, including any
// extra private names not in the template, before setting synthetic overrides.
for(const file of [".env.example",".env",".env.local",".env.production",".env.production.local"]){
  const content=await readFile(resolve(file),"utf8").catch(()=>"");
  for(const line of content.split(/\r?\n/u)){const m=/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=/u.exec(line);if(m)env[m[1]]="";}
}
Object.assign(env,{NODE_ENV:"production",NEXT_TELEMETRY_DISABLED:"1",NEXT_PUBLIC_APP_URL:app,NEXT_PUBLIC_SUPABASE_URL:backend,NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:"synthetic-publishable",SUPABASE_SECRET_KEY:"synthetic-secret",APP_OWNER_USER_ID:owner,EXPENSE_PHASE_2_ENABLED:"true",EXPENSE_PHASE_2_5_ENABLED:"true",AI_PROVIDER:"gemini",AI_FREE_TIER_ONLY:"true",GEMINI_TEXT_MODEL:"gemini-3.5-flash-lite",GEMINI_DAILY_REQUEST_LIMIT:"0",TELEGRAM_BOT_TOKEN:"11:synthetic",TELEGRAM_ALLOWED_USER_ID:"42",TELEGRAM_ALLOWED_CHAT_ID:"42",TELEGRAM_WEBHOOK_SECRET:"synthetic-webhook",CRON_SECRET:"synthetic-cron",APP_TIMEZONE:"Asia/Kolkata",APP_CURRENCY:"INR",STASH_NOTIFICATIONS_ENABLED:phase262?"true":"false",STASH_NOTIFICATIONS_MOCK:phase262?"true":"false"});
await mkdir(resolve("private"),{recursive:true});const log=await open(resolve("private/phase25-local-smoke.log"),"w");
let child,stage="startup";
async function sourceFingerprint(){
 const hash=createHash('sha256');
 async function walk(folder){for(const item of(await readdir(folder,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name))){const file=folder+'/'+item.name;if(item.isDirectory())await walk(file);else if(item.isFile()){hash.update(file);hash.update(await readFile(file));}}}
 await walk('src');await walk('public');await walk('supabase/migrations');
 for(const file of(await readdir('.')).filter(f=>/^(?:package(?:-lock)?\.json|tsconfig\.json|(?:next|postcss)\.config\.[a-z]+)$/u.test(f)).sort()){hash.update(file);hash.update(await readFile(file));}
 return hash.digest('hex');
}
async function stop(){child?.kill();api.close();await log.close();await db.close();}
process.once("SIGINT",()=>{void stop().finally(()=>process.exit());});process.once("SIGTERM",()=>{void stop().finally(()=>process.exit());});
async function run(){
  stage="source fingerprint";
  const expectedSource=await sourceFingerprint();
  if(!process.argv.includes("--skip-build")){
    stage="isolated build";
    console.log("Building with synthetic loopback-only service configuration.");
    const build=spawn(process.execPath,["node_modules/next/dist/bin/next","build"],{env,stdio:["ignore",log.fd,log.fd],windowsHide:true});
    if(await new Promise(resolve=>build.once("exit",resolve))!==0)throw Error("Local fixture build failed.");
    if(await sourceFingerprint()!==expectedSource)throw Error("Application source changed during build; rebuild before verification.");
    await writeFile(resolve("private/phase25-smoke-build.json"),JSON.stringify({build:await readFile(resolve(".next/BUILD_ID"),"utf8"),source:expectedSource}));
  }else{
    stage="skip-build source verification";
    const marker=JSON.parse(await readFile(resolve("private/phase25-smoke-build.json"),"utf8"));
    if(marker.build!==await readFile(resolve(".next/BUILD_ID"),"utf8"))throw Error("Refusing to use a build not created with isolated settings.");
    if(marker.source!==expectedSource)throw Error("Refusing stale source with --skip-build; rebuild the isolated application.");
  }
  stage="isolated server startup";
  child=spawn(process.execPath,["node_modules/next/dist/bin/next","start","--hostname","127.0.0.1","--port","3100"],{env,stdio:["ignore",log.fd,log.fd],windowsHide:true});
  for(let i=0;i<90;i++){try{const r=await fetch(app+"/login");if(r.ok)break;}catch{}await new Promise(r=>setTimeout(r,1000));if(i===89)throw Error("Local app did not start.");}
  const anonymous=await fetch(app,{redirect:"manual"});assert.equal(anonymous.status,307);assert.ok(anonymous.headers.get("location").endsWith("/login"));
  assert.equal((await fetch(app+"/api/phase25/history")).status,401);
  const get=async(path="/")=>{const r=await fetch(app+path,{headers:{cookie}});assert.equal(r.status,200);assert.match(r.headers.get("Cache-Control"),/no-store/u);return r.text();};
  if(visual){const home=await get('/?month='+visualData.month);assert.match(home,/Monthly flat share|Coffee and breakfast/u);assert.match(await get('/people?tab=groups'),/Flatmates/u);console.log('Visual preview ready: realistic isolated data only, no technical regression records. '+app+'/?month='+visualData.month);if(!process.argv.includes('--serve'))await stop();return;}
  stage="dashboard";const home=await get();assert.match(home,process.argv.includes('--phase261-categories')?/vim\+scrubber/u:/Synthetic smoke tea/u);assert.match(home,process.argv.includes('--phase261-categories')?/Stage261 category fixture/u:/local note search marker/u);assert.match(home,/Personal spending/u);
  assert.match(await get("/transactions?q=local+note+search+marker"),/Synthetic smoke tea/u);
  const entryPage=await get('/add?kind=personal_add');assert.match(entryPage,process.argv.includes('--phase26-fixtures')?/Flat/u:/Rent &amp; Housing/u);
  stage="people";const people=await get("/people?tab=activity");assert.match(people,/People &amp; groups/u);assert.match(people,/shared smoke note/u);assert.match(people,/Shared ledger reconciled/u);
  assert.match(await get('/people?tab=contacts&q=Synthetic+smoke'),/Synthetic smoke person/u);
  stage="history";const history=await get("/api/phase25/history?q=search+marker");assert.equal(JSON.parse(history).total,1);
  stage="export";const exported=await fetch(app+"/api/phase25/export",{headers:{cookie}});assert.equal(exported.status,200);assert.match(exported.headers.get("Content-Disposition"),/attachment/u);assert.equal((await exported.json()).snapshot.tables.expenses.length,process.argv.includes('--phase26-fixtures')?3:1);
  stage="guarded personal review";
  const categoryId=(await db.query("select id from public.expense_categories where owner_id=$1 and name='Food'",[owner])).rows[0].id;
  const reviewPayload={items:[{description:"Synthetic dashboard write",paise:"7",occurred_on:today,category:"Food",category_id:categoryId,note:"dashboard note"}]};
  const before=(await db.query("select count(*)::int n from public.expenses where owner_id=$1",[owner])).rows[0].n;
  const prepared=await value("select public.phase26_web_prepare($1,'web26:http-smoke','personal_add',$2) v",[owner,JSON.stringify(reviewPayload)]);assert.equal(prepared.status,'pending');
  assert.equal((await db.query("select count(*)::int n from public.expenses where owner_id=$1",[owner])).rows[0].n,before);
  const confirmed=await value("select public.phase26_web_confirm($1,$2,false,'[]') v",[owner,prepared.token]);assert.equal(confirmed.status,'saved');
  assert.match(await get("/transactions?q=dashboard+note"),/Synthetic dashboard write/u);
  stage='A07 guarded replacement route';
  const legacy=await fetch(app+'/people?edit='+shared.id,{headers:{cookie},redirect:'manual'});
  assert.ok([200,307].includes(legacy.status));
  if(legacy.status===307)assert.match(legacy.headers.get('location'),/\/add\?kind=shared&replaces=/u);
  else assert.match(await legacy.text(),/\/add\?kind=shared(?:&amp;|&)replaces=/u);
  const replacementPage=await get('/add?kind=shared&replaces='+shared.id);assert.match(replacementPage,/Synthetic smoke dinner/u);assert.ok(replacementPage.includes(custom));
  console.log('A07 compatibility route redirects to versioned guarded replacement; actual replacement/cancel/stale writes covered in database and browser suites.');  console.log("Local HTTP smoke passed: anonymous denial, owner dashboard, note search, category controls, People/notes/reconciliation, private export and zero-write guarded review/confirmation RPC. Actual new server actions are verified by the browser workflow suite. All records are disposable synthetic fixtures.");
  console.log(`Optional browser smoke: open ${backend}/session . Local session expires 24 hours after fixture startup; production credentials are never loaded into the child environment.`);
  if(!process.argv.includes("--serve"))await stop();
}
run().catch(async()=>{console.error(`Local smoke failed at ${stage}. Inspect ignored private/phase25-local-smoke.log; no hosted environment was changed.`);await stop();process.exitCode=1;});
