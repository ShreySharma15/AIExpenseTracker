// Actual financial server actions, isolated fictional owner only. No hosted data.
import {chromium,expect} from '@playwright/test';
import {readFile,writeFile} from 'node:fs/promises';
const app='http://127.0.0.1:3100',fixture=JSON.parse(await readFile('private/phase262/visual-fixture.json','utf8'));
const browser=await chromium.launch(),context=await browser.newContext({viewport:{width:390,height:844}}),page=await context.newPage(),checks=[];
await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
page.on('dialog',d=>d.accept());
const snapshot=async()=>(await(await context.request.get(app+'/api/phase25/export')).json()).snapshot.tables;
try{
 await page.goto('http://127.0.0.1:3101/session');
 await page.goto(app+'/add?kind=net&person='+fixture.phase262.person);await page.waitForLoadState('networkidle');
 await page.getByRole('button',{name:'Use maximum nettable amount',exact:true}).click();
 await expect(page.getByRole('checkbox',{name:/Select full amount: Fictional cafe advance/})).toBeChecked();
 await expect(page.getByRole('checkbox',{name:/Select full amount: Fictional cab advance/})).toBeChecked();
 await expect(page.getByRole('checkbox',{name:/Select full amount: Fictional cinema ticket/})).not.toBeChecked();
 await page.getByRole('textbox',{name:/Partial amount for Fictional cinema ticket/}).fill('45');await page.getByLabel('Description',{exact:true}).fill('Fictional Phase262 exact net');
 const before=await snapshot();await page.getByRole('button',{name:'Review transaction',exact:true}).click();await expect(page.getByRole('heading',{name:'Review before saving',exact:true})).toBeVisible();
 expect((await snapshot()).phase2_events.length).toBe(before.phase2_events.length);checks.push('Checkbox/full/partial maximum requires explicit ambiguous-side choice; Review creates no financial event');
 await page.getByRole('button',{name:'Confirm transaction',exact:true}).click();await expect(page.getByRole('heading',{name:'Saved to your Stash'})).toBeVisible();
 const after=await snapshot(),nets=after.phase2_events.filter(x=>!before.phase2_events.some(y=>y.id===x.id));expect(nets).toHaveLength(1);expect(nets[0].kind).toBe('net');expect(nets[0].amount_paise).toBe('4500');expect(nets[0].cash_paise).toBe('0');expect(nets[0].personal_paise).toBe('0');
 const debts=await(await context.request.get(app+'/api/stash/directory?kind=debts&person='+fixture.phase262.person)).json();expect(debts.balance).toEqual({receivable_paise:'0',payable_paise:'134500'});
 await page.reload();expect((await snapshot()).phase2_events.length).toBe(after.phase2_events.length);checks.push('One authoritative Confirm posts exactly ₹45 net with zero cash/spending and balances ₹0 owed-to-you/₹1345 payable; reload cannot repost');
 // Use another fictional contact and existing loan; cancellation must post nothing.
 const person=fixture.people[0].id;await page.goto(app+'/add?kind=receive&person='+person);await page.waitForLoadState('networkidle');
 const box=page.getByRole('checkbox',{name:/Select full amount:/}).first();await box.check();await expect(page.locator('.allocation-list input[inputmode=decimal]').first()).not.toHaveValue('');await box.uncheck();await expect(page.locator('.allocation-list input[inputmode=decimal]').first()).toHaveValue('');
 await page.getByRole('button',{name:'Use full outstanding',exact:true}).click();await page.getByLabel('Description',{exact:true}).fill('Fictional cancelled repayment');const count=(await snapshot()).phase2_events.length;
 await page.getByRole('button',{name:'Review transaction',exact:true}).click();await page.getByRole('button',{name:'Cancel draft',exact:true}).click();expect((await snapshot()).phase2_events.length).toBe(count);checks.push('Repayment check/uncheck/full-outstanding controls and cancelled Review preserve financial records');
 await writeFile('private/phase262/browser/financial.json',JSON.stringify({scope:'actual isolated Chromium financial actions only; fictional ledger',checks,build:JSON.parse(await readFile('private/phase25-smoke-build.json','utf8'))},null,2));console.log('PASS '+checks.join('; '));
}finally{await context.close();await browser.close();}
