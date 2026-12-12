import {expect,test} from '@playwright/test';
const id='fa2e6485-fd7f-46eb-8079-f178b7a97ce0';
for(const width of [390,1440]) test(`production order ratios, stock and packaging at ${width}`,async({page})=>{
 await page.setViewportSize({width,height:1000});
 await page.route('**/api/**',route=>['GET','HEAD','OPTIONS'].includes(route.request().method()) || route.request().url().endsWith('/production-batches/preview') ? route.continue():route.abort());
 await page.goto(`/perfumes/production/${id}`);
 await expect(page.getByRole('table',{name:'احتياجات أمر التصنيع'})).toBeVisible();
 const table=page.getByRole('table',{name:'احتياجات أمر التصنيع'});
 await expect(table.locator('tbody tr')).toHaveCount(3);
 await expect(page.locator('.factory-program-stats .bravo-stat-card')).toHaveCount(3);
 await expect(page.locator('.factory-program-stats')).toContainText('كمية المنتج');
 await expect(table).toContainText('60.000٪');
 const initial=await table.locator('tbody tr').first().locator('td').nth(2).innerText();
 const quantity=page.locator('#plan-quantity');await quantity.fill('170');
 await expect.poll(async()=>await table.locator('tbody tr').first().locator('td').nth(2).innerText()).not.toBe(initial);
 const doubled=await table.locator('tbody tr').first().locator('td').nth(2).innerText();
 const num=(v:string)=>Number(v.split('\n')[0].replaceAll(',',''));
 expect(num(doubled)).toBeCloseTo(num(initial)*2,3);
 await expect(table).toContainText('60.000٪');
 await quantity.fill('85000');
 await expect(page.getByRole('button',{name:'بيان النواقص (3)'})).toBeEnabled();
 await page.getByRole('button',{name:'بيان النواقص (3)'}).click();
 const dialog=page.getByRole('dialog');await expect(dialog.getByRole('table')).toBeVisible();
 await expect(dialog.getByRole('link',{name:'طباعة البيان'})).toHaveAttribute('href',/quantity=85000(?:\.0+)?&kind=raw_material/);
 await page.keyboard.press('Escape');
 await page.getByText('٢ · التعبئة والتغليف',{exact:true}).click();
 await expect(table.locator('tbody tr')).toHaveCount(2);
 await expect(page.getByRole('button',{name:'بيان النواقص (2)'})).toBeEnabled();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await quantity.fill('0');
 await expect(page.getByText('أدخل كمية أكبر من صفر لعرض الاحتياجات.')).toBeVisible();
 await quantity.fill('85');
 await expect(table).toBeVisible();
 await page.screenshot({path:`.cache/browser/production-workflow-${width}.png`});
});
test('edit order separates formula and packaging and shows printable shortage preview',async({page})=>{
 await page.route('**/api/**',route=>['GET','HEAD','OPTIONS'].includes(route.request().method()) || route.request().url().endsWith('/production-batches/preview') ? route.continue():route.abort());
 await page.goto(`/perfumes/production/${id}/edit`);
 await page.getByRole('tab',{name:/الخامات والتغليف/}).click();
 await expect(page.getByRole('table',{name:'بيان الخامات',exact:true})).toBeVisible();
 await expect(page.getByRole('table',{name:'بيان العبوات',exact:true})).toHaveCount(0);
 await page.getByText('٢ · التعبئة والتغليف',{exact:true}).click();
 await expect(page.getByRole('table',{name:'بيان العبوات',exact:true})).toBeVisible();
 await page.getByRole('button',{name:/بيان النواقص/}).click();
 await expect(page.getByRole('dialog').getByRole('button',{name:'طباعة بيان النواقص'})).toBeVisible();
 const popupPromise=page.waitForEvent('popup');
 await page.getByRole('dialog').getByRole('button',{name:'طباعة بيان النواقص'}).click();
 const popup=await popupPromise;await expect(popup.locator('h1')).toContainText('بيان نواقص طلبية التصنيع');await popup.close();
});

