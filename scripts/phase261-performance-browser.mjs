// Automated application regression in a fresh isolated Chromium profile only.
// Outbound traffic is blocked; never attaches to the owner's browser/session.
import {chromium,expect} from '@playwright/test';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
const phase=process.argv[2]??'before',app='http://127.0.0.1:3100';
if(!['before','after'].includes(phase))throw Error('Invalid measurement stage');
const label=process.argv.includes('--final')?'final':phase;
const build=JSON.parse(await readFile('private/phase25-smoke-build.json','utf8'));
const fixture=JSON.parse(await readFile('private/phase26/visual-fixture.json','utf8'));
const browser=await chromium.launch(),results=[];
await mkdir('private/phase261/screenshots',{recursive:true});
try{
 for(const width of [390,1440]){
  const context=await browser.newContext({viewport:{width,height:900}}),page=await context.newPage();let slow=false;
  await context.route('**/*',async route=>{
   const req=route.request(),url=new URL(req.url());
   if(!['127.0.0.1','localhost'].includes(url.hostname)){await route.abort();return;}
   if(slow&&url.port==='3100'&&(req.isNavigationRequest()||req.headers().rsc==='1'))await new Promise(r=>setTimeout(r,900));
   await route.continue();
  });
  const main=()=>page.locator('main').filter({visible:true});
  const probe=async selector=>page.evaluate(selector=>{
   window.__fixtureNavAck=null;
   document.addEventListener('click',()=>{const t=performance.now(),observer=new MutationObserver(()=>{
    if(document.querySelector(selector)){window.__fixtureNavAck=performance.now()-t;observer.disconnect();}
   });observer.observe(document.documentElement,{subtree:true,attributes:true,childList:true});setTimeout(()=>observer.disconnect(),1500);},{capture:true,once:true});
  },selector);
  await page.goto('http://127.0.0.1:3101/session');await expect(main().locator('.spending-hero').getByLabel('Reporting month',{exact:true})).toHaveValue(fixture.month);
  await expect(main().locator('.hero-finances')).toBeVisible();
  await page.screenshot({path:`private/phase261/screenshots/${label}-home-${width}.png`,fullPage:true});
  if(phase==='after')await probe('[data-month-pending="true"]');
  slow=true;const start=Date.now();await main().locator('.spending-hero').getByRole('link',{name:'Previous month',exact:true}).click();
  await page.waitForTimeout(80);
  const acknowledgement=await page.evaluate(()=>({pending:!!document.querySelector('[data-month-pending="true"]'),status:[...document.querySelectorAll('[role="status"]')].filter(e=>e.checkVisibility()&&getComputedStyle(e).visibility!=='hidden').map(e=>e.textContent).filter(t=>/loading|updating/i.test(t)),oldTotalsVisible:[...document.querySelectorAll('.hero-finances')].some(e=>e.checkVisibility()&&getComputedStyle(e).visibility!=='hidden')}));
  const sampleMs=Date.now()-start;
  const acknowledgementMs=phase==='after'?await page.evaluate(()=>window.__fixtureNavAck):null;
  await page.screenshot({path:`private/phase261/screenshots/${label}-month-pending-${width}.png`});
  const d=new Date(fixture.month+'-01T00:00:00Z');d.setUTCMonth(d.getUTCMonth()-1);const target=d.toISOString().slice(0,7);
  await expect(main().locator('.spending-hero').getByLabel('Reporting month',{exact:true})).toHaveValue(target,{timeout:15000});
  if(phase==='after')await expect(page.locator('[data-month-pending="true"]')).toHaveCount(0);
  await expect(main().locator('.hero-finances')).toBeVisible();const completeMs=Date.now()-start;
  if(phase==='after'){expect(acknowledgement.pending).toBe(true);expect(acknowledgement.oldTotalsVisible).toBe(false);expect(acknowledgementMs).not.toBeNull();expect(acknowledgementMs).toBeLessThan(100);}
  slow=false;await page.goto(app+'/people?tab=groups');await expect(main().locator('.directory-grid')).toBeVisible();
  await page.screenshot({path:`private/phase261/screenshots/${label}-people-${width}.png`,fullPage:true});
  if(phase==='after')await probe('.page-tabs[data-pending="true"]');
  slow=true;const tabStart=Date.now();await page.getByRole('link',{name:'Contacts',exact:true}).click();await page.waitForTimeout(80);
  const tabs=await main().locator('.page-tabs').evaluate(nav=>({selected:nav.querySelector('[aria-current="page"]')?.textContent.trim(),pending:nav.getAttribute('data-pending')==='true'}));
  await page.screenshot({path:`private/phase261/screenshots/${label}-tabs-pending-${width}.png`});
  await expect(page).toHaveURL(/tab=contacts/u);await expect(main().locator('.directory-grid h3').first()).toBeVisible();
  const tabAcknowledgementMs=phase==='after'?await page.evaluate(()=>window.__fixtureNavAck):null;
  if(phase==='after'){expect(tabs.selected).toBe('Contacts');expect(tabs.pending).toBe(true);expect(tabAcknowledgementMs).not.toBeNull();expect(tabAcknowledgementMs).toBeLessThan(100);}
  results.push({width,month:{sampleMs,acknowledgementMs,completeMs,...acknowledgement},tabs:{completeMs:Date.now()-tabStart,acknowledgementMs:tabAcknowledgementMs,...tabs},injectedNavigationDelayMs:900});
  await context.close();
 }
 await writeFile(`private/phase261/performance-${label}-browser.json`,JSON.stringify({at:new Date().toISOString(),build,scope:'local built application, disposable synthetic DB/fresh Chromium; 900ms injected navigation delay, not physical/hosted',results},null,2));
 console.log(JSON.stringify(results));
}finally{await browser.close();}
