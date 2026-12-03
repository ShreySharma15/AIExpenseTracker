import {chromium,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {writeFile,mkdir,readFile} from 'node:fs/promises';
const app='http://127.0.0.1:3100',browser=await chromium.launch(),context=await browser.newContext(),page=await context.newPage(),scans=[],checks=[],errors=[];
const tag=process.argv.includes('--final')?'final':'stage1';
const output=process.argv.find(a=>a.startsWith('--output='))?.slice(9)??'private/phase261';if(!/^private\/[a-zA-Z0-9_/-]+$/u.test(output)||output.split('/').includes('..'))throw Error('Private evidence directory required');
const build=JSON.parse(await readFile('private/phase25-smoke-build.json','utf8'));
await mkdir(output+'/screenshots',{recursive:true});
await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
const routes=[['home','/'],['contacts','/people?tab=contacts'],['groups','/people?tab=groups'],['activity','/people?tab=activity'],['insights','/insights'],['reports','/reports'],['transactions','/transactions'],['profile','/settings'],['search','/search?q=smoke'],['categories','/categories'],['telegram','/telegram'],['expense','/add?kind=personal_add']];
try{
 await page.goto('http://127.0.0.1:3101/session');
 for(const theme of ['light','dark'])for(const width of [390,1440]){
  await page.setViewportSize({width,height:900});await page.evaluate(t=>{localStorage.setItem('stash-theme',t);localStorage.setItem('stash-privacy','false');},theme);
  for(const [name,path]of routes){
   await page.goto(app+path);
   if(path.startsWith('/add'))await expect(page.getByRole('dialog')).toBeVisible();
   else await expect(page.locator('main').filter({visible:true})).toBeVisible();
   await expect(page.locator('html')).toHaveAttribute('data-theme',theme);
   // Contrast is evaluated after finite entry/theme animations settle, not at
   // an arbitrary translucent frame. Infinite skeletons are never waited on.
   await page.evaluate(async()=>{await Promise.all(document.getAnimations().filter(a=>a.effect?.getComputedTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{})));});
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
   const scan=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
   scans.push({name,width,theme,violations:scan.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}))});
   expect(scan.violations.map(v=>v.id)).toEqual([]);
   if(['home','contacts','groups','profile','reports'].includes(name))await page.screenshot({path:`${output}/screenshots/${tag}-${name}-${width}-${theme}.png`,fullPage:true});
  }
 }
 checks.push('48 actual route/size/Light-Dark axe scans; zero violations and no horizontal page overflow');
 await page.emulateMedia({colorScheme:'dark',reducedMotion:'reduce'});await page.evaluate(()=>localStorage.setItem('stash-theme','system'));await page.goto(app+'/settings');
 expect(await page.locator('html').getAttribute('data-theme')).toBe('dark');await page.emulateMedia({colorScheme:'light',reducedMotion:'reduce'});await expect(page.locator('html')).toHaveAttribute('data-theme','light');
 checks.push('System follows browser colour preference; reduced-motion remains enabled');
 await page.goto(app+'/');await page.keyboard.press('Tab');await expect(page.getByRole('link',{name:'Skip to content'})).toBeFocused();
 checks.push('Keyboard skip navigation retained');expect(errors).toEqual([]);
 await writeFile(`${output}/layout-${tag}.json`,JSON.stringify({at:new Date().toISOString(),build,scope:'built isolated Chromium; no physical Android/actual screen reader claim',scans,checks,errors},null,2));console.log('PASS '+checks.join('; '));
}catch(error){await writeFile(`${output}/layout-${tag}.json`,JSON.stringify({at:new Date().toISOString(),build,scans,checks,errors,failure:error.message},null,2));throw error;}
finally{await context.close();await browser.close();}