test('shortage print uses preview quantity and selected phase',async({page})=>{
 await page.goto(`/print/production-shortage/${id}?quantity=85000&kind=packaging`);
 await expect(page.locator('body')).toContainText('بخاخ عطر');
 await expect(page.locator('body')).not.toContainText('ألدهايدات');
});

test('factory stages use program typography and truthful operation state',async({page})=>{
 await page.route('**/api/**',route=>['GET','HEAD','OPTIONS'].includes(route.request().method())?route.continue():route.abort());
 await page.route(`**/api/production-batches/${id}`,async route=>{
   if(route.request().method()!=='GET') return route.abort();
   const response=await route.fetch();const json=await response.json();
   await route.fulfill({response,json:{...json,data:{...json.data,status:'awaiting_stock'}}});
 });
 await page.goto(`/perfumes/production/${id}`);
 await expect(page.getByRole('table',{name:'احتياجات أمر التصنيع'})).toBeVisible();
 await expect(page.locator('.factory-step')).toHaveCount(4);
 const typography=await page.locator('.prod-item-name').first().evaluate(el=>({font:getComputedStyle(el).fontFamily,size:parseFloat(getComputedStyle(el).fontSize),weight:Number(getComputedStyle(el).fontWeight)}));
 expect(typography.size).toBeGreaterThanOrEqual(15);expect(typography.weight).toBeGreaterThanOrEqual(700);
 await page.locator('.factory-step').nth(2).click();
 await expect(page.locator('.factory-operation h3')).toHaveText('الخامات جاهزة لبدء التصنيع');
 await expect(page.locator('.factory-machine')).not.toHaveClass(/is-running/);
 await page.locator('.factory-step').nth(1).click();
 await expect(page.locator('.factory-step').nth(1)).toHaveAttribute('aria-current','step');
 await page.locator('.factory-step').nth(3).click();
 await page.getByRole('button',{name:'فتح لوحة التنفيذ والجودة'}).click();
 await expect(page.locator('#factory-execution')).toHaveAttribute('open','');
});

