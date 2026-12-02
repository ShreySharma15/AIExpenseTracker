import {chromium,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
const fixture=JSON.parse(await readFile('private/phase261/category-fixture.json','utf8'));
const tag=process.argv.find(a=>a.startsWith('--evidence='))?.slice(11)??'category';
if(!/^[a-z0-9-]{1,40}$/u.test(tag))throw Error('Use a simple private evidence tag');
const artifact=`private/phase261/${tag}-browser.json`,prefix=tag==='category'?'stage2-category':tag;
const build=JSON.parse(await readFile('private/phase25-smoke-build.json','utf8'));
const browser=await chromium.launch(),context=await browser.newContext(),page=await context.newPage(),checks=[],errors=[];
await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
page.on('pageerror',e=>errors.push(e.message));
await mkdir('private/phase261/screenshots',{recursive:true});
try{
 await page.goto('http://127.0.0.1:3101/session');
 for(const width of [390,1440]){
  await page.setViewportSize({width,height:900});
  await page.goto('http://127.0.0.1:3100/transactions?month='+fixture.month+'&q=vim%2Bscrubber&detail='+fixture.id);
  const detail=page.locator('main').filter({visible:true}).locator('.transaction-detail');await expect(detail).toBeVisible();
  await expect(detail).toContainText('vim+scrubber');await expect(detail).toContainText('Flat');await expect(detail).toContainText('₹16.00');
  await expect(detail).toContainText('₹80.00');await expect(detail).toContainText('W103');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await page.evaluate(async()=>{await Promise.all(document.getAnimations().filter(a=>a.effect?.getComputedTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{})));});
  const scan=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();expect(scan.violations.map(v=>v.id)).toEqual([]);
  await page.screenshot({path:`private/phase261/screenshots/${prefix}-detail-${width}.png`,fullPage:true});
  checks.push(width+': actual canonical shared detail displays explicit category, group, gross/personal values; no overflow/axe violations');
 }
 expect(errors).toEqual([]);
 await writeFile(artifact,JSON.stringify({at:new Date().toISOString(),build,fixture,checks,errors,scope:'actual dashboard browser with isolated parser/canonical-RPC seed; Telegram routing separately tested with fake transport; no real Telegram UI claim'},null,2));
 console.log('PASS '+checks.join('; '));
}catch(error){await writeFile(artifact,JSON.stringify({build,checks,errors,failure:error.message},null,2));throw error;}
finally{await context.close();await browser.close();}
