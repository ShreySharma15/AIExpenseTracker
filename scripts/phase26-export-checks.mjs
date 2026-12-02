// Validate actual private browser downloads, encrypt test copies, remove only
// those exact verified new plaintext files. Never print their rows or owner ID.
import assert from 'node:assert/strict';
import {readFile,writeFile,stat,realpath,unlink} from 'node:fs/promises';
import {join,resolve,dirname} from 'node:path';
import {execFileSync} from 'node:child_process';
import {verifyBundle,csvExport,sha256,canonical} from '../src/domain/recovery.ts';
import {encryptBackup,decryptBackup} from '../src/server/exports/encryption.ts';
let stage='initialization';
async function main(){
process.loadEnvFile('.env.local');
const downloads=resolve(process.env.USERPROFILE,'Downloads'),folder='private/phase26/release';
const names=['expense-tracker-recovery.json','expense-tracker-personal.csv'];
const files=await Promise.all(names.map(async name=>{const path=await realpath(join(downloads,name));assert.equal(dirname(path).toLowerCase(),downloads.toLowerCase());const info=await stat(path);assert.ok(Date.now()-info.birthtimeMs<3600000,'Refuse touching an older existing download');return {path,bytes:await readFile(path)};}));
const bundle=verifyBundle(JSON.parse(files[0].bytes.toString('utf8')),process.env.APP_OWNER_USER_ID);
assert.equal(bundle.snapshot.schema_version,14);
// Downloads taken moments apart are compared ignoring the varying export time;
// CSV derives only rows and statuses, not exported_at.
function csvRecords(text){
 const rows=[],cells=[];let cell='',quoted=false;
 for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}else if(c===','&&!quoted){cells.push(cell);cell='';}else if((c==='\r'||c==='\n')&&!quoted){if(c==='\r'&&text[i+1]==='\n')i++;cells.push(cell);rows.push(cells.splice(0));cell='';}else if(i!==0||c!=='\ufeff')cell+=c;}
 if(cell||cells.length){cells.push(cell);rows.push(cells.splice(0));}assert.ok(!quoted,'Invalid CSV quoting');
 const header=rows.shift();return rows.map(row=>{assert.ok(row.length===header.length,'CSV row width differs');return Object.fromEntries(header.map((name,i)=>[name,row[i]]));}).map(canonical).sort();
}
stage='named CSV fields';
assert.ok(canonical(csvRecords(files[1].bytes.toString('utf8')))===canonical(csvRecords(csvExport(bundle.snapshot,'personal',bundle.snapshot.owner_id))),'CSV field values differ; private rows omitted');
stage='encryption';
const key=await readFile(join(process.env.LOCALAPPDATA,'ExpenseTrackerRecoveryKeys','20261201T175600Z','archive.key'));
const user=execFileSync('whoami',[],{encoding:'utf8',windowsHide:true}).trim();
for(let i=0;i<files.length;i++){
 const cipher=encryptBackup(files[i].bytes,key);assert.ok(decryptBackup(cipher,key).equals(files[i].bytes));
 const target=join(folder,names[i]+'.enc');await writeFile(target,cipher,{flag:'wx',mode:0o600});
 if(process.platform==='win32')execFileSync('icacls',[target,'/inheritance:r','/grant:r',user+':(F)'],{windowsHide:true,stdio:'pipe'});
}
await writeFile(join(folder,'hosted-export-evidence.json'),JSON.stringify({checkedAt:new Date().toISOString(),schema:14,manifestAndCountsValid:true,personalCSVMatchesSnapshot:true,encryptedCopiesVerified:true,originalPlaintextSHA256:files.map(f=>sha256(f.bytes)),managedExclusionsPreserved:true},null,2));
for(const file of files)await unlink(file.path);
console.log('PASS actual owner JSON checksum/table inventory and personal CSV equality; restricted encrypted test copies verified; exact fresh plaintext downloads removed.');
}
main().catch(()=>{console.error('Export verification failed safely at '+stage+'; no private rows, keys or owner identifiers logged.');process.exitCode=1;});