test('colored stage gradients and motion preferences',async({page})=>{
 await page.goto(`/perfumes/production/${id}`);
 await expect(page.locator('.factory-step')).toHaveCount(4);
 const backgrounds=await page.locator('.factory-step').evaluateAll(els=>els.map(el=>getComputedStyle(el).backgroundImage));
 expect(backgrounds.every(background=>background.includes('linear-gradient'))).toBe(true);
 const cards=await page.locator('.factory-step').evaluateAll(els=>els.map(el=>({state:el.getAttribute('data-state'),background:getComputedStyle(el).backgroundImage})));
 for(const card of cards) for(const other of cards) if(card.state===other.state) expect(card.background).toBe(other.background);
 expect(await page.locator('.factory-step-icon b').first().evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(18);
 await page.emulateMedia({reducedMotion:'reduce'});
 expect(await page.locator('.factory-step.is-active').evaluate(el=>getComputedStyle(el,'::after').animationName)).toBe('none');
});


test('packaging shortages block start without responsibility bypass',async({page})=>{
 let sent:Record<string,unknown>|undefined;
 await page.route('**/api/**',route=>['GET','HEAD','OPTIONS'].includes(route.request().method())?route.continue():route.abort());
 await page.route(`**/api/production-batches/${id}/availability?*`,async route=>{
  const response=await route.fetch();const json=await response.json();
  const requirements=json.data.requirements.map((line:Record<string,unknown>)=>line.kind==='packaging'?{...line,available:'0',sufficient:false}:line);
  await route.fulfill({response,json:{...json,data:{...json.data,requirements,shortages:requirements.filter((line:Record<string,unknown>)=>line.kind==='packaging')}}});
 });
 await page.route(`**/api/production-batches/${id}`,async route=>{
  if(route.request().method()==='PUT'){sent=route.request().postDataJSON();return route.fulfill({json:{success:false,error:'اختبار دون تعديل المخزون'}});}
  const response=await route.fetch();const json=await response.json();await route.fulfill({response,json:{...json,data:{...json.data,status:'awaiting_stock'}}});
 });
 await page.goto(`/perfumes/production/${id}`);
 await expect(page.getByRole('table',{name:'احتياجات أمر التصنيع'})).toBeVisible();
 await page.locator('.factory-step').nth(2).click();
 await expect(page.locator('.factory-operation').getByRole('button',{name:'بدء التصنيع (حجز)'})).toBeDisabled();
 await page.locator('.factory-step').nth(1).click();
 await expect(page.locator('.factory-step').nth(1)).toHaveAttribute('data-state','shortage');
 await expect(page.locator('.factory-package-option')).toHaveCount(2);
 await expect(page.locator('.factory-package-option .prod-item-name').first()).not.toBeEmpty();
 await expect(page.getByRole('checkbox',{name:/أقر على مسؤوليتي/})).toHaveCount(0);
 await expect(page.getByRole('alert').filter({hasText:'لا يمكن بدء التصنيع قبل تسجيل رصيد'})).toBeVisible();
 await page.locator('.factory-step').nth(2).click();
 await expect(page.locator('.factory-operation').getByRole('button',{name:'بدء التصنيع (حجز)'})).toBeDisabled();
 expect(sent).toBeUndefined();
});

test('power console percentage follows milestones, not navigation',async({page})=>{
 let status='awaiting_stock';
 await page.route('**/api/**',route=>['GET','HEAD','OPTIONS'].includes(route.request().method())?route.continue():route.abort());
 await page.route(`**/api/production-batches/${id}`,async route=>{
  const response=await route.fetch();const json=await response.json();await route.fulfill({response,json:{...json,data:{...json.data,status}}});
 });
 await page.route(`**/api/production-batches/${id}/availability?*`,async route=>{
  const response=await route.fetch();const json=await response.json();await route.fulfill({response,json:{...json,data:{...json.data,requirements:json.data.requirements.map((line:Record<string,unknown>)=>({...line,available:'100000',sufficient:true})),shortages:[]}}});
 });
 for(const [state,percentage] of [['awaiting_stock','50'],['in_progress','75'],['completed','100'],['cancelled','0']]) {
  status=state;await page.goto(`/perfumes/production/${id}`);
  await expect(page.getByRole('progressbar',{name:'تقدم جاهزية وتنفيذ الإنتاج'})).toHaveAttribute('aria-valuenow',percentage);
  await expect(page.locator('.factory-power-meter strong')).toContainText(percentage);
  await expect(page.locator('.factory-guidance')).toContainText('المعاينة ليست حفظًا للأمر');
  await page.locator('.factory-step').nth(1).click();
  await expect(page.getByRole('progressbar',{name:'تقدم جاهزية وتنفيذ الإنتاج'})).toHaveAttribute('aria-valuenow',percentage);
 }
});

test('single merged console contains progress and four interactive stages',async({page})=>{
 await page.goto(`/perfumes/production/${id}`);
 const consolePanel=page.getByRole('region',{name:'لوحة تقدم مسار الإنتاج'});
 await expect(consolePanel.getByRole('progressbar')).toBeVisible();
 await expect(consolePanel.locator('.factory-step')).toHaveCount(4);
 await expect(page.locator('.factory-power-milestones')).toHaveCount(0);
 await expect(page.locator('.factory-steps')).toHaveCount(1);
 const card=consolePanel.locator('.factory-step').first();
 await card.hover();
 await expect.poll(()=>card.evaluate(el=>getComputedStyle(el).transform)).not.toBe('none');
 await expect(card.locator('.factory-step-contribution')).toContainText('٢٥٪');
 await page.emulateMedia({reducedMotion:'reduce'});
 await expect.poll(()=>card.evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
});

test('shared form motion is triggered from body across forms',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'});
 for(const route of [`/perfumes/production/${id}/edit`,'/perfumes/raw-materials/new']){
  await page.goto(route);
  const card=page.locator('.bravo-form-surface:has(> .form-card-head)').first();
  await expect(card).toBeVisible();
  await card.locator(':scope > .card-body').hover({position:{x:12,y:12}});
  await expect.poll(()=>card.locator(':scope > .form-card-head').evaluate(el=>getComputedStyle(el,'::after').animationName)).toBe('bravo-form-surface-shine');
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect.poll(()=>card.locator(':scope > .form-card-head').evaluate(el=>getComputedStyle(el,'::after').animationName)).toBe('none');
  await page.emulateMedia({reducedMotion:'no-preference'});
 }
});

for(const width of [390,1440]) test(`manufacturing sibling actions have equal geometry at ${width}`,async({page})=>{
 await page.setViewportSize({width,height:1000});
 await page.route(`**/api/production-batches/${id}`,async route=>{
  if(route.request().method()!=='GET')return route.abort();
  const response=await route.fetch();const json=await response.json();await route.fulfill({response,json:{...json,data:{...json.data,status:'in_progress'}}});
 });
 await page.goto(`/perfumes/production/${id}`);
 await page.locator('.factory-step').nth(2).click();
 const actions=page.locator('.factory-operation-actions > button');await expect(actions).toHaveCount(2);
 const rects=await actions.evaluateAll(els=>els.map(el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);return {width:r.width,height:r.height,radius:s.borderRadius,icon:!!el.querySelector('svg')};}));
 expect(Math.abs(rects[0].width-rects[1].width)).toBeLessThan(1);expect(rects[0].height).toBeCloseTo(76,2);expect(rects[1].height).toBeCloseTo(76,2);expect(rects[0].radius).toBe(rects[1].radius);expect(rects.every(rect=>rect.icon)).toBe(true);
});


