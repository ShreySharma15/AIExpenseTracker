// Tests ONLY the isolated loopback fixture. All other network requests are blocked.
import {chromium,expect} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
const app='http://127.0.0.1:3100',session='http://127.0.0.1:3101/session';
const folder='private/phase26/screenshots';await mkdir(folder,{recursive:true});
const browser=await chromium.launch({headless:true});
const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
await context.route('**/*',route=>{const u=new URL(route.request().url());return ['127.0.0.1','localhost'].includes(u.hostname)?route.continue():route.abort();});
const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
try{
  await page.goto(app+'/login');await expect(page.getByRole('heading',{name:'Your money, a little clearer.'})).toBeVisible();
  await page.screenshot({path:folder+'/stage1-login-light.png',fullPage:true});
  await page.goto(session);await expect(page.getByRole('navigation',{name:'Mobile navigation'})).toBeHidden();
  await expect(page.getByRole('link',{name:'Stash',exact:true})).toBeVisible();
  await page.screenshot({path:folder+'/stage1-desktop-shell.png',fullPage:true});
  await page.getByRole('button',{name:'Add transaction',exact:true}).filter({visible:true}).click();
  await expect(page.getByRole('dialog',{name:'Add transaction'})).toBeVisible();
  await page.keyboard.press('Escape');await expect(page.getByRole('dialog')).not.toBeVisible();
  for(const width of [320,360,390,412,768,1024,1280,1440]){
    await page.setViewportSize({width,height:900});
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
    if(overflow)throw Error('Horizontal overflow at width '+width);
  }
  await page.setViewportSize({width:390,height:844});
  await page.getByRole('button',{name:'Add transaction',exact:true}).filter({visible:true}).click();
  await page.screenshot({path:folder+'/stage1-mobile-add.png',fullPage:true});
  await page.keyboard.press('Escape');
  await page.evaluate(()=>{localStorage.setItem('stash-theme','dark');});await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await page.goto(app+'/login');await page.screenshot({path:folder+'/stage1-login-dark.png',fullPage:true});
  if(errors.length)throw Error('Browser JavaScript errors: '+errors.join('; '));
  const evidence={checked_at:new Date().toISOString(),scope:'Stage 1 only; existing financial page redesign pending',widths:[320,360,390,412,768,1024,1280,1440],passed:['login branding','responsive sidebar/mobile nav','dialog Escape','theme prepaint persistence','no horizontal overflow','no JavaScript errors'],productionTested:false};
  await writeFile('private/phase26/stage1-browser.json',JSON.stringify(evidence,null,2));
  console.log(JSON.stringify(evidence));
}finally{await context.close();await browser.close();}
