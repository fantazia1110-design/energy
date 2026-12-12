import {expect,test} from '@playwright/test';
for(const width of [390,1440]) test(`grid/table use reference buttons at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:1000});await page.goto('/detergents/products');
 const group=page.getByRole('group',{name:'شكل العرض'});await expect(group).toBeVisible();
 const grid=group.getByRole('button',{name:'شبكة',exact:true});const table=group.getByRole('button',{name:'جدول',exact:true});
 await expect(grid).toHaveCSS('border-radius','10px');await expect(table).toHaveCSS('border-radius','10px');
 expect(await grid.locator('svg').evaluate(el=>getComputedStyle(el).filter)).toContain('drop-shadow');
 await table.click();await expect(table).toHaveAttribute('aria-pressed','true');await expect(grid).toHaveAttribute('aria-pressed','false');
 expect(await table.evaluate(el=>getComputedStyle(el).backgroundColor)).not.toBe(await grid.evaluate(el=>getComputedStyle(el).backgroundColor));
 await expect(page.locator('table').first()).toBeVisible();
 await grid.click();await expect(grid).toHaveAttribute('aria-pressed','true');await expect(table).toHaveAttribute('aria-pressed','false');
 await expect(page.locator('.bravo-pc-card').first()).toBeVisible();
 if(width===1440){await page.mouse.move(0,0);await group.screenshot({path:'.cache/browser/view-mode-buttons.png'});}
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