test('finish manufacturing opens explicit quantity and quality review without a write',async({page})=>{
 let writes=0;
 await page.route('**/api/**',route=>{if(!['GET','HEAD','OPTIONS'].includes(route.request().method())){writes++;return route.abort();}return route.continue();});
 await page.route(`**/api/production-batches/${id}`,async route=>{const response=await route.fetch();const json=await response.json();await route.fulfill({response,json:{...json,data:{...json.data,status:'in_progress'}}});});
 await page.goto(`/perfumes/production/${id}`);await page.locator('.factory-step').nth(2).click();
 await page.getByRole('button',{name:/مراجعة وإتمام التصنيع/}).click();
 await expect(page.locator('#factory-execution')).toHaveAttribute('open','');
 await expect(page.locator('#actualQuantity')).toBeFocused();
 await expect(page.locator('.factory-review-help')).toContainText('فتح هذه اللوحة وحده لا ينهي التصنيع');
 expect(writes).toBe(0);
});

for(const width of [390,1440]) test(`execution review separates save from explicit completion at ${width}`,async({page})=>{
 await page.setViewportSize({width,height:1000});
 const writes:Record<string,unknown>[]=[];
 await page.route('**/api/**',route=>['GET','HEAD','OPTIONS'].includes(route.request().method())?route.continue():route.abort());
 await page.route(`**/api/production-batches/${id}`,async route=>{
  if(route.request().method()==='PUT'){writes.push(route.request().postDataJSON());return route.fulfill({json:{success:false,error:'اختبار فقط دون حفظ'}});}
  const response=await route.fetch();const json=await response.json();await route.fulfill({response,json:{...json,data:{...json.data,status:'in_progress',qualityNotes:''}}});
 });
 await page.goto(`/perfumes/production/${id}`);await page.locator('.factory-step').nth(3).click();await page.getByRole('button',{name:'فتح لوحة التنفيذ والجودة'}).click();
 await expect(page.locator('.execution-sections > .execution-card')).toHaveCount(4);
 if(width===1440) {const tops=await page.locator('.execution-sections > .execution-card').evaluateAll(els=>els.map(el=>el.getBoundingClientRect().top));expect(Math.abs(tops[0]-tops[1])).toBeLessThan(1);}
 const costGeometry=await page.locator('.execution-workspace .measure-field').evaluateAll(els=>els.map(el=>{
  const input=el.querySelector('input')!,badge=el.querySelector('.currency-badge')!,r=el.getBoundingClientRect(),i=input.getBoundingClientRect(),b=badge.getBoundingClientRect();
  return {width:i.width,contained:b.left>=r.left&&b.right<=r.right&&b.top>=r.top&&b.bottom<=r.bottom,aligned:Math.abs((i.top+i.height/2)-(b.top+b.height/2))<2,unclipped:input.scrollWidth<=input.clientWidth+1};
 }));expect(costGeometry).toHaveLength(6);for(const cost of costGeometry){expect(cost.width).toBeGreaterThan(100);expect(cost.contained).toBe(true);expect(cost.aligned).toBe(true);expect(cost.unclipped).toBe(true);}
 const complete=page.getByRole('button',{name:'اعتماد وإتمام التصنيع',exact:true});await expect(complete).toBeDisabled();
 await page.locator('#qualityNotes').fill('تم فحص الدفعة واعتماد الجودة');await expect(complete).toBeEnabled();
 await page.getByRole('button',{name:'حفظ بيانات التنفيذ',exact:true}).click();
 await expect.poll(()=>writes.length).toBe(1);expect(writes[0].status).toBeUndefined();expect(writes[0].action).toBeUndefined();
 expect(writes[0].qualityNotes).toBe('تم فحص الدفعة واعتماد الجودة');
 await complete.click();await expect(page.getByText('إتمام التصنيع واستهلاك المواد؟',{exact:true})).toBeVisible();
 expect(writes).toHaveLength(1);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.screenshot({path:'.cache/browser/execution-review-rebuilt.png'});
});


