import {expect,test} from '@playwright/test';
for(const width of [390,1440]) test(`reference action skin across pages and forms at ${width}px`,async({page})=>{
 test.setTimeout(120000);await page.setViewportSize({width,height:1000});
 for(const route of ['customers','products','suppliers/new','raw-materials/new','formula-lab','packaging']) {
  await page.goto(`/detergents/${route}`,{waitUntil:'domcontentloaded'});
  await expect(page.locator('.page-header')).toBeVisible();
  const buttons=page.locator(':is(.btn,.hdr-action-btn,.form-card-action):not(.rm-action-btn):not([data-table-action]):not(.modal-close):visible');
  expect(await buttons.count()).toBeGreaterThan(0);
  for(const button of (await buttons.all()).slice(0,5)) {
   await expect(button).toHaveCSS('border-radius','10px');
   await expect(button).toHaveCSS('color','rgb(255, 255, 255)');
   await expect(button).toHaveCSS('background-image','none');
   expect(await button.evaluate(el=>getComputedStyle(el).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)');
   const icon=button.locator('svg').first();
   if(await icon.count()) {const wrapper=button.locator('.hdr-solid-icon,.hdr-mini-icon').first();if(await wrapper.count()) {await expect(wrapper).toHaveCSS('border-radius','50%');await expect(wrapper).toHaveCSS('background-color','rgb(255, 255, 255)');}else{await expect(icon).toHaveCSS('border-radius','50%');await expect(icon).toHaveCSS('background-color','rgb(255, 255, 255)');}}
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  if(route==='formula-lab' && width===1440) await page.locator('.page-header-actions').screenshot({path:'.cache/browser/reference-buttons-preview.png'});
 }
});
test('table template remains square while guide and modal actions use reference skin',async({page})=>{
 await page.goto('/detergents/customers');
 const row=page.locator('tbody tr[data-detail-surface]').first();await expect(row).toBeVisible();
 await expect(row.locator('.customer-action').first()).toHaveCSS('border-radius','6px');
 await expect(row.locator('.customer-action').first()).toHaveCSS('width','48px');
 await page.goto('/detergents/formula-lab');
 await page.getByRole('button',{name:'اختيار تركيبة جاهزة',exact:true}).click();
 const modal=page.locator('.formula-ready-picker');
 const button=modal.locator('.frp-card-footer button').first();await expect(button).toHaveCSS('border-radius','10px');
 await expect(modal.locator('.modal-close')).toHaveCSS('background-color','rgb(255, 255, 255)');
 await modal.locator('.modal-close').click();await expect(modal).toHaveCount(0);
 const guide=page.locator('.lab-guide-control button:visible').first();await guide.click();await expect(guide).toContainText('إخفاء الشرح');
});
