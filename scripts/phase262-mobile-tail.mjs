// Resume the last two unchanged mobile assertions after the old selector hit
// the new checkbox. The preceding12 passing checks are retained, not rerun.
import {chromium,expect} from '@playwright/test';
import {readFile,writeFile} from 'node:fs/promises';
const root='private/phase262/mobile-technical',prior=JSON.parse(await readFile(root+'/workflow-evidence.json','utf8'));
expect(prior.checks).toHaveLength(12);expect(prior.failure).toContain('checkbox');
const browser=await chromium.launch(),context=await browser.newContext({viewport:{width:390,height:844}}),page=await context.newPage(),checks=[];
await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
page.on('dialog',d=>d.accept());
try{
 await page.goto('http://127.0.0.1:3101/session');
 const dir=await(await context.request.get('http://127.0.0.1:3100/api/stash/directory?kind=people&q=Mobile+UX+multiple+debts')).json();const person=dir.items.find(x=>x.display_name==='Mobile UX multiple debts');expect(person).toBeTruthy();
 await page.goto('http://127.0.0.1:3100/add?kind=net&person='+person.id);const dialog=page.getByRole('dialog');await dialog.locator('.allocation-list input[inputmode=decimal]').first().fill('1');
 let protectedDraft=false;page.removeAllListeners('dialog');page.once('dialog',async prompt=>{protectedDraft=prompt.message().includes('Discard');await prompt.dismiss();});await page.getByRole('button',{name:'Close transaction',exact:true}).click();await expect(dialog).toBeVisible();expect(protectedDraft).toBe(true);await expect(dialog.locator('.allocation-list input[inputmode=decimal]').first()).toHaveValue('1');page.on('dialog',d=>d.accept());checks.push('Allocation-only net draft triggers discard protection and keeps entered values when closing is declined');
 await page.goto('http://127.0.0.1:3100/add?kind=lend&person='+person.id);await dialog.getByLabel('Amount (₹)',{exact:true}).fill('10');await dialog.getByLabel('Description',{exact:true}).fill('MobileUX keyboard');await page.setViewportSize({width:390,height:420});await expect.poll(async()=>{const b=await dialog.boundingBox();return b.y+b.height;}).toBeLessThanOrEqual(421);await page.getByRole('button',{name:'Review transaction',exact:true}).scrollIntoViewIfNeeded();await expect(page.getByRole('button',{name:'Review transaction',exact:true})).toBeInViewport();await page.screenshot({path:root+'/keyboard-emulated-resumed.png',fullPage:true});checks.push('Keyboard-sized viewport retains internal scrolling and reachable primary action (not a physical IME test)');
 await writeFile(root+'/workflow-tail.json',JSON.stringify({scope:'actual isolated Chromium; preceding12 passed before selector error, remaining2 resumed without financial creation',checks,precedingChecks:prior.checks,build:JSON.parse(await readFile('private/phase25-smoke-build.json','utf8'))},null,2));console.log('PASS '+checks.join('; '));
}finally{await context.close();await browser.close();}
