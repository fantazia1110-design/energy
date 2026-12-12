import {expect,test} from '@playwright/test';
for(const width of [390,1440]) test(`form and page icon contract at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:1000});
 for(const route of ['products','packaging','suppliers','raw-materials','formulas','formula-lab','suppliers/new','raw-materials/new','products/new','expenses/new']) {
  await page.goto(`/detergents/${route}`,{waitUntil:'domcontentloaded'});
  const icons=page.locator(':is(.page-header-icon,.form-card-head-icon):visible');
  await expect(icons.first()).toBeVisible();
  for(const icon of await icons.all()) {
   await expect(icon.locator('svg').first()).toHaveCSS('color','rgb(255, 255, 255)');
   expect(await icon.evaluate(el=>getComputedStyle(el).backgroundImage)).toContain('linear-gradient');
   await expect(icon).toHaveCSS('border-radius','12px');
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 }
});
for(const width of [390,1440]) test(`modal close inherits form color at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:1000});
 await page.goto('/detergents/formula-lab');
 await page.getByRole('button',{name:'اختيار تركيبة جاهزة',exact:true}).click();
 const modal=page.locator('.formula-ready-picker');
 const close=modal.getByRole('button',{name:'إغلاق',exact:true});
 await expect(close).toHaveCSS('background-color','rgb(255, 255, 255)');
 const colors=await modal.evaluate(el=>{
  const probe=document.createElement('span');probe.style.color='var(--sc)';el.append(probe);const expected=getComputedStyle(probe).color;probe.remove();
  return{expected,actual:getComputedStyle(el.querySelector('.modal-close svg')!).stroke,icon:getComputedStyle(el.querySelector('.form-card-head-icon svg')!).color};
 });
 expect(colors.actual).toBe(colors.expected);expect(colors.icon).toBe('rgb(255, 255, 255)');
 if(width===390) await modal.locator('.modal-header').screenshot({path:'.cache/browser/header-color-preview.png'});
 await close.click();await expect(modal).toHaveCount(0);
});
for(const width of [390,1440]) test(`packaging detail header uses its own form color at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:1000});
 await page.goto('/detergents/packaging');
 await page.locator('.bravo-pkg-card[data-detail-surface]').first().focus();
 await page.keyboard.press('Enter');
 const modal=page.getByRole('dialog',{name:'تفاصيل العبوة'});
 await expect(modal).toBeVisible();
 const colors=await modal.evaluate(el=>{
  const probe=document.createElement('span');probe.style.color='var(--sc)';el.append(probe);const expected=getComputedStyle(probe).color;probe.remove();
  return{expected,actual:getComputedStyle(el.querySelector('.modal-close svg')!).stroke,icon:getComputedStyle(el.querySelector('.form-card-head-icon svg')!).color,bg:getComputedStyle(el.querySelector('.form-card-head-icon')!).backgroundImage};
 });
 expect(colors.actual).toBe(colors.expected);expect(colors.icon).toBe('rgb(255, 255, 255)');expect(colors.bg).toContain('linear-gradient');
 if(width===1440) await modal.locator('.modal-header').screenshot({path:'.cache/browser/packaging-header-preview.png'});
 await modal.locator('.modal-header').getByRole('button',{name:'إغلاق',exact:true}).click();
 await expect(modal).toHaveCount(0);
});
