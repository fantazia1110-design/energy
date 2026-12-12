import { expect,test } from '@playwright/test';
for(const width of [390,1440]) test(`shared modal close is legible and functional at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:1000});
  await page.goto('/detergents/formula-lab');
  await page.getByRole('button',{name:'اختيار تركيبة جاهزة',exact:true}).click();
  const modal=page.locator('.formula-ready-picker');
  const close=modal.getByRole('button',{name:'إغلاق',exact:true});
  await expect(close).toHaveCSS('background-color','rgb(255, 255, 255)');
  await expect(close.locator('svg')).toHaveCSS('stroke','rgb(217, 119, 6)');
  await expect(close).toHaveCSS('opacity','1');
  await close.click();
  await expect(modal).toHaveCount(0);
});
