import {chromium,expect} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
const folder='private/phase26/screenshots';await mkdir(folder,{recursive:true});
const browser=await chromium.launch(),context=await browser.newContext({viewport:{width:1440,height:1000}});
await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
 await page.goto('http://127.0.0.1:3101/session');await expect(page.getByText('Personal spending',{exact:true})).toBeVisible();
 await expect(page.locator('.money').first()).not.toHaveText('••••');
 await page.screenshot({path:folder+'/stage2-home-desktop-light.png',fullPage:true});
 for(const width of [320,360,390,412,768,1024,1280,1440]){
  await page.setViewportSize({width,height:900});if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))throw Error('Home overflow at '+width);
 }
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:folder+'/stage2-home-mobile-light.png',fullPage:true});
 await page.getByRole('button',{name:'Hide amounts',exact:true}).click();
 for(const m of await page.locator('[data-money]').all()){await expect(m).toHaveText('••••');await expect(m).toHaveAttribute('aria-label','Amount hidden');}
 await page.reload();await expect(page.locator('[data-money]').first()).toHaveText('••••');
 await page.getByRole('button',{name:'Show amounts',exact:true}).click();
 await page.goto('http://127.0.0.1:3100/transactions');await expect(page.getByRole('heading',{name:'Transactions',exact:true})).toHaveCount(2);
 await page.locator('.transaction-filter-panel>summary').click();await page.getByLabel('Search description, notes and people').fill('dashboard note');await expect(page.locator('.transaction-row')).toHaveCount(1);
 await expect(page.getByText('Synthetic dashboard write',{exact:true})).toBeVisible();
 await page.locator('.transaction-row').click();await expect(page.getByRole('heading',{name:'Transaction details'})).toBeVisible();
 await expect(page.getByText('Cash movement',{exact:true})).toBeVisible();
 await page.screenshot({path:folder+'/stage2-transaction-detail-mobile-light.png',fullPage:true});
 await page.evaluate(()=>localStorage.setItem('stash-theme','dark'));await page.reload();await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
 await page.screenshot({path:folder+'/stage2-transaction-detail-mobile-dark.png',fullPage:true});
 if(errors.length)throw Error(errors.join(';'));
 const evidence={at:new Date().toISOString(),passed:['eight responsive Home widths','exact amount display','privacy DOM and a11y replacement/persistence','debounced note search','transaction detail','light/dark'],source:'synthetic built app only',productionTested:false};
 await writeFile('private/phase26/stage2-browser.json',JSON.stringify(evidence,null,2));console.log(JSON.stringify(evidence));
}finally{await context.close();await browser.close();}