test('bulk manufacturing unit preview converts litres and millilitres consistently',async({request})=>{
 const batch=(await (await request.get(`/api/production-batches/${id}`)).json()).data;
 const units=(await (await request.get('/api/units')).json()).data;
 const litre=units.find((unit:{symbol:string})=>unit.symbol==='لتر'),ml=units.find((unit:{symbol:string})=>unit.symbol==='مل');
 const preview=async(quantity:string,unitId:string)=>{
  const response=await request.post('/api/production-batches/preview',{data:{productId:batch.productId,plannedQuantity:quantity,quantityUnitId:unitId}});expect(response.ok()).toBe(true);return (await response.json()).data;
 };
 const litres=await preview('10',litre.id),millilitres=await preview('10000',ml.id),twice=await preview('20',litre.id);
 expect(Number(litres.batchQuantity)).toBe(10);expect(litres.plannedQuantity).toBe(millilitres.plannedQuantity);
 expect(litres.requirements.map((line:{requiredQty:string})=>line.requiredQty)).toEqual(millilitres.requirements.map((line:{requiredQty:string})=>line.requiredQty));
 expect(Number(twice.totalCost)).toBeCloseTo(Number(litres.totalCost)*2,2);
 expect(litres.requestedProduction.unitId).toBe(litre.id);
 const kg=units.find((unit:{symbol:string})=>unit.symbol==='كجم');
 const kilograms=await preview('85',kg.id);
 for(const line of kilograms.requirements.filter((line:{kind:string})=>line.kind==='packaging')) expect(Number.isInteger(Number(line.requiredQty))).toBe(true);

 const invalid=await request.post('/api/production-batches/preview',{data:{productId:batch.productId,plannedQuantity:'10',quantityUnitId:units.find((unit:{type:string})=>unit.type==='piece').id}});
 expect(invalid.status()).toBe(400);
});

