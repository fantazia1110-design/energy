import {test,expect} from '@playwright/test';
const routes=['production','formulas','formulas/new','formulas/categories','formulas/qualities','formula-lab','raw-materials','raw-materials/new','raw-materials/prices','products','products/new','customers','customers/new','suppliers','suppliers/new','purchases','purchases/new','inventory','inventory/movements','invoices','expenses','reports','production/new'];
for(const width of [390,1440])test(`shared headers keep contained uniform actions across program screens at ${width}`,async({page})=>{
 test.setTimeout(240000);await page.setViewportSize({width,height:1100});
 await page.route('**/api/**',route=>['GET','HEAD','OPTIONS'].includes(route.request().method())||route.request().url().endsWith('/production-batches/preview')?route.continue():route.abort());
 for(const route of routes){
  await page.goto(`/perfumes/${route}`);const header=page.locator('.page-header:visible').first();await expect(header,route).toBeVisible();await expect(header).toHaveAttribute('data-header-template','standard');
  const buttons=header.locator('.page-header-actions :is(.hdr-action-btn,.btn,.btn-back,.hdr-io-btn):visible');
  await expect.poll(()=>header.evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1;}),{message:`${route} header viewport`}).toBe(true);
  await expect.poll(()=>buttons.evaluateAll(els=>els.every(el=>{const r=el.getBoundingClientRect(),h=el.closest('.page-header')!.getBoundingClientRect();return Math.abs(r.height-48)<1&&r.left>=h.left-1&&r.right<=h.right+1&&r.top>=h.top-1&&r.bottom<=h.bottom+1;})),{message:`${route} header action geometry`}).toBe(true);
  for(const button of await buttons.all()){await expect(button,route).toHaveCSS('border-radius','10px');const color=await button.evaluate(el=>getComputedStyle(el).color);expect(color,route).toBe('rgb(255, 255, 255)');}
  const overlapping=await buttons.evaluateAll(els=>els.some((a,i)=>els.slice(i+1).some(b=>{const r=a.getBoundingClientRect(),s=b.getBoundingClientRect();return Math.min(r.right,s.right)-Math.max(r.left,s.left)>1&&Math.min(r.bottom,s.bottom)-Math.max(r.top,s.top)>1;})));expect(overlapping,route).toBe(false);
 }
});
for(const section of ['detergents','cosmetics'])test(`shared header layout remains section-colored in ${section}`,async({page})=>{
 await page.route('**/api/**',route=>['GET','HEAD','OPTIONS'].includes(route.request().method())?route.continue():route.abort());
 for(const route of ['formulas','formula-lab','production','products','purchases','inventory']){
  await page.goto(`/${section}/${route}`);const header=page.locator('.page-header:visible').first();await expect(header).toBeVisible();
  const button=header.locator('.hdr-action-btn:visible').first();expect(Math.abs(await button.evaluate(el=>parseFloat(getComputedStyle(el).height))-48)).toBeLessThan(.1);await expect(button).toHaveCSS('color','rgb(255, 255, 255)');
 }
});
test('formula detail edit/delete use shared header actions and effects without writes',async({page,request})=>{
 test.setTimeout(150000);
 // Broad read-only screen audits can exhaust the production API quota: honor Retry-After.
 const read=async(url:string)=>{let response=await request.get(url);if(response.status()===429){await new Promise(resolve=>setTimeout(resolve,(Number(response.headers()['retry-after'])||60)*1000+250));response=await request.get(url);}expect(response.ok()).toBe(true);return response.json();};
 const formula=(await read('/api/formulas?section=perfumes&limit=1')).data[0];expect(formula?.id).toBeTruthy();
 const detail=await read(`/api/formulas/${formula.id}`);expect(detail.success).toBe(true);
 await page.route('**/api/**',route=>['GET','HEAD','OPTIONS'].includes(route.request().method())?route.continue():route.abort());
 await page.route(`**/api/formulas/${formula.id}`,route=>route.fulfill({json:detail}));
 await page.goto(`/perfumes/formulas/${formula.id}`);const header=page.locator('.page-header').first();
 const edit=header.getByRole('link',{name:'تعديل',exact:true}),remove=header.getByRole('button',{name:'حذف',exact:true});
 for(const button of [edit,remove]){await expect(button).toHaveClass(/hdr-action-btn/);expect(Math.abs(await button.evaluate(el=>parseFloat(getComputedStyle(el).height))-48)).toBeLessThan(.1);await expect(button).toHaveCSS('color','rgb(255, 255, 255)');}
 await edit.hover();await expect.poll(()=>edit.evaluate(el=>getComputedStyle(el).transform)).not.toBe('none');
 await page.emulateMedia({reducedMotion:'reduce'});await expect(edit).toHaveCSS('transform','none');
 await edit.click();await expect(page).toHaveURL(new RegExp(`/formulas/${formula.id}/edit$`));const back=page.locator('.page-header').getByRole('link',{name:'رجوع للتركيبة',exact:true});await expect(back).toBeVisible();expect(Math.abs(await back.evaluate(el=>parseFloat(getComputedStyle(el).height))-48)).toBeLessThan(.1);
});
