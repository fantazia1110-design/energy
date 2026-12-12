import {expect,test} from '@playwright/test';
const id='54f374db-b480-4743-80f5-4d38929c5dd0';
const material={id,code:'RM-QA-001',name:{ar:'خامة اختبار الأسعار'},currentPrice:'25',currentQuantity:'10',reservedQuantity:'0',minStock:'1',unitSymbol:'كجم',unitType:'weight',priceHistory:[]};
for(const width of [390,1440]) test(`prices tab shows the list, not an unnamed material at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:1000});
 const endpoints:string[]=[];
 await page.route('**/api/raw-materials?*',route=>route.fulfill({json:{success:true,data:[material]}}));
 await page.route(`**/api/raw-materials/${id}`,route=>route.fulfill({json:{success:true,data:material}}));
 page.on('request',r=>{if(r.url().includes('/api/raw-materials')) endpoints.push(r.url());});
 await page.goto('/detergents/raw-materials');await page.getByRole('tab',{name:'أسعار الخامات',exact:true}).click();
 await expect(page.getByRole('heading',{name:'أسعار المواد الخام',exact:true})).toBeVisible();
 await expect(page.locator('.page-header-icon')).toBeVisible();
 await expect(page.getByText('سجل أسعار:',{exact:true})).toHaveCount(0);
 const search=page.getByRole('textbox',{name:'ابحث بالاسم أو الكود...'});await search.fill('NOT-EXIST');
 await expect(page.getByText('لا توجد مواد خام مسجلة',{exact:true})).toBeVisible();await search.fill('RM-QA');
 const row=page.locator('tbody tr[data-detail-surface]').first();await expect(row).toBeVisible();
 if(width===1440) await page.locator('main').screenshot({path:'.cache/browser/raw-prices-list-fixed.png'});
 await row.locator('td').first().click();await expect(page).toHaveURL(new RegExp(`${id}/prices$`));
 await expect(page.getByRole('heading',{name:'سجل أسعار: خامة اختبار الأسعار',exact:true})).toBeVisible();
 await expect(page.getByText('كود: RM-QA-001',{exact:true})).toBeVisible();
 await expect(page.getByRole('heading',{name:'لا يوجد سجل أسعار لهذه المادة بعد'})).toBeVisible();
 expect(endpoints.some(url=>/raw-materials\/(undefined|null)(?:\?|$)/.test(url))).toBe(false);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});
test('failed price save stays open; successful server-confirmed save adds history (mocked only)',async({page})=>{
 let posts=0;let shouldFail=true;
 await page.route(`**/api/raw-materials/${id}`,route=>route.fulfill({json:{success:true,data:material}}));
 await page.route(`**/api/raw-materials/${id}/prices`,async route=>{
  if(route.request().method()!=='POST') return route.fulfill({json:{success:true,data:[]}});
  posts++;const body=route.request().postDataJSON();
  await route.fulfill(shouldFail?{status:500,json:{success:false,error:'تعذر حفظ السعر التجريبي'}}:{json:{success:true,data:{...body,id:'mock-price',createdAt:new Date().toISOString()}}});
 });
 await page.goto(`/detergents/raw-materials/${id}/prices`);
 await page.getByRole('button',{name:'إضافة سعر',exact:true}).click();
 const dialog=page.getByRole('dialog',{name:'إضافة سعر جديد'});
 await dialog.getByPlaceholder('0.00').fill('0');await dialog.getByRole('button',{name:'حفظ السعر',exact:true}).click();expect(posts).toBe(0);
 await dialog.getByPlaceholder('0.00').fill('27.5');await dialog.getByRole('button',{name:'حفظ السعر',exact:true}).click();
 await expect(page.getByText('تعذر حفظ السعر التجريبي',{exact:true})).toBeVisible();await expect(dialog).toBeVisible();
 await expect(page.getByText('أحدث سعر',{exact:true})).toHaveCount(0);
 shouldFail=false;await dialog.getByRole('button',{name:'حفظ السعر',exact:true}).click();
 await expect(dialog).toHaveCount(0);await expect(page.getByText('أحدث سعر',{exact:true})).toBeVisible();expect(posts).toBe(2);
});
test('missing material shows an error, never an empty name or add-price control',async({page})=>{
 await page.route(`**/api/raw-materials/${id}`,route=>route.fulfill({status:404,json:{success:false}}));
 await page.goto(`/detergents/raw-materials/${id}/prices`);await expect(page.getByRole('heading',{name:'المادة الخام غير موجودة',exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'إضافة سعر',exact:true})).toHaveCount(0);
});
