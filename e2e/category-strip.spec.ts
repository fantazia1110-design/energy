import { expect, test } from '@playwright/test';
for(const width of [320,390,1440]) {
  test(`category filters share one scrollable row at ${width}px`,async({page})=>{
    await page.setViewportSize({width,height:1000});
    for(const route of ['/perfumes/products','/detergents/products','/perfumes/formulas']) {
      await page.goto(route,{waitUntil:'domcontentloaded'});
      if(route.endsWith('/formulas') && !await page.locator('.category-strip').count()) await page.getByRole('button',{name:'فلترة',exact:true}).click();
      const strip=page.locator('[data-category-template="standard"]');
      await expect(strip).toBeVisible();
      const rail=strip.locator('.category-strip-rail');
      const options=strip.locator('.category-strip-option');
      await expect.poll(() => options.count()).toBeGreaterThan(1);
      for (const image of await options.locator('img').all()) {
        await expect(image).toHaveAttribute('src', /category-filters|uploads|images/);
        await expect.poll(() => image.evaluate(el => (el as HTMLImageElement).complete && (el as HTMLImageElement).naturalWidth > 0)).toBe(true);
      }
      const boxes=await options.evaluateAll(els=>els.map(el=>el.getBoundingClientRect().top));
      expect(Math.max(...boxes)-Math.min(...boxes)).toBeLessThan(2);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
      await options.nth(1).click();
      await expect(options.nth(1)).toHaveAttribute('aria-pressed','true');
      await expect(options.first()).toHaveAttribute('aria-pressed','false');
      if(await rail.evaluate(el=>el.scrollWidth>el.clientWidth)) {
        const initial=await rail.evaluate(el=>el.scrollLeft);
        await strip.getByRole('button',{name:'تمرير الأقسام لليسار'}).click();
        await expect.poll(()=>rail.evaluate(el=>el.scrollLeft)).not.toBe(initial);
      }
      await options.first().focus();
      await page.keyboard.press('Enter');
      await expect(options.first()).toHaveAttribute('aria-pressed','true');
      if(width===390 && route==='/perfumes/products') await strip.screenshot({path:'.cache/browser/category-strip-preview.png'});
    }
  });
}
