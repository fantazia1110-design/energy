import {expect,test} from '@playwright/test';
for(const width of [390,1440]) test(`manufacturing ledger readable and navigable at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:1000});
 await page.route('**/api/**',route=>['GET','HEAD','OPTIONS'].includes(route.request().method())?route.continue():route.abort());
 await page.goto('/perfumes/production');
 const rows=page.locator('.production-table tbody tr[data-detail-surface]');
 await expect(rows.first()).toBeVisible();const count=await rows.count();expect(count).toBeGreaterThan(0);
 await expect(page.locator('.production-table thead th')).toHaveCount(5);
 await expect(page.locator('.production-table')).not.toContainText('إصدار التركيبة');
 await expect(page.locator('.production-table')).not.toContainText('بدون فاقد مسجل');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 const measure=rows.first().locator('.prod-measure').first();
 await expect.poll(()=>measure.evaluate(el=>{const p=el.getBoundingClientRect(),b=el.querySelector('.unit-badge')!.getBoundingClientRect(),v=el.querySelector('strong')!.getBoundingClientRect();return b.left>=p.left-3&&b.right<=p.right+3&&b.top>=v.bottom-1;})).toBe(true);
 const code=(await rows.first().locator('.prod-batch-code').innerText()).trim();
 const search=page.locator('input[placeholder*="البحث"]').first();await search.fill(code);await expect(rows).toHaveCount(1);await search.fill('no-match-production-test');await expect(rows).toHaveCount(0);await search.fill('');await expect(rows).toHaveCount(count);
 await page.getByRole('button',{name:'فلترة',exact:true}).click();await expect(page.getByText('إعادة تعيين',{exact:true})).toBeVisible();
 await page.getByText('إعادة تعيين',{exact:true}).click();await expect(rows).toHaveCount(count);
 await rows.first().locator('.prod-batch-code').click();await expect(page).toHaveURL(/\/perfumes\/production\/[^/]+$/);
});
