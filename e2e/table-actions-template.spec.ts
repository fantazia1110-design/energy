import {expect,test} from '@playwright/test';
import {tableActionKind} from '../src/design/primitives/table/actionKinds';

test('row action roles resolve centrally',()=>{
 for(const [label,kind] of [['كشف الحساب','info'],['طباعة','info'],['تحميل PDF','info'],['دفعة','success'],['بدء التصنيع','success'],['تعديل','edit'],['حذف','danger'],['إلغاء الطلب','danger']]) expect(tableActionKind(label)).toBe(kind);
});
for(const width of [320,390,1440]) test(`table actions use shared geometry and semantic colors at ${width}px`,async({page})=>{
 test.setTimeout(150000);
 await page.setViewportSize({width,height:1000});
 for(const route of ['customers','products','suppliers','packaging','raw-materials','invoices','production','purchases','formulas']) {
  await page.goto(`/detergents/${route}`,{waitUntil:'domcontentloaded'});
  const toggle=page.getByRole('button',{name:'جدول',exact:true});if(await toggle.count()) await toggle.click();
  const actions=page.locator('table .rm-action-btn:visible');await expect(actions.first()).toBeVisible();
  for(const action of (await actions.all()).slice(0,5)) {
   await expect(action).toHaveCSS('width','48px');await expect(action).toHaveCSS('height','48px');
   await expect(action).toHaveCSS('border-radius','6px');await expect(action).toHaveCSS('flex-direction','column');
   await expect(action).toHaveCSS('color','rgb(255, 255, 255)');
   expect(await action.evaluate(el=>getComputedStyle(el).backgroundImage)).toContain('linear-gradient');
  }
  for(const [selector,color] of [["[title='تعديل']",'217, 119, 6'],["[title*='حذف']",'220, 38, 38'],["[title*='دفعة']",'22, 163, 74'],["[title*='طباعة']",'37, 99, 235'],["[title*='كشف']",'37, 99, 235']]) {
   const action=page.locator(`table .rm-action-btn${selector}:visible`).first();
   if(await action.count()) expect(await action.evaluate(el=>getComputedStyle(el).backgroundImage)).toContain(color);
  }
  const rowActions=actions.first().locator('..');
  const tops=await rowActions.locator('.rm-action-btn').evaluateAll(els=>els.map(el=>el.getBoundingClientRect().top));
  if(tops.length>1) expect(Math.max(...tops)-Math.min(...tops)).toBeLessThan(2);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  if(route==='customers' && width===1440) await page.locator('table .rm-action-btn').first().locator('..').screenshot({path:'.cache/browser/unified-table-actions.png'});
 }
});
