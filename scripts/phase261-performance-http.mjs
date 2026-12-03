// Server-only measurements against the disposable loopback fixture. No env load.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
const phase=process.argv[2]??'before';assert.match(phase,/^(?:before|after)$/u);
const app='http://127.0.0.1:3100',backend='http://127.0.0.1:3101';
const session=await fetch(backend+'/session',{redirect:'manual'}),cookie=session.headers.get('set-cookie')?.split(';')[0];assert.ok(cookie);
const label=process.argv.includes('--final')?'final':phase;
const build=JSON.parse(await readFile('private/phase25-smoke-build.json','utf8'));
const fixture=JSON.parse(await readFile('private/phase26/visual-fixture.json','utf8'));
const measurements=[];
for(const path of ['/?month='+fixture.month,'/people?tab=groups','/people?tab=contacts','/people?tab=activity','/transactions?month='+fixture.month,'/insights?month='+fixture.month,'/reports?month='+fixture.month,'/settings']){
 const runs=[];
 for(let i=0;i<3;i++){
  const before=(await(await fetch(backend+'/fixture-metrics')).json()).sequence,start=performance.now();
  const response=await fetch(app+path,{headers:{cookie},redirect:'manual'}),ttfb=performance.now()-start;assert.equal(response.status,200);
  assert.match(response.headers.get('cache-control')??'',/no-store/u);await response.arrayBuffer();
  const metrics=await(await fetch(backend+'/fixture-metrics')).json();
  const calls=metrics.requests.filter(r=>r.sequence>before),rpc=calls.filter(r=>r.route.startsWith('/rest/'));
  if(phase==='after'){
    const expected=path.startsWith('/people')?3:path.startsWith('/insights')?7:path.startsWith('/settings')?1:4;
    assert.equal(rpc.length,expected,'Unexpected redundant/missing read plan');
    assert.equal(calls.filter(r=>r.route==='/auth/v1/user').length,1,'Each request must verify owner exactly once, never reuse a cross-request user');
  }
  runs.push({ttfbMs:Math.round(ttfb),completeMs:Math.round(performance.now()-start),rpcCount:rpc.length,authCalls:calls.filter(r=>r.route.startsWith('/auth/')).length,routes:rpc.map(r=>r.route.split('/').at(-1)),rpcMs:rpc.map(r=>r.ms),injectedBackendDelayMs:metrics.serviceDelay});
 }
 const sorted=runs.map(r=>r.completeMs).sort((a,b)=>a-b);measurements.push({path,medianCompleteMs:sorted[1],runs});
 console.log(JSON.stringify({path,medianMs:sorted[1],rpcCount:runs[2].rpcCount}));
}
await mkdir('private/phase261',{recursive:true});await writeFile('private/phase261/performance-'+label+'-http.json',JSON.stringify({at:new Date().toISOString(),build,scope:'Local production build; synthetic in-memory DB; HTTP server timing, not UI/Android/hosted timing',phase,measurements},null,2));
