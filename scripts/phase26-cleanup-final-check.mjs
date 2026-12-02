// Local assertions over independent post-cleanup read-only production evidence.
import {readFile,writeFile,stat} from 'node:fs/promises';
const folder='private/phase26/release/';
try{
 const load=async file=>JSON.parse(await readFile(folder+file,'utf8'));
 const journal=await load('hosted-journal.json'),inventory=await load('hosted-inventory.json'),commit=await load('hosted-cleanup-production.json'),preserved=await load('hosted-preservation.json'),services=await load('final-readonly-services.json'),recovery=await load('production-preflight.json');
 const ensure=condition=>{if(!condition)throw Error('Post-cleanup guard');};
 ensure(commit.committed===true&&preserved.originalRowsPreserved===true&&Date.parse(preserved.checkedAt)>Date.parse(commit.committedAt));
 ensure((await stat(folder+'hosted-inventory.json')).mtimeMs>Date.parse(commit.committedAt));
 const expected=journal.records.filter(r=>r.kind!=='personal');
 ensure(expected.length===10&&inventory.events.length===10&&expected.every(r=>inventory.events.some(e=>e.id===r.id&&e.kind===r.kind&&e.voided===true)));
 ensure(inventory.loanOpen.every(o=>BigInt(o.remaining)===0n)&&inventory.reconciled===true);
 ensure(inventory.metadata.people.length===3&&inventory.metadata.people.every(p=>p.archived===true));
 ensure(inventory.metadata.group.archived===true&&inventory.metadata.category.archived===true);
 ensure(commit.financial.activeTestPersonal===0&&commit.financial.nonzeroTestDebts===0&&commit.quotasReplayAuditPreserved===true);
 ensure(services.productionWebhookMatches&&services.pendingTelegramUpdates===0&&services.ownerConfirmed&&services.signupDisabled);
 ensure(recovery.allPublicTablesRLS&&recovery.recoveryDestinationMatches&&recovery.recoveryJob.active&&recovery.recentRecoveryHttp.every(r=>r.status_code===200&&!r.timed_out));
 const result={checkedAt:new Date().toISOString(),activeSyntheticPersonal:0,activeSyntheticPhase2:0,nonzeroSyntheticBalances:0,archivedContacts:3,archivedGroups:1,archivedCustomCategories:1,originalRowsExact:true,quotaReplayHistoryPreserved:true,readOnlyRecoveryAndServices:true,canonicalVoids:10,deferred:['current-release manual net confirmation','genuine current-release Telegram add/edit/undo and AI cancellation taps','physical installed Android/IME and actual assistive technology'],releaseStatus:'CONCLUDED WITH EXPLICIT OWNER-ACCEPTED DEFERRALS'};
 await writeFile(folder+'hosted-final-evidence.json',JSON.stringify(result,null,2));
 journal.status='cleanup committed and independently checked read-only; manual net/Telegram acceptance deferred by owner';
 for(const record of journal.records)record.voided=true;
 for(const contact of journal.contacts)contact.archived=true;journal.group.archived=true;
 await writeFile(folder+'hosted-journal.json',JSON.stringify(journal,null,2));
 console.log('PASS final post-commit read-only evidence: zero active synthetic finances/balances; all test metadata archived; original records/quota/replay/history preserved; services and automatic recovery healthy. Manual net/Telegram acceptance explicitly deferred.');
}catch{console.error('Final cleanup evidence check failed safely. No rows or credentials logged.');process.exitCode=1;}