test('unit selection and operating costs are included in edit payload without real save',async({page})=>{
 let sent:Record<string,unknown>|undefined;
 await page.route('**/api/**',route=>['GET','HEAD','OPTIONS'].includes(route.request().method())||route.request().url().endsWith('/production-batches/preview')?route.continue():route.abort());
 await page.route(`**/api/production-batches/${id}`,async route=>{
  if(route.request().method()==='PUT'){sent=route.request().postDataJSON();return route.fulfill({json:{success:false,error:'اختبار دون حفظ'}});}
  const response=await route.fetch();const json=await response.json();await route.fulfill({response,json:{...json,data:{...json.data,status:'planned',reservationStatus:'none'}}});
 });
 await page.route('**/api/production-batches/preview',async route=>{const response=await route.fetch();const json=await response.json();await route.fulfill({response,json:{...json,data:{...json.data,shortages:[]}}});});
 await page.goto(`/perfumes/production/${id}/edit`);
 await page.getByRole('button',{name:'وحدة كمية التصنيع',exact:true}).click();
 await page.getByRole('option',{name:'لتر',exact:true}).click();
 await page.locator('#plannedQuantity').fill('10');
 await expect(page.getByText(/حجم الخلطة: 10/)).toBeVisible();
 await page.getByRole('tab',{name:/التسعير والربح/}).click();
 for(const key of ['laborCost','electricityCost','waterCost','transportCost','overheadCost','otherCosts']) await page.locator(`#production-${key}`).fill('0');
 await page.locator('#production-laborCost').fill('100');
 await page.locator('#production-electricityCost').fill('50');
 const summary=page.locator('.production-cost-summary');await expect(summary).toContainText('التشغيل');
 await expect(summary.locator('> div').nth(2)).toContainText('150');
 const submit=page.locator('button[type="submit"]').last();await submit.click();
 await expect.poll(()=>sent?.quantityUnitId).toBeTruthy();expect(sent?.plannedQuantity).toBe('10');expect(sent?.operatingCosts).toMatchObject({laborCost:'100',electricityCost:'50'});
});

for(const width of [390,1200,1440]) test(`quantity controls and statistics never overlap at ${width}`,async({page})=>{
 await page.setViewportSize({width,height:1000});await page.goto(`/perfumes/production/${id}`);
 const controls=page.locator('.production-quantity-fields'),stats=page.locator('.factory-program-stats');
 await expect(controls).toBeVisible();await expect(stats.locator('.bravo-stat-card')).toHaveCount(3);
 await expect.poll(async()=>{
  const c=await controls.boundingBox(),s=await stats.boundingBox();return !!c&&!!s&&s.y>=c.y+c.height;
 }).toBe(true);
 const layout=await stats.evaluate(el=>{const r=el.getBoundingClientRect();return Array.from(el.children).every(child=>{const c=child.getBoundingClientRect();return c.left>=r.left-1&&c.right<=r.right+1;});});expect(layout).toBe(true);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
});

for(const width of [390,1200,1440]) test(`shared field rows align across forms at ${width}`,async({page})=>{
 await page.setViewportSize({width,height:1000});
 for(const route of [`/perfumes/production/${id}`,`/perfumes/production/${id}/edit`,'/perfumes/raw-materials/new']) {
  await page.goto(route);await expect(page.locator('[data-field-layout="row"]').first()).toBeVisible();
  const margins=await page.locator('[data-field-layout="row"] > .input-group').evaluateAll(els=>els.filter(el=>(el as HTMLElement).offsetHeight>0).map(el=>parseFloat(getComputedStyle(el).marginBlockStart)));
  expect(margins.length).toBeGreaterThan(0);expect(margins.every(margin=>margin===0)).toBe(true);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  if(route===`/perfumes/production/${id}` && width>600) {
   const tops=await page.locator('.production-quantity-fields > .input-group').evaluateAll(els=>els.map(el=>el.getBoundingClientRect().top));expect(Math.abs(tops[0]-tops[1])).toBeLessThan(1);
  }
 }
});
test('shared field alignment tracks custom row/stack layout changes',async({page})=>{
 await page.goto(`/perfumes/production/${id}`);
 const container=page.locator('.production-quantity-fields');await expect(container).toHaveAttribute('data-field-layout','row');
 await container.evaluate(el=>{(el as HTMLElement).style.display='flex';(el as HTMLElement).style.flexDirection='column';});
 await expect(container).toHaveAttribute('data-field-layout','stack');
 expect(await container.locator(':scope > .input-group').nth(1).evaluate(el=>parseFloat(getComputedStyle(el).marginBlockStart))).toBeGreaterThan(0);
 await container.evaluate(el=>{(el as HTMLElement).style.display='grid';});
 await expect(container).toHaveAttribute('data-field-layout','row');
 expect(await container.locator(':scope > .input-group').nth(1).evaluate(el=>parseFloat(getComputedStyle(el).marginBlockStart))).toBe(0);
});


