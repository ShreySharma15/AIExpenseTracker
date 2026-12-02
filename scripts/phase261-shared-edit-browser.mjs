import {chromium,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {canonical} from '../src/domain/recovery.ts';
const app='http://127.0.0.1:3100',backend='http://127.0.0.1:3101';
const fixture=JSON.parse(await readFile('private/phase261/category-fixture.json','utf8')),build=JSON.parse(await readFile('private/phase25-smoke-build.json','utf8'));
const browser=await chromium.launch(),context=await browser.newContext(),page=await context.newPage(),checks=[],errors=[];
await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
await mkdir('private/phase261/screenshots',{recursive:true});
const snapshot=async()=>{const r=await context.request.get(app+'/api/phase25/export');expect(r.status()).toBe(200);return(await r.json()).snapshot;};
const financial=t=>canonical({events:t.phase2_events.map(({id,owner_id,amount_paise,personal_paise,cash_paise,payer_id,group_id,replaces_id,source_key})=>({id,owner_id,amount_paise,personal_paise,cash_paise,payer_id,group_id,replaces_id,source_key})),shares:t.phase2_shares,obligations:t.phase2_obligations,settlements:t.phase2_settlements,quota:t.ai_requests,personal:t.expense_revisions});
let token,owner;const repaymentSource='stage3-browser-linked-'+Date.now();
const rpc=async(name,args)=>{const r=await context.request.post(backend+'/rest/v1/rpc/'+name,{headers:{authorization:'Bearer '+token},data:{p_owner:owner,...args}});expect(r.status()).toBe(200);return r.json();};
try{
 await page.goto(backend+'/session');
 const cookie=(await context.cookies()).find(c=>c.name==='sb-127-auth-token');token=JSON.parse(Buffer.from(cookie.value.slice(7),'base64url')).access_token;
 const claim=JSON.parse(Buffer.from(token.split('.')[1],'base64url'));expect(claim.iss).toBe(backend+'/auth/v1');owner=claim.sub;
 const initial=await snapshot(),before=financial(initial.tables);
 for(const width of [390,1440]){
  await page.setViewportSize({width,height:1000});await page.evaluate(theme=>localStorage.setItem('stash-theme',theme),width===390?'light':'dark');await page.goto(app+'/transactions?month='+fixture.month+'&detail='+fixture.id);
  const detail=page.locator('main').filter({visible:true}).locator('.transaction-detail');await detail.getByText('Edit shared expense details',{exact:true}).click();
  const form=detail.locator('.shared-metadata-editor form');await form.getByLabel('Description',{exact:true}).fill('Stage261 corrected '+width);
  const food=initial.tables.expense_categories.find(c=>c.name==='Food');await form.locator('select[name=category_id]').selectOption(food.id);
  await form.getByLabel('Coverage (optional)',{exact:true}).fill('Synthetic coverage '+width);await form.locator('textarea[name=note]').fill('Synthetic corrected note '+width);
  await page.screenshot({path:`private/phase261/screenshots/stage3-metadata-form-${width}.png`,fullPage:true});
  await form.getByRole('button',{name:'Save shared details',exact:true}).click();
  await expect(detail.locator('.detail-description')).toHaveText('Stage261 corrected '+width);
  await expect(detail).toContainText('Coverage: Synthetic coverage '+width);
  await detail.getByText('Revision history',{exact:true}).click();await expect(detail).toContainText('vim+scrubber');
  expect(financial((await snapshot()).tables)).toBe(before);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await page.evaluate(async()=>{await Promise.all(document.getAnimations().filter(a=>a.effect?.getComputedTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{})));});
  const scan=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();expect(scan.violations.map(v=>v.id)).toEqual([]);
  await page.screenshot({path:`private/phase261/screenshots/stage3-metadata-history-${width}.png`,fullPage:true});
  checks.push(width+': actual metadata server action/history/coverage, exact financial preservation, no overflow/axe violations');
  await page.goto(app+'/add?kind=shared&replaces='+fixture.id);const dialog=page.getByRole('dialog');await expect(dialog).toBeVisible();
  await dialog.getByRole('button',{name:/Review.*expense|Review transaction/u}).click();
  await expect(dialog).toContainText('Previous group');await expect(dialog).toContainText('Replacement group');await expect(dialog).toContainText('W103');
  await expect(dialog).toContainText('Previous split method');await expect(dialog).toContainText('equal');await expect(dialog).toContainText('Previous cash movement');await expect(dialog).toContainText('Affected participants and balances');
  await dialog.getByText('Previous group',{exact:true}).scrollIntoViewIfNeeded();
  await page.screenshot({path:`private/phase261/screenshots/stage3-financial-review-${width}.png`,fullPage:true});
  await dialog.getByRole('button',{name:'Close transaction',exact:true}).click();expect(financial((await snapshot()).tables)).toBe(before);
  checks.push(width+': financial replacement original/proposed group/method/cash/participants review and cancel without write');
 }
 const final=await snapshot(),event=final.tables.phase2_events.find(e=>e.id===fixture.id),debt=final.tables.phase2_obligations.find(o=>o.event_id===fixture.id);
 for(const path of ['/?month='+fixture.month,'/people?group='+fixture.group,'/people?person='+debt.person_id]){
  await page.goto(app+path);await expect(page.locator('main').filter({visible:true})).toContainText(event.description);
 }
 checks.push('Saved metadata is fresh on Home, group activity and contact activity');
 await rpc('phase25_mutate',{p_source:repaymentSource,p_action:'receive',p_payload:{date:event.occurred_on,description:'Synthetic linked browser repayment',allocations:[{obligation_id:debt.id,paise:'1'}]}});
 await page.goto(app+'/add?kind=shared&replaces='+fixture.id);await expect(page.getByRole('heading',{name:'Reverse linked payments before changing this bill'})).toBeVisible();
 checks.push('Active linked repayment blocks financial editor with explicit safe correction instructions; no replacement saved');
 const repayment=(await snapshot()).tables.phase2_events.find(e=>e.source_key===repaymentSource);await rpc('phase25_mutate',{p_source:repaymentSource+'-void',p_action:'void',p_payload:{id:repayment.id}});
 expect(errors).toEqual([]);await writeFile('private/phase261/shared-edit-browser.json',JSON.stringify({at:new Date().toISOString(),build,scope:'isolated real dashboard server actions; synthetic canonical repayment/reversal only',checks,errors},null,2));console.log('PASS '+checks.join('; '));
}catch(error){await writeFile('private/phase261/shared-edit-browser.json',JSON.stringify({build,checks,errors,failure:error.message},null,2));throw error;}
finally{await context.close();await browser.close();}
