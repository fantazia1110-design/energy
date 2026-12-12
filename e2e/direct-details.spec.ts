import {expect,test} from '@playwright/test';
for(const width of [390,1440]) {
 test(`cards open details without view buttons at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:1000});
  for(const route of ['products','suppliers','packaging','raw-materials']) {
   await page.goto(`/detergents/${route}`,{waitUntil:'domcontentloaded'});
   const toggle=page.getByRole('button',{name:'شبكة',exact:true});if(await toggle.count()) await toggle.click();
   const card=page.locator('[data-detail-surface="true"]:visible').first();
   await expect(card).toBeVisible();
   await expect(page.getByRole('button',{name:'عرض',exact:true})).toHaveCount(0);
   await expect(page.getByRole('link',{name:'عرض',exact:true})).toHaveCount(0);
   await card.click({position:{x:5,y:5}});
   const modal=page.getByRole('dialog');await expect(modal).toBeVisible();
   await modal.locator('.modal-header .modal-close').click();
   await expect(modal).toHaveCount(0);
   await card.focus();await page.keyboard.press('Enter');
   await expect(modal).toBeVisible();
   await modal.locator('.modal-header .modal-close').click();
   // Edit remains a separate control: focusing it must not open details.
   const edit=card.getByRole('link',{name:'تعديل',exact:true});
   if(await edit.count()) {await edit.first().focus();await expect(modal).toHaveCount(0);}
  }
 });
 test(`table rows open details and keep other actions independent at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:1000});
  for(const route of ['products','suppliers','packaging','raw-materials']) {
   await page.goto(`/detergents/${route}`,{waitUntil:'domcontentloaded'});
   const toggle=page.getByRole('button',{name:'جدول',exact:true});if(await toggle.count()) await toggle.click();
   const row=page.locator('tbody tr[data-detail-surface="true"]:visible').first();
   await expect(row).toBeVisible();
   await expect(page.getByRole('button',{name:'عرض',exact:true})).toHaveCount(0);
   await row.locator('td').nth(1).click();
   const modal=page.getByRole('dialog');await expect(modal).toBeVisible();
   await modal.locator('.modal-header .modal-close').click();
   await row.focus();await page.keyboard.press('Space');await expect(modal).toBeVisible();
   await modal.locator('.modal-header .modal-close').click();
  }
 });
}
for(const route of ['formulas','invoices','production','customers']) test(`${route} rows navigate directly to detail pages`,async({page})=>{
 await page.setViewportSize({width:1440,height:1000});
 await page.goto(`/detergents/${route}`,{waitUntil:'domcontentloaded'});
 const toggle=page.getByRole('button',{name:'جدول',exact:true});if(await toggle.count()) await toggle.click();
 const row=page.locator('tbody tr[data-detail-surface="true"]:visible').first();
 await expect(row).toBeVisible();
 await expect(page.getByRole('button',{name:'عرض',exact:true})).toHaveCount(0);
 await expect(page.getByRole('link',{name:'عرض',exact:true})).toHaveCount(0);
 await row.focus();await page.keyboard.press('Enter');
 await expect(page).toHaveURL(new RegExp(`/detergents/${route}/[^/?]+$`));
});