test('statistics follow selected quantity unit and execution costs stay on saved order',async({page})=>{
 await page.route('**/api/**',route=>['GET','HEAD','OPTIONS'].includes(route.request().method())?route.continue():route.abort());
 await page.goto(`/perfumes/production/${id}`);
 await page.locator('.factory-step').nth(3).click();await page.getByRole('button',{name:'فتح لوحة التنفيذ والجودة'}).click();
 const savedCost=page.locator('.execution-cost-card .production-cost-summary');await expect(savedCost).toBeVisible();const original=await savedCost.innerText();
 const cards=page.locator('.factory-program-stats .bravo-stat-card');
 for(const symbol of ['لتر','كجم','مل']) {
  await page.getByRole('button',{name:'وحدة كمية التصنيع',exact:true}).click();await page.getByRole('option',{name:symbol,exact:true}).click();
  await page.locator('#plan-quantity').fill('10');
  await expect(cards.first().locator('.bravo-stat-card-value')).toHaveText('10');
  await expect(cards.first().locator('.bravo-stat-card-subtitle')).toHaveText(symbol);
  for(const card of await cards.all()) {
   const centered=await card.locator('.bravo-stat-card-subtitle').evaluate(el=>{const style=getComputedStyle(el);return style.textAlign==='center'&&style.justifyContent==='center';});expect(centered).toBe(true);
  }
  await expect(cards.nth(2).locator('.bravo-stat-card-subtitle')).not.toContainText('.0000');
  await expect(cards.nth(1)).toContainText(symbol);await expect(cards.nth(2)).toContainText('قطعة مطلوبة إجمالًا');
  await expect(page.locator('.factory-stat-context')).toContainText(symbol);
  expect(await savedCost.innerText()).toBe(original);
 }
});

test('order piece size is explicit, yields whole pieces and exposes unpacked remainder',async({request})=>{
 const batch=(await (await request.get(`/api/production-batches/${id}`)).json()).data;
 const units=(await (await request.get('/api/units')).json()).data;
 const litre=units.find((u:{symbol:string})=>u.symbol==='لتر'),ml=units.find((u:{symbol:string})=>u.symbol==='مل');
 const preview=async(size:string)=>request.post('/api/production-batches/preview',{data:{productId:batch.productId,plannedQuantity:'10',quantityUnitId:litre.id,pieceSize:size,pieceUnitId:ml.id}});
 const a=await preview('500');expect(a.ok()).toBe(true);const plan=(await a.json()).data;
 expect(Number(plan.plannedQuantity)).toBe(20);expect(Number(plan.batchQuantity)).toBe(10);expect(plan.pieceSpec.unitId).toBe(ml.id);expect(Number(plan.remainder.quantity)).toBe(0);
 const b=await preview('300');expect(b.ok()).toBe(true);const remainder=(await b.json()).data;expect(Number(remainder.plannedQuantity)).toBe(33);expect(Number(remainder.remainder.quantity)).toBe(100);
 expect((await preview('0')).status()).toBe(400);
 const missing=await request.post('/api/production-batches/preview',{data:{productId:batch.productId,plannedQuantity:'10',quantityUnitId:litre.id,pieceSize:'500'}});expect(missing.status()).toBe(400);
});

test('new order opens without invented order quantity or piece size',async({page})=>{
 await page.route('**/api/**',route=>['GET','HEAD','OPTIONS'].includes(route.request().method())?route.continue():route.abort());
 await page.goto('/perfumes/production/new');
 await expect(page.locator('#plannedQuantity')).toHaveValue('');
 await expect(page.locator('#piece-size')).toHaveValue('');
 await expect(page.getByRole('button',{name:'وحدة كمية التصنيع',exact:true})).toContainText('اختر الوحدة');
 await expect(page.getByRole('button',{name:'وحدة وزن / حجم القطعة',exact:true})).toContainText('اختر الوحدة');
});

