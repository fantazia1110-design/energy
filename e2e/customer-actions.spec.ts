import {expect,test} from '@playwright/test';
for(const width of [390,1440]) test(`customer actions use semantic colors and safe confirmation at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:1000});
 let deletes=0;
 await page.route('**/api/customers/*',async route=>{
  if(route.request().method()==='DELETE') {deletes++;await route.fulfill({json:{success:true}});} else await route.continue();
 });
 await page.goto('/perfumes/customers');
 const row=page.locator('tbody tr[data-detail-surface]').first();await expect(row).toBeVisible();
 const gradients=await row.locator('.customer-action').evaluateAll(els=>els.map(el=>getComputedStyle(el).backgroundImage));
 expect(gradients).toHaveLength(4);expect(new Set(gradients).size).toBe(4);
 const count=await page.locator('tbody tr[data-detail-surface]').count();
 const name=await row.locator('td[data-column-key="name"]').innerText();
 await row.locator('.customer-action--delete').click();
 const dialog=page.getByRole('dialog');await expect(dialog).toBeVisible();expect(deletes).toBe(0);
 await dialog.getByRole('button',{name:'الرجوع',exact:true}).click();await expect(dialog).toHaveCount(0);expect(deletes).toBe(0);
 if(width===1440) await page.locator('table').screenshot({path:'.cache/browser/customer-actions-preview.png'});
 await row.locator('.customer-action--delete').click();
 await dialog.getByRole('button',{name:'تأكيد حذف العميل',exact:true}).click();
 await expect(dialog).toHaveCount(0);expect(deletes).toBe(1);
 await expect(page.locator('tbody tr[data-detail-surface]')).toHaveCount(count-1);
 expect(await page.locator('tbody').innerText()).not.toContain(name);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
test('failed customer deletion does not hide the row or claim success',async({page})=>{
 await page.route('**/api/customers/*',async route=>{if(route.request().method()==='DELETE') await route.fulfill({status:409,json:{success:false,error:'لا يمكن إلغاء تفعيل العميل'}});else await route.continue();});
 await page.goto('/perfumes/customers');
 const row=page.locator('tbody tr[data-detail-surface]').first();await expect(row).toBeVisible();
 const count=await page.locator('tbody tr[data-detail-surface]').count();
 await row.locator('.customer-action--delete').click();
 await page.getByRole('dialog').getByRole('button',{name:'تأكيد حذف العميل',exact:true}).click();
 await expect(page.getByText('لا يمكن إلغاء تفعيل العميل',{exact:true})).toBeVisible();
 await expect(page.locator('tbody tr[data-detail-surface]')).toHaveCount(count);
 await expect(page.getByRole('dialog')).toBeVisible();
});
