import { execFileSync } from "node:child_process";
import { readFile,readdir } from "node:fs/promises";
import { join } from "node:path";
const git=(...args)=>execFileSync("git",args,{encoding:"utf8",maxBuffer:64*1024*1024,windowsHide:true});
const findings=[];
const sourceOnly=process.argv.includes('--source-only');
const staged=process.argv.includes('--staged');
if(process.argv.slice(2).some(arg=>!['--source-only','--staged'].includes(arg)))throw Error('Unknown audit option.');
const files=git("ls-files","-z").split("\0").filter(Boolean);
const privateValues=[];
try{for(const line of (await readFile(".env.local","utf8")).split(/\r?\n/u)){
  const m=/^([A-Z][A-Z0-9_]*)\s*=\s*(.*?)\s*$/u.exec(line);
  if(m&&!m[1].startsWith("NEXT_PUBLIC_")&&/KEY|TOKEN|SECRET|PASSWORD|OWNER_USER_ID|ALLOWED_.*ID/u.test(m[1])){
    const value=m[2].replace(/^(['"])([\s\S]*)\1$/u,"$2");if(value.length>=8&&!/^(?:synthetic|placeholder|replace|your[_-])/iu.test(value))privateValues.push({name:m[1],value});
  }
}}catch{/* Audit still checks credential formats and ignore rules without local secrets. */}
function inspect(text,label){
  for(const secret of privateValues)if(text.includes(secret.value))findings.push(`${label}: local sensitive value for ${secret.name}`);
  const formats=[/\bAIza[\w-]{30,}/u,/\bsb_secret_[\w-]{20,}/u,/\b(?:gh[pousr]_[A-Za-z0-9]{25,}|github_pat_[A-Za-z0-9_]{25,})/u,/\b\d{6,12}:[A-Za-z0-9_-]{25,}/u,/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/u];
  if(formats.some(pattern=>pattern.test(text)))findings.push(`${label}: credential-like format`);
  for(const token of text.match(/\beyJ[\w-]+\.eyJ[\w-]+\.[\w-]+/gu)??[]){try{if(JSON.parse(Buffer.from(token.split(".")[1],"base64url").toString()).role==="service_role")findings.push(`${label}: service-role JWT`);}catch{}}
  for(const email of text.match(/[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Z0-9.-]+\.[A-Z]{2,}/giu)??[]){if(!/@(?:users\.noreply\.github\.com|example\.(?:com|invalid|test)|invalid\.test)$/iu.test(email)&&!/^your(?:[-_.\w]*)@/iu.test(email))findings.push(`${label}: email address needs review`);}
}
for(const file of files){
  if(/^(?:private|backups|uploads|\.vercel|\.supabase|node_modules|\.next)\//u.test(file)||/^\.env(?:\.|$)/u.test(file)&&file!==".env.example"||/\.(?:dump|pem|key|enc)$/u.test(file))findings.push(`Tracked sensitive/generated path: ${file}`);
  try{inspect(staged?git('show',':'+file):await readFile(file,"utf8"),file);}catch{findings.push(`Unable to read ${staged?'index':'tracked'} file: ${file}`);}
}
let clientFiles=0;
async function inspectClient(dir){
  let entries;try{entries=await readdir(dir,{withFileTypes:true});}catch{findings.push('Required client artifact directory is missing or unreadable');return;}
  for(const entry of entries){
    const file=join(dir,entry.name);
    if(entry.isDirectory())await inspectClient(file);
    else if(entry.isFile()&&entry.name.endsWith('.js')){inspect(await readFile(file,'utf8'),`client bundle ${entry.name}`);clientFiles++;}
  }
}
if(!sourceOnly){
  try{
    if(!(await readFile('.next/BUILD_ID','utf8')).trim())throw Error('Empty build ID');
    const manifest=JSON.parse(await readFile('.next/build-manifest.json','utf8'));
    const references=JSON.stringify(manifest).match(/static\/[A-Za-z0-9_./%-]+\.js/gu)??[];
    if(!references.length)throw Error('No expected public JavaScript artifacts');
    for(const file of new Set(references))await readFile(join('.next',file));
    await readFile('.next/server/app-paths-manifest.json');
  }catch{findings.push('A successful production build and its required manifest/client artifacts are missing or unreadable');}
  await inspectClient('.next/static');
  if(clientFiles===0)findings.push('Release gate requires at least one inspected built public client bundle');
}
// Scan every reachable history object, not reflogs/unreachable amended commits.
const objects=git("rev-list","--objects","--all").trim().split("\n").filter(Boolean);
const input=objects.map(line=>line.split(" ")[0]).join("\n")+"\n";
const batch=execFileSync("git",["cat-file","--batch"],{input,maxBuffer:128*1024*1024,windowsHide:true});
let cursor=0,count=0;
while(cursor<batch.length){
  const end=batch.indexOf(10,cursor);if(end<0)break;
  const [id,type,sizeText]=batch.subarray(cursor,end).toString().split(" "),size=Number(sizeText);if(!Number.isSafeInteger(size))throw Error("Invalid Git object stream.");
  cursor=end+1;const body=batch.subarray(cursor,cursor+size);cursor+=size+1;
  if(type==="blob"||type==="commit"){inspect(body.toString("utf8"),`history ${id.slice(0,12)} (${type})`);count++;}
}
for(const path of [".env.local","private/audit-fixture.json","backups/audit-fixture.enc",".vercel/project.json",".next/server/fixture"]){try{git("check-ignore","--quiet",path);}catch{findings.push(`Ignore protection missing: ${path}`);}}
if(findings.length){console.error([...new Set(findings)].join("\n"));process.exitCode=1;}
else console.log(`${sourceOnly?'SOURCE-ONLY audit passed — NOT a release artifact gate':'Release audit passed'}: ${files.length} tracked files, ${count} reachable history blobs/commits and ${clientFiles} client bundles; no configured sensitive values, credential formats or personal emails found; ignored secret/export/build paths verified. Heuristics do not replace review.`);
