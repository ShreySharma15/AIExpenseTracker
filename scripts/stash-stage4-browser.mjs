import {chromium,expect} from '@playwright/test';
import {writeFile} from 'node:fs/promises';
const app='http://127.0.0.1:3100',browser=await chromium.launch(),context=await browser.newContext({viewport:{width:1440,height:1000}});
await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
 await page.goto('http://127.0.0.1:3101/session');await page.goto(app+'/people');await expect(page.getByRole('heading',{name:'People & groups',exact:true})).toBeVisible();
 await page.screenshot({path:'private/phase26/screenshots/stage4-people-desktop-light.png',fullPage:true});
 const response=await context.request.get(app+'/api/stash/directory?kind=groups&q=Phase26Directory+group'),group=(await response.json()).items[0];expect(group).toBeTruthy();
 await page.goto(app+'/people?group='+group.id);await expect(page.getByRole('heading',{name:group.name,exact:true})).toBeVisible();
 await expect(page.getByText('Phase26Directory 26',{exact:false}).first()).toBeVisible();
 await page.getByText('Manage group',{exact:true}).filter({visible:true}).click();await expect(page.getByRole('checkbox',{name:'Phase26Directory 26',exact:true})).toBeChecked();
 await page.screenshot({path:'private/phase26/screenshots/stage4-group-desktop-light.png',fullPage:true});
 await page.setViewportSize({width:390,height:844});await page.getByRole('button',{name:'Hide amounts',exact:true}).click();for(const money of await page.locator('[data-money]').all())await expect(money).toHaveText('••••');await page.getByRole('button',{name:'Show amounts',exact:true}).click();
 await page.screenshot({path:'private/phase26/screenshots/stage4-group-mobile-light.png',fullPage:true});
 const peopleResponse=await context.request.get(app+'/api/stash/directory?kind=people&q=Synthetic+smoke'),person=(await peopleResponse.json()).items[0];
 await page.goto(app+'/people?person='+person.id);await expect(page.getByRole('heading',{name:person.display_name,exact:true})).toBeVisible();await page.getByText('Manage contact & aliases',{exact:true}).filter({visible:true}).click();await page.getByLabel('New alias',{exact:true}).filter({visible:true}).fill('Phase26Alias');await page.getByRole('button',{name:'Add alias',exact:true}).click();
 await expect(page.getByText('Saved.',{exact:true}).filter({visible:true})).toBeVisible();
 const aliasResponse=await context.request.get(app+'/api/stash/directory?kind=people&q=Phase26Alias');expect((await aliasResponse.json()).items[0].id).toBe(person.id);
 await page.goto(app+'/people?tab=contacts&q=Phase26Alias');await expect(page.getByRole('heading',{name:person.display_name,exact:true})).toBeVisible();
 await page.evaluate(()=>localStorage.setItem('stash-theme','dark'));await page.reload();await page.screenshot({path:'private/phase26/screenshots/stage4-contacts-mobile-dark.png',fullPage:true});
 for(const width of [320,360,390,412,768,1024,1280,1440]){await page.setViewportSize({width,height:900});if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))throw Error('People overflow '+width);}
 if(errors.length)throw Error(errors.join(';'));
 const evidence={at:new Date().toISOString(),passed:['group/contact directories','out-of-page group membership retained in management','group detail','contact alias actual save/search','global money privacy','eight widths','light/dark'],scope:'synthetic local browser only',productionTested:false};await writeFile('private/phase26/stage4-browser.json',JSON.stringify(evidence,null,2));console.log(JSON.stringify(evidence));
}finally{await context.close();await browser.close();}
