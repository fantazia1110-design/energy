import { expect, test } from '@playwright/test';
for (const width of [320,390,1440]) {
  test(`headers share one skin and colored typography at ${width}px`,async({page})=>{
    await page.setViewportSize({width,height:1000});
    let reference: unknown;
    for(const route of ['purchases','suppliers','inventory','formula-lab']) {
      await page.goto(`/detergents/${route}`,{waitUntil:'domcontentloaded'});
      const header=page.locator('.page-header:visible').first();
      await expect(header).toBeVisible();
      await expect(header).toHaveAttribute('data-header-template','standard');
      const skin=await header.evaluate(el=>{const title=getComputedStyle(el.querySelector('.page-title')!);const subtitle=getComputedStyle(el.querySelector('.page-subtitle')!);const icon=getComputedStyle(el.querySelector('.page-header-icon')!);return{radius:getComputedStyle(el).borderRadius,padding:getComputedStyle(el).padding,titleSize:title.fontSize,subtitleSize:subtitle.fontSize,iconWidth:icon.width};});
      reference ??=skin;expect(skin).toEqual(reference);
      const colors=await header.evaluate(el=>({title:getComputedStyle(el.querySelector('.page-title')!).color,subtitle:getComputedStyle(el.querySelector('.page-subtitle')!).color,border:getComputedStyle(el).borderInlineStartColor}));
      expect(colors.title).toBe(colors.border);expect(colors.subtitle).toBe(colors.border);
      await expect(header).toHaveCSS('background-image','none');
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
    }
  });
}
