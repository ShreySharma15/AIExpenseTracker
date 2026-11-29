import { randomBytes } from "node:crypto";
import { readFile,writeFile,mkdir,stat,unlink } from "node:fs/promises";
import { resolve,dirname,relative,isAbsolute } from "node:path";
import { execFileSync } from "node:child_process";
import { encryptBackup,decryptBackup } from "../src/server/exports/encryption.ts";
import { canonical,verifyBundle,sha256 } from "../src/domain/recovery.ts";
import { restoreLogical } from "../src/server/exports/restore.ts";
import { isolatedDatabase } from "../tests/helpers/isolated-db.ts";

const [command,...tokens]=process.argv.slice(2),args={};
for(let i=0;i<tokens.length;i+=2){if(!/^--(?:keyfile|input|output)$/u.test(tokens[i])||!tokens[i+1]||args[tokens[i]])throw Error("Invalid arguments.");args[tokens[i]]=tokens[i+1];}
function path(name){if(!args[name])throw Error("Missing path argument.");return resolve(args[name]);}
function privateOutput(name){const p=path(name);if(!["private","backups"].some(root=>{const rel=relative(resolve(root),p);return rel&&!rel.startsWith("..")&&!isAbsolute(rel);}))throw Error("Write outputs under ignored private/ or backups/.");return p;}
async function restrictedWrite(file,body){
  await mkdir(dirname(file),{recursive:true});await writeFile(file,body,{flag:"wx",mode:0o600});
  if(process.platform==="win32"){
    try{const user=execFileSync("whoami",[],{encoding:"utf8",windowsHide:true}).trim();execFileSync("icacls",[file,"/inheritance:r","/grant:r",`${user}:(F)`],{stdio:"pipe",windowsHide:true});}
    catch{await unlink(file);throw Error("Cannot restrict backup file permissions.");}
  }
}
async function limitedRead(file){if((await stat(file)).size>256*1024*1024)throw Error("File exceeds the bounded local backup tool limit.");return readFile(file);}
async function main(){
  if(command==="keygen"){await restrictedWrite(privateOutput("--keyfile"),randomBytes(32));console.log("Backup key created with restricted access. Store a separate secure copy; it is never printed.");return;}
  const key=await limitedRead(path("--keyfile"));if(key.length!==32)throw Error("Invalid key file.");
  if(command==="encrypt"){
    const input=await limitedRead(path("--input")),encrypted=encryptBackup(input,key);
    if(!decryptBackup(encrypted,key).equals(input))throw Error("Encryption verification failed.");
    await restrictedWrite(privateOutput("--output"),encrypted);console.log(`Encrypted backup verified. Ciphertext SHA-256: ${sha256(encrypted)}`);return;
  }
  const plaintext=decryptBackup(await limitedRead(path("--input")),key);
  if(command==="decrypt"){await restrictedWrite(privateOutput("--output"),plaintext);console.log("Decrypted into a new restricted local file. Remove plaintext after use.");return;}
  if(command!=="drill")throw Error("Use keygen, encrypt, decrypt or drill.");
  const bundle=verifyBundle(JSON.parse(plaintext.toString("utf8")));
  const db=await isolatedDatabase();
  try{
    await restoreLogical(db,bundle);
    await db.query("select set_config('request.jwt.claim.sub',$1,false)",[bundle.snapshot.owner_id]);
    const restored=(await db.query("select public.phase25_recovery_snapshot($1) as v",[bundle.snapshot.owner_id])).rows[0].v;
    for(const table of Object.keys(bundle.snapshot.tables))if(canonical(restored.tables[table].map(canonical).sort())!==canonical(bundle.snapshot.tables[table].map(canonical).sort()))throw Error("Restored snapshot mismatch.");
    await db.exec("set role authenticated");
    if(!(await db.query("select public.phase2_reconcile() as ok")).rows[0].ok)throw Error("Financial reconciliation failed.");
    await db.query("select public.phase25_history($1,null,null,'',null,5) as v",[bundle.snapshot.owner_id]);
    console.log("Isolated restore passed: schema, exact table contents, FK/CHECK constraints, audit history and ledger reconciliation. Hosted Auth/Vault/platform recovery is excluded.");
  }finally{await db.close();}
}
main().catch(()=>{console.error("Backup action failed safely. Check arguments, key, file integrity and the backup runbook. No credentials or financial contents were logged.");process.exitCode=1;});
