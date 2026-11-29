import assert from 'node:assert/strict';
import {test} from 'node:test';
import {execFileSync,spawnSync} from 'node:child_process';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {resolve,join,relative,isAbsolute} from 'node:path';
test('A10 full release audit fails without successful build artifacts; explicit source-only mode never claims release success',async()=>{
  await mkdir('private',{recursive:true});const dir=await mkdtemp(resolve('private/audit-gate-'));
  const run=(...args:string[])=>spawnSync(process.execPath,[resolve('scripts/audit-release.mjs'),...args],{cwd:dir,encoding:'utf8',windowsHide:true});
  try{
    await writeFile(join(dir,'.gitignore'),'.env.local\nprivate/\nbackups/\n.vercel/\n.next/\n');
    execFileSync('git',['init','--quiet'],{cwd:dir,windowsHide:true});execFileSync('git',['add','.gitignore'],{cwd:dir,windowsHide:true});
    execFileSync('git',['-c','user.name=Synthetic','-c','user.email=192798703+ShreySharma15@users.noreply.github.com','commit','--quiet','-m','Synthetic audit fixture'],{cwd:dir,windowsHide:true});
    const absent=run();assert.equal(absent.status,1);assert.match(absent.stderr,/required|requires/u);assert.doesNotMatch(absent.stdout,/Release audit passed/u);
    const source=run('--source-only');assert.equal(source.status,0);assert.match(source.stdout,/SOURCE-ONLY.*NOT a release artifact gate/u);
    await mkdir(join(dir,'.next/static/chunks'),{recursive:true});await mkdir(join(dir,'.next/server'),{recursive:true});
    await writeFile(join(dir,'.next/BUILD_ID'),'synthetic-build');await writeFile(join(dir,'.next/build-manifest.json'),JSON.stringify({rootMainFiles:['static/chunks/client.js']}));await writeFile(join(dir,'.next/server/app-paths-manifest.json'),'{}');
    assert.equal(run().status,1,'Manifest referring to an absent bundle must fail');
    await writeFile(join(dir,'.next/static/chunks/client.js'),'console.log("synthetic fixture");');assert.equal(run().status,0);
  }finally{
    // This path is allocated by mkdtemp under ignored private/, never production.
    const inside=relative(resolve('private'),dir);assert.ok(inside&&!inside.startsWith('..')&&!isAbsolute(inside));
    await rm(dir,{recursive:true,force:true});
  }
});
