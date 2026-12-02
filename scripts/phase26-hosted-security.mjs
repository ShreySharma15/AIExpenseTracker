// Bounded negative requests and public assets only. No valid update is enqueued.
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import sharp from 'sharp';
const origin='https://expensetracker-psi-bay.vercel.app';
let stage='anonymous access';
try{
 const results=[];
 for(const path of ['/','/transactions','/people','/insights','/settings','/export']){
  const response=await fetch(origin+path,{redirect:'manual',signal:AbortSignal.timeout(20000)});
  const location=new URL(response.headers.get('location')??'/',origin);
  assert.ok([303,307,308].includes(response.status)&&location.origin===origin&&location.pathname==='/login');
  results.push({path,status:response.status,loginRedirect:true});await response.body?.cancel();
 }
 for(const path of ['/api/stash/session','/api/stash/directory','/api/stash/report?start=2026-12-01&end=2027-01-01']){
  const response=await fetch(origin+path,{signal:AbortSignal.timeout(20000)});assert.equal(response.status,401);
  results.push({path,status:response.status});await response.body?.cancel();
 }
 stage='recovery and webhook rejection';
 for(const path of ['/api/internal/recovery','/api/telegram/webhook']){
  const response=await fetch(origin+path,{method:'POST',body:'{}',signal:AbortSignal.timeout(20000)});assert.equal(response.status,401);
  results.push({path,status:response.status});await response.body?.cancel();
 }
 // Explicit malformed-body monitoring test: valid secret, invalid JSON, no update ID.
 process.loadEnvFile('.env.local');assert.ok(process.env.TELEGRAM_WEBHOOK_SECRET);
 const malformed=await fetch(origin+'/api/telegram/webhook',{method:'POST',headers:{'x-telegram-bot-api-secret-token':process.env.TELEGRAM_WEBHOOK_SECRET,'content-type':'application/json'},body:'{',signal:AbortSignal.timeout(20000)});
 assert.equal(malformed.status,400);results.push({path:'/api/telegram/webhook',case:'signed malformed JSON; no financial update',status:malformed.status});await malformed.body?.cancel();
 stage='public manifest and icons';
 const manifestResponse=await fetch(origin+'/manifest.webmanifest',{signal:AbortSignal.timeout(20000)});assert.equal(manifestResponse.status,200);
 const manifest=await manifestResponse.json();assert.equal(manifest.name,'Stash');assert.equal(manifest.display,'standalone');
 for(const icon of manifest.icons.filter(i=>i.type==='image/png')){
  const response=await fetch(origin+icon.src,{signal:AbortSignal.timeout(20000)});assert.equal(response.status,200);
  const metadata=await sharp(Buffer.from(await response.arrayBuffer())).metadata(),expected=Number(icon.sizes.split('x')[0]);
  assert.equal(metadata.width,expected);assert.equal(metadata.height,expected);results.push({asset:icon.src,width:metadata.width,height:metadata.height});
 }
 const swResponse=await fetch(origin+'/sw.js',{signal:AbortSignal.timeout(20000)});assert.equal(swResponse.status,200);
 const sw=await swResponse.text();assert.equal(sw.replaceAll('\r\n','\n'),(await readFile('public/sw.js','utf8')).replaceAll('\r\n','\n'));
 await writeFile('private/phase26/release/hosted-security.json',JSON.stringify({checkedAt:new Date().toISOString(),results,serviceWorkerSHA256:createHash('sha256').update(sw).digest('hex'),scope:'Anonymous/API/public-asset checks; not owner logout, natural expiry or installed-device evidence'},null,2));
 console.log('PASS anonymous private-route/API denial, recovery/webhook authentication, signed malformed-body rejection, Stash manifest/icon sizes and exact public-only service-worker source.');
}catch{console.error('Hosted security check failed safely at '+stage+'. No credentials, payloads or financial rows logged.');process.exitCode=1;}
