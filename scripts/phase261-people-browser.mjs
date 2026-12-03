// Fresh synthetic loopback fixture only; never attaches to owner browser tabs.
import {chromium,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
const app='http://127.0.0.1:3100',backend='http://127.0.0.1:3101';
const build=JSON.parse(await readFile('private/phase25-smoke-build.json','utf8'));
const browser=await chromium.launch(),context=await browser.newContext(),page=await context.newPage(),checks=[],errors=[];
let slow=false;
await context.route('**/*',async route=>{const request=route.request(),url=new URL(request.url());if(url.hostname!=='127.0.0.1'){await route.abort();return;}if(slow&&url.port==='3100'&&(request.isNavigationRequest()||request.headers().rsc==='1'))await new Promise(done=>setTimeout(done,700));await route.continue();});
page.on('pageerror',error=>errors.push(error.message));
const main=()=>page.locator('main').filter({visible:true});
const go=async path=>{await page.goto(app+path);await expect(main()).toBeVisible();};
await mkdir('private/phase261/screenshots',{recursive:true});
try{
 await page.goto(backend+'/session');
 for(const [width,theme]of [[390,'light'],[1440,'dark']]){
  await page.setViewportSize({width,height:900});await page.evaluate(theme=>localStorage.setItem('stash-theme',theme),theme);
  await go('/people');
  await expect(main().locator('.page-tabs a')).toHaveText(['Contacts','Groups','Activity']);
  await expect(main().locator('.page-tabs [aria-current=page]')).toHaveText('Contacts');
  await expect(main().getByLabel('Search contacts',{exact:true})).toBeVisible();
  const summary=await main().locator('.people-hero-balances').innerText();
  const contact=main().locator('.directory-card').first(),contactURL=await contact.getAttribute('href');
  expect(contactURL).toMatch(/^\/people\?person=/u);
  await go(contactURL);await expect(main().locator('.contact-detail')).toBeVisible();
  await go('/people?tab=unknown');await expect(main().locator('.page-tabs [aria-current=page]')).toHaveText('Contacts');
  await go('/people?tab=contacts&q=Synthetic+smoke&settled=false&archived=true');
  await expect(main().getByLabel('Search contacts',{exact:true})).toHaveValue('Synthetic smoke');
  await expect(main().getByLabel('Show settled',{exact:true})).not.toBeChecked();
  await expect(main().getByLabel('Include archived',{exact:true})).toBeChecked();
  await main().getByRole('button',{name:'Apply',exact:true}).click();
  await expect(page).toHaveURL(/tab=contacts/u);await expect(main().getByLabel('Search contacts',{exact:true})).toHaveValue('Synthetic smoke');
  await go('/people?tab=groups');await expect(main().locator('.page-tabs [aria-current=page]')).toHaveText('Groups');
  await expect(main().getByLabel('Search groups',{exact:true})).toBeVisible();
  expect(await main().locator('.people-hero-balances').innerText()).toBe(summary);
  const group=main().locator('.directory-card[href*="group="]').first();await expect(group).toBeVisible();
  await go(await group.getAttribute('href'));await expect(main().locator('.page-tabs [aria-current=page]')).toHaveText('Groups');
  await main().getByRole('link',{name:'All groups',exact:true}).click();await expect(page).toHaveURL(/tab=groups/u);await expect(main().getByLabel('Search groups',{exact:true})).toBeVisible();
  await main().getByRole('link',{name:'Group',exact:true}).click();await expect(main().getByRole('heading',{name:'Create reusable group',exact:true})).toBeVisible();
  await main().getByRole('link',{name:'Cancel',exact:true}).click();await expect(page).toHaveURL(/tab=groups/u);await expect(main().getByLabel('Search groups',{exact:true})).toBeVisible();
  await go('/insights');const groupPanel=main().locator('details.mobile-details').filter({has:page.locator('.text-link', {hasText:'All groups →'})});
  if(await groupPanel.count()&&!await groupPanel.evaluate(element=>element.open))await groupPanel.locator('summary').first().click();
  const allGroups=main().getByRole('link',{name:'All groups →',exact:true});await expect(allGroups).toHaveAttribute('href','/people?tab=groups');
  await allGroups.click();await expect(page).toHaveURL(/tab=groups/u);await expect(main().getByLabel('Search groups',{exact:true})).toBeVisible();
  await go('/people?tab=activity');await expect(main().locator('.page-tabs [aria-current=page]')).toHaveText('Activity');
  await expect(main().getByRole('button',{name:'Apply activity filters',exact:true})).toBeVisible();
  expect(await main().locator('.people-hero-balances').innerText()).toBe(summary);
  await go('/people');slow=true;await main().getByRole('link',{name:'Groups',exact:true}).click();
  await expect(main().locator('.page-tabs')).toHaveAttribute('data-pending','true');
  await expect(main().locator('.page-tabs [aria-current=page]')).toHaveText('Groups');
  await expect(main().getByRole('status').filter({hasText:'Loading groups'})).toBeVisible();
  await expect(page).toHaveURL(/tab=groups/u);await expect(main().locator('.page-tabs')).not.toHaveAttribute('data-pending');slow=false;
  await main().getByRole('link',{name:'Contacts',exact:true}).click();await expect(page).toHaveURL(/tab=contacts/u);
  await expect(main().locator('.page-tabs [aria-current=page]')).toHaveText('Contacts');
  await expect(main().getByRole('link',{name:'Group',exact:true})).toHaveAttribute('href','/people?tab=groups&new=group');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  await page.evaluate(async()=>Promise.all(document.getAnimations().filter(a=>a.effect?.getComputedTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{}))));
  const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();expect(axe.violations.map(v=>v.id)).toEqual([]);
  await page.screenshot({path:`private/phase261/screenshots/stage7-contacts-${width}-${theme}.png`,fullPage:true});
  checks.push(`${width} ${theme}: Contacts default/order, explicit routes/details, filters/archive, unchanged balance summary, pending selection, no overflow/axe violations`);
 }
 expect(errors).toEqual([]);await writeFile('private/phase261/people-browser.json',JSON.stringify({at:new Date().toISOString(),build,checks,errors,scope:'actual synthetic dashboard; no physical Android or hosted claim'},null,2));console.log('PASS '+checks.join('; '));
}catch(error){await writeFile('private/phase261/people-browser.json',JSON.stringify({build,checks,errors,failure:error.message},null,2));throw error;}
finally{await context.close();await browser.close();}
