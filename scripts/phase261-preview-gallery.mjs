// Read-only screenshots of the actual built app with disposable visual data.
import {chromium,expect} from '@playwright/test';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
const app='http://127.0.0.1:3100',folder='private/phase261/preview';
const fixture=JSON.parse(await readFile('private/phase26/visual-fixture.json','utf8'));
const build=JSON.parse(await readFile('private/phase25-smoke-build.json','utf8'));
const browser=await chromium.launch(),context=await browser.newContext(),page=await context.newPage(),screens=[],errors=[];
await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
page.on('pageerror',error=>errors.push(error.message));page.on('dialog',dialog=>dialog.accept());
await mkdir(folder,{recursive:true});
const month='month='+fixture.month,person=fixture.people[0].id,group=fixture.groups[0].id;
const routes=[['home','/?'+month],['transactions','/transactions?'+month],['insights','/insights?'+month],['reports','/reports?'+month],['contacts','/people?'+month],['groups','/people?tab=groups&'+month],['contact-detail','/people?person='+person+'&'+month],['group-detail','/people?group='+group+'&'+month],['shared-detail','/transactions?detail='+fixture.shared+'&'+month],['add-personal','/add?kind=personal_add'],['add-shared','/add?kind=shared'],['repayment','/add?kind=receive&person='+person],['settings','/settings'],['categories','/categories']];
async function settle(){await page.evaluate(async()=>Promise.all(document.getAnimations().filter(animation=>animation.effect?.getComputedTiming().iterations!==Infinity).map(animation=>animation.finished.catch(()=>{}))));}
async function shot(name,width,theme){const file=`${folder}/${name}-${width}-${theme}.png`;await page.screenshot({path:file,fullPage:true});screens.push({name,width,theme,file,url:page.url()});}
try{
 await page.goto('http://127.0.0.1:3101/session');
 for(const [width,theme]of [[390,'light'],[1440,'dark']]){
  await page.setViewportSize({width,height:900});await page.evaluate(theme=>{localStorage.setItem('stash-theme',theme);localStorage.setItem('stash-privacy','false');},theme);
  for(const [name,path]of routes){
   await page.goto(app+path);const main=page.locator('main').filter({visible:true});
   if(path.startsWith('/add'))await expect(page.getByRole('dialog')).toBeVisible();else await expect(main).toBeVisible();
   if(name==='insights')for(const summary of await main.locator('details.mobile-details:not([open]) > summary').all())if(await summary.isVisible())await summary.click();
   await expect(page.locator('html')).toHaveAttribute('data-theme',theme);await settle();
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);await shot(name,width,theme);
   if(name==='shared-detail'){
    await main.getByText('Edit shared expense details',{exact:true}).click();await expect(main.locator('.shared-metadata-editor form')).toBeVisible();await settle();await shot('shared-metadata',width,theme);
   }
  }
 }
 for(const [width,theme]of [[1440,'light'],[390,'dark']]){await page.setViewportSize({width,height:900});await page.evaluate(theme=>localStorage.setItem('stash-theme',theme),theme);await page.goto(app+'/?'+month);await expect(page.locator('html')).toHaveAttribute('data-theme',theme);await settle();await shot('home',width,theme);}
 expect(errors).toEqual([]);await writeFile(folder+'/gallery.json',JSON.stringify({at:new Date().toISOString(),build,fixture,scope:'actual local built app; only disposable visual data, no financial writes; screenshots not concepts or Telegram UI',screens,errors},null,2));console.log(`PASS ${screens.length} actual application screenshots, no overflow/page errors. ${folder}/gallery.json`);
}catch(error){await writeFile(folder+'/gallery.json',JSON.stringify({build,screens,errors,failure:error.message},null,2));throw error;}
finally{await context.close();await browser.close();}
