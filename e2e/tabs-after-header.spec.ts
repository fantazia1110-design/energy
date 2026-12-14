import {expect,test} from '@playwright/test';
for(const width of [390,1440]) test(`page tabs never precede the header at ${width}px`,async({page})=>{
 test.setTimeout(120000);await page.setViewportSize({width,height:1000});
 for(const route of ['raw-materials','raw-materials/prices','inventory','invoices','purchases','formula-lab']) {
  await page.goto(`/detergents/${route}`,{waitUntil:'domcontentloaded'});
  const bar=page.locator('[role="tablist"]:visible').first();await expect(bar).toBeVisible();
  const assertOrder=async()=>{
   await expect.poll(()=>bar.evaluate(el=>{const header=Array.from(document.querySelectorAll('.page-header')).find(h=>(h as HTMLElement).offsetHeight>0);return !!header && el.getBoundingClientRect().top>=header.getBoundingClientRect().bottom-1;})).toBe(true);
  };
  await assertOrder();
  if(['raw-materials','raw-materials/prices'].includes(route)) {
   const next=bar.getByRole('tab',{name:route.endsWith('prices')?'المواد الخام':'أسعار الخامات',exact:true});await next.click();await expect(next).toHaveAttribute('aria-selected','true');await assertOrder();
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 }
});
