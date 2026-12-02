import {chromium,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {readFile,writeFile} from 'node:fs/promises';
const app='http://127.0.0.1:3100',backend='http://127.0.0.1:3101',fixture=JSON.parse(await readFile('private/phase261/category-fixture.json','utf8')),build=JSON.parse(await readFile('private/phase25-smoke-build.json','utf8'));
const browser=await chromium.launch(),context=await browser.newContext(),page=await context.newPage(),checks=[],errors=[];
await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());page.on('pageerror',e=>errors.push(e.message));
const main=()=>page.locator('main').filter({visible:true}),detail=()=>main().locator('.transaction-detail');let token,owner;const prefix='stage4-'+Date.now();
async function rpc(name,args){const r=await context.request.post(backend+'/rest/v1/rpc/'+name,{headers:{authorization:'Bearer '+token},data:{p_owner:owner,...args}});expect(r.status()).toBe(200);return r.json();}
async function openFrom(path,name,id,first=false){await page.goto(app+path);const links=main().getByRole('link',{name,exact:true});const link=first?links.first():links;await expect(link).toHaveAttribute('href',new RegExp('detail='+id,'u'));await link.click();await expect(page).toHaveURL(new RegExp('detail='+id,'u'));await expect(detail()).toBeVisible();expect(new URL(page.url()).searchParams.get('detail')).toBe(id);}
try{
 await page.goto(backend+'/session');const cookie=(await context.cookies()).find(c=>c.name==='sb-127-auth-token');token=JSON.parse(Buffer.from(cookie.value.slice(7),'base64url')).access_token;const claims=JSON.parse(Buffer.from(token.split('.')[1],'base64url'));expect(claims.iss).toBe(backend+'/auth/v1');owner=claims.sub;
 for(const width of [390,1440]){
  await page.setViewportSize({width,height:1000});await page.evaluate(t=>localStorage.setItem('stash-theme',t),width===390?'light':'dark');
  await page.goto(app+'/?month='+fixture.month);const row=main().locator('.transaction-row').filter({hasText:'vim+scrubber'});await expect(row).toHaveCount(1);await expect(row).toContainText('Shared');await expect(row).toContainText('W103');await expect(row.locator('.transaction-amount strong')).toHaveText('₹16.00');
  await row.click();await expect(page).toHaveURL(new RegExp('detail='+fixture.id,'u'));expect(new URL(page.url()).searchParams.get('detail')).toBe(fixture.id);await expect(detail()).toContainText('Outstanding');await expect(detail()).toContainText('₹80.00');
  await page.evaluate(async()=>{await Promise.all(document.getAnimations().filter(a=>a.effect?.getComputedTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{})));});
  await page.screenshot({path:`private/phase261/screenshots/stage4-shared-detail-${width}.png`,fullPage:true});
  const old=fixture.older;
  await openFrom('/people?group='+fixture.group+'&month='+fixture.month,old.description,old.id,true);
  await expect(detail()).toContainText('You still owe:');await expect(detail()).toContainText('₹10.00');
  await openFrom('/people?person='+old.person+'&month='+fixture.month,old.description,old.id);
  await page.goto(app+'/search?q='+encodeURIComponent(old.description));const search=main().locator('.search-transactions a');await expect(search).toHaveCount(1);await expect(search).toContainText('Shared');await search.click();await expect(page).toHaveURL(new RegExp('detail='+old.id,'u'));expect(new URL(page.url()).searchParams.get('detail')).toBe(old.id);
  await page.goto(app+'/reports?month='+old.date.slice(0,7)+'&type=shared');await main().getByRole('link',{name:'Flat',exact:true}).click();await expect(page).toHaveURL(/category=/u);await expect(main().locator('.transaction-row')).toHaveCount(1);await main().locator('.transaction-row').click();await expect(page).toHaveURL(new RegExp('detail='+old.id,'u'));expect(new URL(page.url()).searchParams.get('detail')).toBe(old.id);
  await page.evaluate(async()=>{await Promise.all(document.getAnimations().filter(a=>a.effect?.getComputedTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{})));});
  const scan=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();expect(scan.violations.map(v=>v.id)).toEqual([]);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  checks.push(width+': Home/current share; group/contact all-date obligations outside Home month; global search and category report all open identical canonical IDs; no duplicate rows/axe/overflow');
 }
 const old=fixture.older,debts=await rpc('phase25_debts',{p_person:old.person,p_limit:20}),debt=debts.items.find(d=>d.event_id===old.id);expect(debt).toBeTruthy();const made=[];
 for(const [n,paise,status]of [[1,'1','Partially settled'],[2,'999','Settled']]){
  const saved=await rpc('phase25_mutate',{p_source:prefix+'-'+n,p_action:'repay',p_payload:{date:old.date,description:'Synthetic status verification',allocations:[{obligation_id:debt.id,paise}]}});made.push(saved.id);
  await page.goto(app+'/transactions?detail='+old.id);await expect(detail().getByRole('region',{name:'Shared settlement status'})).toContainText(status);
 }
 for(const id of made.reverse())await rpc('phase25_mutate',{p_source:prefix+'-void-'+id,p_action:'void',p_payload:{id}});
 const canonical=await rpc('phase25_history',{p_search:old.description,p_limit:50});expect(canonical.total).toBe(1);expect(canonical.entries[0].personal_paise).toBe(old.personal);expect(canonical.entries[0].cash_paise).toBe(old.cash);
 checks.push('Exact outstanding/partial/settled status, canonical source count1 and personal/cash unchanged; synthetic repayments reversed');expect(errors).toEqual([]);
 await writeFile('private/phase261/visibility-browser.json',JSON.stringify({at:new Date().toISOString(),build,checks,errors,scope:'isolated real browser navigation + canonical synthetic repayment/reversal; no hosted UI claim'},null,2));console.log('PASS '+checks.join('; '));
}catch(error){await writeFile('private/phase261/visibility-browser.json',JSON.stringify({build,checks,errors,failure:error.message},null,2));throw error;}
finally{await context.close();await browser.close();}