test('saved operating formula tab reads server recipes and exposes operating breakdown',async({page})=>{
 await page.route('**/api/**',route=>['GET','HEAD','OPTIONS'].includes(route.request().method())?route.continue():route.abort());
 await page.route('**/api/formula-pricing?*',route=>route.fulfill({json:{success:true,data:[{id:'test-only',name:'تركيبة اختبار معزولة',section:'perfumes',ingredients:[],pricing:{labor:100,electricity:50,water:20,transport:10,overhead:5,other:2}}]}}));
 await page.goto('/perfumes/formula-lab');
 await page.getByRole('tab',{name:'التركيبات بالتشغيل',exact:true}).click();
 const table=page.getByRole('table',{name:'التركيبات المحفوظة بالتشغيل'});await expect(table).toBeVisible();
 await expect(table).toContainText('تركيبة اختبار معزولة');await expect(table).toContainText('العمالة');await expect(table).toContainText('المياه');await expect(table).toContainText('المصاريف العامة');
});

for(const width of [390,1440])test(`production list exposes recipe-first workflow without changing orders at ${width}`,async({page})=>{
 await page.setViewportSize({width,height:1100});
 await page.route('**/api/**',route=>['GET','HEAD','OPTIONS'].includes(route.request().method())?route.continue():route.abort());
 await page.goto('/perfumes/production');
 await expect(page.getByRole('region',{name:'بدء طلبية التصنيع'})).toHaveCount(0);
 await expect(page.getByRole('button',{name:'ابدأ التصنيع — اختر تركيبة',exact:true})).toBeVisible();
 await expect(page.locator('.production-entry-steps')).toHaveCount(0);
 await expect(page.getByText('أنت تحدد حجم الطلبية… والنسب تحسب الباقي',{exact:true})).toHaveCount(0);
 await expect(page.locator('.production-table thead th')).toHaveCount(5);
 await expect(page.locator('.production-table thead')).toContainText('الكمية المخططة');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.screenshot({path:`.cache/browser/production-entry-list-${width}.png`,fullPage:false});
});

test('start manufacturing picks a ready recipe from either source without leaving manufacturing',async({page})=>{
 await page.route('**/api/**',route=>['GET','HEAD','OPTIONS'].includes(route.request().method())?route.continue():route.abort());
 await page.route('**/api/formulas?*',route=>route.fulfill({json:{success:true,data:[{id:'11111111-1111-4111-8111-111111111111',name:{ar:'تركيبة اختبار بالنسب'},code:'TEST-RECIPE'}]}}));
 await page.route('**/api/formula-pricing?*',route=>route.fulfill({json:{success:true,data:[{id:'22222222-2222-4222-8222-222222222222',name:'تركيبة اختبار بالتشغيل',code:'TEST-COST'}]}}));
 await page.goto('/perfumes/production');
 await page.getByRole('button',{name:'ابدأ التصنيع — اختر تركيبة',exact:true}).click();
 const modal=page.getByRole('dialog');await expect(modal).toBeVisible();await expect(page).toHaveURL(/\/perfumes\/production$/);
 await expect(modal.getByRole('button',{name:/تركيبة اختبار بالنسب/})).toBeVisible();
 await modal.getByRole('tab',{name:'من التكلفة والتسعير — بالتشغيل',exact:true}).click();
 await modal.getByRole('button',{name:/تركيبة اختبار بالتشغيل/}).click();
 await expect(page).toHaveURL(/\/production\/new\?formulaId=22222222-2222-4222-8222-222222222222&source=pricing/);
 await expect(page.locator('#plannedQuantity')).toHaveValue('');await expect(page.locator('#piece-size')).toHaveValue('');
 await page.getByRole('button',{name:'اختيار من التركيبات أو التكلفة والتسعير',exact:true}).click();
 await expect(page.getByRole('dialog')).toBeVisible();await expect(page).toHaveURL(/\/production\/new/);
});
