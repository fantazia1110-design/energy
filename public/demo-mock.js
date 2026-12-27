/* DEMO MODE: بيانات تجريبية في المتصفح فقط — مفيش سيرفر ولا داتابيز. التعديلات بتعيش في الذاكرة لحد ما الصفحة تتحدث. */
(function(){
var POSSHIFT=null,POSHIST=[];var of=window.fetch;var SEC=['detergents'];var seq=1;var ACCMODE=(function(){try{return localStorage.getItem('bravo_demo_accounting_mode')==='simple'?'simple':'full'}catch(e){return 'full'}})();var ACCBAL={ar:8450,ap:6120};
function uid(){return '00000000-0000-4000-8000-'+('000000000000'+(seq++)).slice(-12)}
function J(o,s){return new Response(JSON.stringify(o),{status:s||200,headers:{'Content-Type':'application/json'}})}
function iso(d){return new Date(Date.now()-d*864e5).toISOString()}
var NAMES_C=['شركة النور للتجارة','مصنع الأمل','سوبر ماركت السلام','صيدلية الشفاء','محلات الفجر','مؤسسة البركة','مغسلة الياسمين','أحمد محمد علي','منى حسن','مطعم الواحة','فندق النيل','شركة دلتا'];
var NAMES_S=['الشركة المصرية للكيماويات','مصنع العبوات الحديثة','المتحدة للخامات','النصر للتوريدات','العربية للعطور الخام','دلتا بلاستيك','مؤسسة الصفا','الأهرام للتغليف'];
var NAMES_M=['صودا كاوية','سلفونيك','SLES 70%','بيتايين','ملح صناعي','جلسرين','عطر ليمون','عطر لافندر','ملون أزرق','ملون أخضر','مثبت','مادة حافظة','كحول إيثيلي','زيت جوز الهند','حمض ستريك','ماء مقطر','مكثف','معطر خام','كلور مركز','مضاد رغوة'];
var NAMES_P=['منظف أرضيات 1 لتر','صابون سائل 500 مل','سائل أطباق ليمون','مطهر لافندر 2 لتر','منعم أقمشة','مزيل دهون','كلور 4 لتر','شامبو سيارات','سائل غسيل أوتوماتيك','معطر جو','جل استحمام','كريم أيدي','عطر رجالي 100 مل','عطر نسائي 50 مل','ملمع زجاج'];
var PN={};var MN={};
var D={units:[],categories:[],warehouses:[],customers:[],suppliers:[],'raw-materials':[],products:[],invoices:[],expenses:[],currencies:[]};
[['كيلوجرام','kg','weight',1],['جرام','g','weight',0.001],['لتر','L','volume',1],['مللتر','ml','volume',0.001],['قطعة','pcs','count',1]].forEach(function(u,i){D.units.push({id:uid(),name:{ar:u[0]},symbol:u[1],type:u[2],baseUnit:null,conversionFactor:String(u[3]),isBase:u[3]===1,createdAt:iso(100)})});
SEC.forEach(function(s){['خامات أساسية','عبوات','منتجات نهائية','مصروفات تشغيل'].forEach(function(n,i){D.categories.push({id:uid(),parentId:null,name:{ar:n},description:{},type:['raw_material','packaging','product','expense'][i],section:s,icon:'📦',color:'#6d28d9',sortOrder:i,isActive:true,createdAt:iso(90)})});
 D.warehouses.push({id:uid(),code:'WH-'+s.slice(0,3),name:{ar:'المخزن الرئيسي'},type:'main',section:s,address:'القاهرة',manager:'مدير المخزن',phone:'01000000000',notes:'',isDefault:true,isActive:true,createdAt:iso(80)});
 NAMES_C.forEach(function(n,i){D.customers.push({id:uid(),section:s,code:'C-'+(i+1),name:{ar:n},phone:'010'+(10000000+i*1234567),email:'c'+i+'@demo.test',address:'القاهرة - مدينة نصر',creditLimit:String(5000+i*1000),balance:String(i*350),totalPurchases:String(i*4200),totalPayments:String(i*3800),notes:'',emoji:'🏢',images:[],isActive:true,createdAt:iso(60-i),updatedAt:iso(5)})});
 NAMES_S.forEach(function(n,i){D.suppliers.push({id:uid(),section:s,code:'S-'+(i+1),name:{ar:n},contactPerson:'مسؤول '+(i+1),phone:'011'+(10000000+i*7654321),email:'s'+i+'@demo.test',address:'العاشر من رمضان',notes:'',emoji:'🏭',images:[],supplierType:'raw',balance:String(i*900),isActive:true,createdAt:iso(70-i),updatedAt:iso(5),materialsCount:3,materialsValue:12000,matsCount:3})});
 var su=D.suppliers.filter(function(x){return x.section===s}),un=D.units[0].id,ca=D.categories.filter(function(x){return x.section===s});
 (MN[s]||NAMES_M).forEach(function(n,i){D.raw_ok=1;D['raw-materials'].push({id:uid(),section:s,code:'RM-'+(i+1),name:{ar:n},scientificName:'',inciName:'',categoryId:ca[0].id,supplierId:su[i%su.length].id,unitId:un,function:{},description:{},usages:[],currentPrice:String(20+i*3.5),avgCost:String(20+i*3.2),currentQuantity:String(100+i*40),reservedQuantity:'0',minStock:'50',maxStock:'1000',density:'1',barcode:'',storageConditions:'',safetyInstructions:'',warnings:'',emoji:'🧪',images:[],documents:[],substitutes:[],isActive:true,sortOrder:i,createdAt:iso(50-i),updatedAt:iso(3),categoryName:{ar:'خامات أساسية'},supplierName:{ar:su[i%su.length].name.ar},unitSymbol:'kg'})});
 (PN[s]||NAMES_P).forEach(function(n,i){D.products.push({id:uid(),section:s,code:'P-'+(i+1),sku:'SKU'+(100+i),name:{ar:n},categoryId:ca[2].id,productType:'manufactured',barcode:'62'+(1000000000+i),unitId:D.units[4].id,purchasePrice:String(15+i*2),productionCost:String(18+i*2),wholesalePrice:String(28+i*3),retailPrice:String(35+i*3),currentQuantity:String(i%4===0?3:40+i*6),reservedQuantity:'0',minStock:'10',emoji:'🧴',images:[],isActive:true,createdAt:iso(40-i),categoryName:{ar:'منتجات نهائية'}})});
 var cu=D.customers.filter(function(x){return x.section===s});
 for(var k=0;k<14;k++){var t=800+k*215.5,st=['paid','partially_paid','confirmed','draft'][k%4];D.invoices.push({id:uid(),invoiceNumber:'INV-'+s.slice(0,1).toUpperCase()+(1001+k),section:s,customerId:cu[k%cu.length].id,invoiceDate:iso(k*2),dueDate:iso(k*2-14),subtotal:String(t),discountAmount:'0',taxAmount:String(t*0.14),total:String(t*1.14),paidAmount:String(st==='paid'?t*1.14:st==='partially_paid'?t*0.5:0),remainingAmount:String(st==='paid'?0:st==='partially_paid'?t*0.64:t*1.14),costTotal:String(t*0.6),profit:String(t*0.4),returnAmount:'0',paymentMethod:['cash','bank_transfer','credit'][k%3],status:st,createdAt:iso(k*2),customerName:cu[k%cu.length].name})}
 for(var e=0;e<10;e++){D.expenses.push({id:uid(),section:s,categoryId:ca[3].id,amount:String(150+e*95),expenseDate:iso(e*3),description:['كهرباء','إيجار','نقل','صيانة','رواتب'][e%5],referenceNumber:'EX-'+(e+1),paymentMethod:'cash',attachments:[],createdAt:iso(e*3),categoryName:{ar:'مصروفات تشغيل'}})}
});
// Sample formulas are explicitly fictional and never become manufacturing recipes.
D.formulas=[];
SEC.forEach(function(section){
  D.products.filter(function(p){return p.section===section}).forEach(function(p,i){
    D.formulas.push({id:'frm-'+String(D.formulas.length+1).padStart(3,'0'),section:section,code:'DEMO-F-'+(i+1),name:{ar:'تركيبة تجريبية - '+p.name.ar},categoryName:p.categoryName,status:'draft',baseBatchSize:'100',unitSymbol:'kg',currentVersion:1,ingredientsCount:0,createdAt:iso(i),isActive:true});
  });
});

/* مكونات وخطوات للتركيبات التجريبية — بدونها ترفض hydrateOneFromDb إدراجها في المخزن */
D.formulas.forEach(function(f){
  var mats=D['raw-materials'].filter(function(x){return x.section===f.section}).slice(0,3);
  var qs=[38,27,12],ps=[22,34,18];
  f.ingredients=mats.map(function(m2,j){return {id:'ing-'+f.id+'-'+j,rawMaterialId:m2.id,materialName:m2.name,unitSymbol:'kg',quantity:qs[j]||10,percentage:qs[j]||10,materialPrice:ps[j]||20,notes:''}});
  f.steps=[{id:'st1',stepNumber:1,title:{ar:'التحضير والخلط'},description:{ar:'تُخلط المكونات تدريجياً مع التقليب المستمر حتى التجانس التام.'},duration:15,temperature:25},{id:'st2',stepNumber:2,title:{ar:'المعاينة والتعبئة'},description:{ar:'تُعاين اللزوجة وقيمة الـpH ثم تُعبّأ في العبوات النهائية.'},duration:10,temperature:25}];
  f.ingredientsCount=f.ingredients.length;
  f.products=[f.name];
});
[['EGP','جنيه مصري','ج.م',1],['USD','دولار أمريكي','$',50],['SAR','ريال سعودي','ر.س',13.3],['EUR','يورو','€',54]].forEach(function(c,i){D.currencies.push({id:uid(),code:c[0],name:c[1],symbol:c[2],rate:String(c[3]),isBase:i===0,isActive:true,sortOrder:i})});

/* DEMO-LESSONS: دروس أكاديمية تجريبية (نفس معرّفات demoParams) */
D.lessons=[
 {id:'demo-1',title:{ar:'صناعة سائل غسيل الأطباق من الصفر'},introduction:{ar:'نتعلم خطوة بخطوة تركيبة سائل أطباق اقتصادية ثابتة الرغوة ومناسبة للأسواق.'},materialsDescription:{ar:'سلفونيك 70% — صودا كاوية — بيتاين — جلسرين — ماء منزوع الأملاح — عطر ليمون.'},manufacturingSteps:{ar:'١) ذوّب الصودا في الماء بحذر. ٢) أضف السلفونيك ببطء مع التقليب. ٣) أضف البيتاين والجلسرين. ٤) اترك الخليط يرتاح ٢٤ ساعة ثم عاين اللزوجة والـpH.'},commonMistakes:{ar:'إضافة الصودا للماء الساخن جداً، أو عدم ترك وقت التعادل الكامل قبل التعبئة.'},safetyInstructions:{ar:'ارتدِ قفازات ونظارة عند التعامل مع الصودا الكاوية، وأضف الصودا إلى الماء لا العكس.'},tips:{ar:'اللزوجة الجيدة تأتي من نسبة الملح المدروسة — جرّب على عينة صغيرة أولاً.'},targetPh:'7.0 – 7.5',temperature:'25°C',mixingTime:'15 دقيقة',videoUrl:'',categoryId:'cat-basics',categoryName:{ar:'أساسيات المنظفات'},isFree:true,isPublished:true,sortOrder:1,createdAt:iso(30),updatedAt:iso(2)},
 {id:'demo-2',title:{ar:'الصابون السائل الشفاف: سرّ الشفافية'},introduction:{ar:'لماذا يبقى الصابون الشفاف صافياً؟ فهم دور الجلسرين والكحول في منع التعكّر.'},materialsDescription:{ar:'زيت جوز الهند — صودا كاوية — جلسرين — سكر — ماء مقطر.'},manufacturingSteps:{ar:'١) تحضير محلول الصودا. ٢) إضافة الزيوت على درجة حرارة مضبوطة. ٣) إضافة الجلسرين تدريجياً. ٤) الصبّ في قوالب والانتظار حتى التصلّب الكامل.'},commonMistakes:{ar:'التقليب العنيف الذي يدخل فقاعات هواء، أو استعمال ماء عادي غني بالأملاح.'},safetyInstructions:{ar:'التفاعل طارد للحرارة — حضّر محلول الصودا في مكان جيد التهوية.'},tips:{ar:'الشفافية تتحسن مع نقاء الماء وغياب الشوائب المعدنية.'},targetPh:'9 – 10',temperature:'40°C',mixingTime:'10 دقائق',videoUrl:'',categoryId:'cat-soap',categoryName:{ar:'الصابون'},isFree:false,isPublished:true,sortOrder:2,createdAt:iso(20),updatedAt:iso(1)},
 {id:'demo-3',title:{ar:'ضبط الـpH والثباتية في التركيبات'},introduction:{ar:'قياس الـpH بدقة وأسباب انحرافه مع الوقت وكيفية تثبيته بمخازن حاجزة (buffers).'},materialsDescription:{ar:'شرائط/جهاز قياس pH — سترات الصوديوم — حمض الستريك — عينات من التركيبة.'},manufacturingSteps:{ar:'١) عاين الـpH بعد التعادل الكامل. ٢) اضبط بحمض الستريك أو الصودا المخففة قطرة قطرة. ٣) أعد القياس بعد ٤٨ ساعة للتأكد من الثبات.'},commonMistakes:{ar:'الضبط قبل اكتمال التفاعل، فينحرف الـpH لاحقاً داخل العبوة.'},safetyInstructions:{ar:'جرّب الضبط على عينة مخبرية صغيرة قبل التشغيل الكامل.'},tips:{ar:'سجّل كل تعديل — سجلّ الضبط هو مرجعك عند أي انحراف لاحق.'},targetPh:'حسب المنتج',temperature:'25°C',mixingTime:'قياس متكرر',videoUrl:'',categoryId:'cat-basics',categoryName:{ar:'أساسيات المنظفات'},isFree:true,isPublished:true,sortOrder:3,createdAt:iso(12),updatedAt:iso(0)}
];
function page(arr,q){var lim=Number(q.get('limit')||50),pg=Number(q.get('page')||1);var sec=q.get('section');var rows=arr.filter(function(r){return !sec||!r.section||r.section===sec});var s=(q.get('search')||'').trim();if(s)rows=rows.filter(function(r){return JSON.stringify(r).indexOf(s)>-1});var tot=rows.length;return {success:true,data:rows.slice((pg-1)*lim,pg*lim),pagination:{page:pg,limit:lim,total:tot,totalPages:Math.ceil(tot/lim)}}}
['detergents'].forEach(function(s2){D.warehouses.push({id:uid(),code:'WH-2'+s2.slice(0,2),name:{ar:'مخزن التعبئة والتغليف'},type:'branch',section:s2,address:'الجيزة',manager:'أحمد',phone:'01000000001',notes:'',isDefault:false,isActive:true,createdAt:iso(60)})});
(function(){var b=D.invoices.filter(function(r){return r.status==='partially_paid'})[0];if(b){var c=JSON.parse(JSON.stringify(b));c.id='demo-partial';c.items=c.items||[];D.invoices.push(c)}})();
/* DEMO-PRODUCTION: دفعات تصنيع تجريبية لكل قسم */
D['production-batches']=[];
SEC.forEach(function(sp){
  var pr=D.products.filter(function(x){return x.section===sp});
  var st=['planned','in_progress','completed','completed','planned','cancelled'];
  for(var i=0;i<6;i++){
    var q=100+i*50, cost=1200+i*400;
    D['production-batches'].push({id:uid(),batchNumber:'PB-'+sp.slice(0,1).toUpperCase()+(101+i),section:sp,
      productName:(pr[i%pr.length]&&pr[i%pr.length].name)||{ar:'منتج'},formulaVersion:'v1',
      plannedQuantity:String(q),actualQuantity:i>1?String(q-5):null,unit:'كجم',wastage:i>1?'2':'0',
      status:st[i],plannedStartDate:iso(20-i*3),actualStartDate:i>0?iso(19-i*3):null,actualEndDate:i>1?iso(18-i*3):null,
      totalCost:String(cost),costPerUnit:String(Math.round(cost/q)),assignedTo:'أحمد',createdAt:iso(20-i*3)});
  }
});
/* DEMO-DERIVED: قوايم مشتقة محتاجة في صفحات التفاصيل */
D.invoices.forEach(function(i,ix){
  if(!i.items||!i.items.length){
    var pool=D.products.filter(function(x){return x.section===i.section});
    i.items=[0,1].map(function(j){var pr2=pool[(ix+j)%Math.max(1,pool.length)];var qty2=2+j,price2=Number((pr2&&pr2.retailPrice)||50);return {id:'it-'+i.id+'-'+j,productId:pr2?pr2.id:null,productName:pr2?pr2.name:{ar:'منتج'},quantity:qty2,unitPrice:price2,discount:0,total:qty2*price2}});
  }
  i.payments = i.payments || [];
});
D.customers.forEach(function(c){
  c.invoices = D.invoices.filter(function(i){return i.customerId===c.id});
  c.payments = [];
});
D.debts=D.customers.map(function(c,ci){
  var invs=c.invoices||[];
  var tot=invs.reduce(function(s2,i){return s2+(Number(i.total)||Number(i.grandTotal)||Number(i.subtotal)||0)},0);
  var rem=invs.reduce(function(s2,i){var t2=Number(i.total)||Number(i.grandTotal)||Number(i.subtotal)||0;var pd=Number(i.paidAmount)||Number(i.paid)||0;return s2+Math.max(0,t2-pd)},0);
  return {id:c.id,section:c.section,customer:(c.name&&c.name.ar)||'عميل',phone:c.phone||'',totalDebt:tot,remainingDebt:rem,oldestInvoice:invs.length?(invs[invs.length-1].invoiceDate||''):'' ,invoicesCount:invs.length,creditLimit:Number(c.creditLimit)||5000,status:ci%4===0&&rem>0?'warning':'normal'};
});
D['raw-materials'].forEach(function(m){ m.relatedFormulas = m.relatedFormulas || []; });
D.products.forEach(function(pr){ pr.relatedFormulas = pr.relatedFormulas || []; });
window.__DEMO=D;
window.fetch=function(i,o){var u=typeof i==='string'?i:(i&&i.url)||'';var p=u.replace(location.origin,'');
if(p.indexOf('/api/')>-1){var m=((o&&o.method)||(i&&i.method)||'GET').toUpperCase();var url=new URL(p,location.origin);var path=url.pathname.replace(/^.*\/api\//,'').replace(/\/$/,'');var parts=path.split('/');var res=parts[0];
// Static preview is read-only: never claim that a write has been persisted.
if(m!=='GET' && m!=='HEAD' && path!=='auth/logout')return Promise.resolve(J({success:false,error:'المعاينة الثابتة للعرض فقط ولا تحفظ البيانات'},503));
if(path==='auth/logout')return Promise.resolve(J({success:true}));
// Match the no-session preview: avoid showing a live notification control.
if(path==='auth/session')return Promise.resolve(J({success:false,error:'لا توجد جلسة'},401));
if(path==='notifications')return Promise.resolve(J({success:true,data:[{id:'ntf-1',kind:'low_stock',title:'مخزون منخفض',body:'صودا كاوية وصلت إلى حد الطلب',href:'/detergents/raw-materials'},{id:'ntf-2',kind:'overdue_debt',title:'دين متأخر',body:'يوجد عميل لديه رصيد مستحق متأخر',href:'/detergents/debts'}]}));
if(path==='auth/csrf')return Promise.resolve(J({success:true,data:{csrfToken:'demo-csrf-token'}}));
if(path.indexOf('auth/can')===0)return Promise.resolve(J({allowed:true,status:200}));
if(path.indexOf('auth/')===0)return Promise.resolve(J({user:{id:1,name:'معاينة',role:(function(){try{return new URLSearchParams(location.search).get('demoRole')||sessionStorage.getItem('bravo_demo_role')||'admin'}catch(e){return 'admin'}})()},authenticated:true,allowed:true}));
/* DEMO-POS: وردية الكاشير حيّة داخل الجلسة (فتح/إغلاق/إحصائيات) */
function posStats(){return POSSHIFT?{salesTotal:POSSHIFT.salesTotal,invoicesCount:POSSHIFT.invoicesCount,expectedCash:(Number(POSSHIFT.openingCash)||0)+POSSHIFT.cashSales,creditTotal:POSSHIFT.creditTotal,returnsTotal:0}:null}
if(path.indexOf('pos/shifts')===0){
  if(m==='GET')return Promise.resolve(J({success:true,data:{shift:POSSHIFT,stats:posStats(),history:POSHIST}}));
  var pb={};try{pb=JSON.parse(o.body)}catch(e){}
  if(pb.action==='open'){POSSHIFT={id:'shift-demo-1',section:pb.section||null,openingCash:String(pb.openingCash||0),cashSales:0,creditTotal:0,salesTotal:0,invoicesCount:0,openedAt:new Date().toISOString(),status:'open',notes:pb.notes||''};return Promise.resolve(J({success:true,data:{shift:POSSHIFT,stats:posStats()}}))}
  if(pb.action==='close'){var cc=Number(pb.countedCash||0);var exp=(POSSHIFT?Number(POSSHIFT.openingCash)||0:0)+(POSSHIFT?POSSHIFT.cashSales:0);var cl={id:POSSHIFT?POSSHIFT.id:'shift-demo-1',openingCash:String(POSSHIFT?POSSHIFT.openingCash:0),countedCash:String(cc),expectedCash:String(exp),difference:String(cc-exp),closedAt:new Date().toISOString(),openedAt:POSSHIFT?POSSHIFT.openedAt:new Date().toISOString(),status:'closed'};POSHIST.unshift(cl);POSSHIFT=null;return Promise.resolve(J({success:true,data:{shift:cl,stats:posStats()}}))}
  return Promise.resolve(J({success:true,data:{shift:POSSHIFT,stats:posStats(),history:POSHIST}}))
}
/* DEMO-PROD-ACTION: بدء/إكمال دفعة تصنيع بيغيّر الحالة فعلاً في المعاينة */
if(res==='production-batches'&&parts.length===2&&(m==='PUT'||m==='PATCH')){
  var pba={};try{pba=JSON.parse(o.body)}catch(e){}
  var pix=D['production-batches'].findIndex(function(r){return r.id===parts[1]});
  var prec=pix>-1?D['production-batches'][pix]:null;
  if(prec){
    if(pba.action==='start'){prec.status='in_progress';prec.actualStartDate=iso(0)}
    else if(pba.action==='complete'){prec.status='completed';prec.actualQuantity=prec.plannedQuantity;prec.actualEndDate=iso(0)}
    else Object.assign(prec,pba);
  }
  return Promise.resolve(J({success:true,data:prec||pba,message:pba.action==='start'?'تم بدء التصنيع وحجز المواد':pba.action==='complete'?'تم إكمال الدفعة واستهلاك المواد':'تم الحفظ'}));
}
if(res==='expenses'&&parts.length===1&&m==='GET'){var epage=page(D.expenses,url.searchParams);epage.summary={totalAmount:D.expenses.filter(function(x){var sec=url.searchParams.get('section');return !sec||x.section===sec}).reduce(function(n,x){return n+Number(x.amount)},0)};return Promise.resolve(J(epage));}
if(res==='production-batches'&&parts.length===3&&parts[2]==='availability'&&m==='GET'){
  var avb=D['production-batches'].filter(function(x){return x.id===parts[1]})[0];
  if(!avb)return Promise.resolve(J({success:false,error:'غير موجود'}));
  var avmats=D['raw-materials'].filter(function(x){return x.section===avb.section}).slice(0,3);
  var avq=[12,8,5];
  var avreqs=avmats.map(function(mm,j){var rq=avq[j]||5,pr=Number(mm.currentPrice)||20,av=Number(mm.currentQuantity)||100;return {kind:'raw_material',id:mm.id,name:(mm.name&&mm.name.ar)||mm.name||'مادة',code:mm.code||null,requiredQty:String(rq),available:String(av),surplusQty:String(Math.max(0,av-rq)),unitPrice:String(pr),cost:String(rq*pr),sufficient:av>=rq,optional:false,unit:'kg'}});
  var avraw=avreqs.reduce(function(s3,r3){return s3+Number(r3.cost)},0);
  return Promise.resolve(J({success:true,data:{status:'ready',productName:(avb.productName&&avb.productName.ar)||'منتج',productImage:null,formulaName:'تركيبة تجريبية',plannedQuantity:String(avb.plannedQuantity),rawMaterialsCost:String(avraw),packagingCost:'150',batchQuantity:String(avb.plannedQuantity),scale:'1',unit:avb.unit||'kg',totalCost:String(avraw+150),requirements:avreqs,shortages:[],surpluses:[],excludedPackagingIds:[],excludedPackaging:[],reservedPackagingIds:[],reservedPackaging:[]}}));
}
if(res==='purchases'&&parts.length===2&&parts[1]==='summary'&&m==='GET'){
  var psec=url.searchParams.get('section');
  var psup=D.suppliers.filter(function(x){return !psec||x.section===psec});
  var prows=psup.map(function(s2,i){var rec=(3+(i%5))*4200,pd=Math.round(rec*0.62);return {supplierId:s2.id,supplierName:(s2.name&&s2.name.ar)||'مورد',balance:String(rec-pd),totalReceived:String(rec),totalPaid:String(pd),ordersCount:2+(i%4)}});
  return Promise.resolve(J({success:true,data:prows}));
}
if(D[res]&&parts.length<=2){
 if(m==='GET'){if(parts.length===2){var f=D[res].filter(function(r){return r.id===parts[1]})[0];return Promise.resolve(f?J({success:true,data:f}):J({success:false,error:'غير موجود'},404))}
  if(res==='units'||res==='categories'||res==='warehouses'||res==='currencies')return Promise.resolve(J({success:true,data:D[res].filter(function(r){var sc=url.searchParams.get('section');return !sc||!r.section||r.section===sc})}));
  return Promise.resolve(J(page(D[res],url.searchParams)))}
 if(m==='POST'){var b={};try{b=JSON.parse(o.body)}catch(e){}b.id=uid();b.createdAt=iso(0);if(res==='invoices'){b.invoiceNumber=b.invoiceNumber||('INV-'+String(b.section||'detergents').slice(0,1).toUpperCase()+(2001+D.invoices.length));b.status=b.status||'paid'}D[res].unshift(b);if(res==='invoices'&&POSSHIFT){var tv=Number(b.total||0);POSSHIFT.invoicesCount++;POSSHIFT.salesTotal+=tv;if((b.paymentMethod||'cash')==='cash')POSSHIFT.cashSales+=tv;else POSSHIFT.creditTotal+=tv}return Promise.resolve(J({success:true,data:b}))}
 if(m==='PUT'||m==='PATCH'){var b2={};try{b2=JSON.parse(o.body)}catch(e){}var ix=D[res].findIndex(function(r){return r.id===parts[1]});if(ix>-1)Object.assign(D[res][ix],b2);return Promise.resolve(J({success:true,data:D[res][ix]||b2}))}
 if(m==='DELETE'){D[res]=D[res].filter(function(r){return r.id!==parts[1]});return Promise.resolve(J({success:true}))}
}
if(path==='reports/summary')return Promise.resolve(J({success:true,data:{stats:{netSales:184500,totalSales:184500,totalCost:112300,grossProfit:72200,profitMargin:39.1,totalInvoices:42,totalCustomers:12,totalExpenses:9800,totalUnitsSold:1260},salesData:['يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'].map(function(mn,i){return {month:mn,sales:20000+i*6500,cost:12000+i*3800}}),topProducts:(PN[url.searchParams.get('section')]||NAMES_P).slice(0,5).map(function(n,i){return {name:{ar:n},quantity:300-i*40,revenue:42000-i*6500}}),recentExpenses:D.expenses.slice(0,6).map(function(x){return {id:x.id,amount:x.amount,description:x.description,date:x.expenseDate}})}}));
if(path.indexOf('pos/shifts')===0&&m==='GET')return Promise.resolve(J({success:true,data:{shift:null,stats:null,history:[]}}));
if(path.indexOf('pos/system-customer')===0)return Promise.resolve(J({success:true,data:{id:'cash-1',code:'CASH',name:{ar:'عميل نقدي'},phone:null}}));
if(path.indexOf('pos/held')===0&&m==='GET')return Promise.resolve(J({success:true,data:[]}));
/* DEMO-SETTINGS: وضع المحاسبة (مبسط/محاسبي) بيتخزن ويتفضل بعد refresh */
if(res==='settings'&&(m==='PUT'||m==='POST')){var sb={};try{sb=JSON.parse(o.body)}catch(e){}
  if(sb.key==='accounting_mode'){ACCMODE=(sb.value==='full'?'full':'simple');try{localStorage.setItem('bravo_demo_accounting_mode',ACCMODE)}catch(e){}}
  return Promise.resolve(J({ok:true,success:true,values:{accounting_mode:ACCMODE}}));}
if(m!=='GET'&&!(m==='POST'&&(path.indexOf('accounting/journal')===0||path.indexOf('accounting/opening')===0)))return Promise.resolve(J({ok:true,success:true}));

if(res==='academy'&&parts[1]==='lessons'){
  if(parts.length===2&&m==='GET'){var lm2=url.searchParams.get('manage')==='1';var lrows=D.lessons.filter(function(l){return lm2||l.isPublished});return Promise.resolve(J({success:true,data:lrows}))}
  if(parts.length===3&&m==='GET'){var lf2=D.lessons.filter(function(l){return l.id===parts[2]})[0];return Promise.resolve(lf2?J({success:true,data:lf2}):J({success:false,error:'الدرس غير موجود'},404))}
  return Promise.resolve(J({success:true,data:{id:parts[2]||uid(),title:{ar:'درس تجريبي'},isPublished:true}}));
}
/* DEMO-404: كيانات مفيهاش داتا في المعاينة ترجع غير موجود بدل سجل فاضي */
if(parts.length>=2&&['production','debts','academy'].indexOf(res)>-1)return Promise.resolve(J({success:false,error:'غير موجود'},404));
if(res==='settings'){var k=(new URL(p,location.origin)).searchParams.get('key');var vv={};if(k==='accounting_mode')vv.accounting_mode=ACCMODE;return Promise.resolve(J({ok:true,values:vv}));}
if(path.indexOf('accounting/')===0){
  /* DEMO-ACC: دفتر واحد لكل التقارير — الأرقام مشتقة من نفس السطور، والفلاتر بتحترم التاريخ */
  var ASEED=[['1000','الأصول','asset','debit',null,null,false],['1100','النقدية والبنوك','asset','debit','1000',null,false],['1110','الصندوق','asset','debit','1100','cash',true],['1120','البنك','asset','debit','1100','bank',true],['1130','المحافظ الإلكترونية','asset','debit','1100','wallet',true],['1200','العملاء','asset','debit','1000','ar_customers',true],['1300','المخزون','asset','debit','1000',null,false],['1310','مخزون منتجات تامة','asset','debit','1300','inv_product',true],['1320','مخزون خامات','asset','debit','1300','inv_raw',true],['1330','مخزون عبوات','asset','debit','1300','inv_packaging',true],['2000','الخصوم','liability','credit',null,null,false],['2100','الموردون','liability','credit','2000','ap_suppliers',true],['2200','ضريبة مبيعات مستحقة','liability','credit','2000','tax_payable',true],['3000','حقوق الملكية','equity','credit',null,null,false],['3100','رأس المال','equity','credit','3000','capital',true],['3900','أرصدة افتتاحية','equity','credit','3000','opening_equity',true],['4000','الإيرادات','revenue','credit',null,null,false],['4100','المبيعات','revenue','credit','4000','sales',true],['4200','مردودات المبيعات','revenue','debit','4000','sales_returns',true],['5000','التكاليف والمصروفات','expense','debit',null,null,false],['5100','تكلفة البضاعة المباعة','expense','debit','5000','cogs',true],['5200','مصروفات التشغيل','expense','debit','5000',null,false],['5290','مصروفات متنوعة','expense','debit','5200','expense_misc',true]];
  var AC={};ASEED.forEach(function(r){AC[r[0]]={code:r[0],name:{ar:r[1]},type:r[2],nb:r[3],parent:r[4],key:r[5],postable:r[6]}});
  function p2(n){return (n<10?'0':'')+n}
  function todayISO(){var d=new Date();return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())}
  var TODAY=todayISO();
  function r2(x){return Math.round((Number(x)||0)*100)/100}
  function mk(n,date,desc,src,ls){return {id:'demo-je-'+n,entryNumber:'JE-2026-'+String(n).padStart(6,'0'),entryDate:date,description:desc,sourceType:src,status:'posted',lines:ls.map(function(l,i){return {id:'l'+n+'-'+(i+1),lineNo:i+1,accountCode:l[0],accountName:AC[l[0]].name,debit:Number(l[1]||0).toFixed(2),credit:Number(l[2]||0).toFixed(2),description:desc}})}}

  function demoLedgerSeed(){return [
    mk(1,'2026-02-10','استلام مشتريات GRN-2044','goods_receipt',[['1310',2500,0],['2100',0,2500]]),
    mk(2,'2026-03-15','فاتورة بيع FRM-9101','invoice',[['1200',1140,0],['4100',0,1000],['2200',0,140],['5100',600,0],['1310',0,600]]),
    mk(3,'2026-04-05','دفعة فاتورة FRM-9101','invoice_payment',[['1110',400,0],['1200',0,400]]),
    mk(4,'2026-05-20','مصروف كهرباء','expense',[['5290',350,0],['1110',0,350]])
  ]}
  function demoLedgerLoad(){
    try{var raw=window.sessionStorage&&sessionStorage.getItem('bravo_demo_ledger');if(raw){var arr=JSON.parse(raw);if(arr&&arr.length)return arr}}catch(e){}
    return demoLedgerSeed();
  }
  function demoLedgerSave(){try{if(window.sessionStorage)sessionStorage.setItem('bravo_demo_ledger',JSON.stringify(LD))}catch(e){}}
  window.__demoLedger=window.__demoLedger||demoLedgerLoad();
  var LD=window.__demoLedger;
  function accSum(code,from,to){var d=0,c=0;LD.forEach(function(e){if((from&&e.entryDate<from)||(to&&e.entryDate>to))return;(e.lines||[]).forEach(function(l){if(l.accountCode!==code)return;d+=Number(l.debit||0);c+=Number(l.credit||0)})});return {d:r2(d),c:r2(c)}}
  function accBal(code,asOf){var s=accSum(code,null,asOf);return (AC[code]&&AC[code].nb==='credit')?r2(s.c-s.d):r2(s.d-s.c)}
  function typeSum(type,from,to){var t=0;Object.keys(AC).forEach(function(k){if(AC[k].type!==type||!AC[k].postable)return;var s=accSum(k,from,to);t+=AC[k].nb==='credit'?(s.c-s.d):(s.d-s.c)});return r2(t)}
  var AGING_C=[{name:'شركة النور للتجارة',due:'2026-11-10',amt:400},{name:'شركة النور للتجارة',due:'2026-10-20',amt:200},{name:'مؤسسة الأمل',due:'2026-11-25',amt:140}];
  var AGING_S=[{name:{ar:'مورد الخامات'},due:'2026-03-05',amt:1600},{name:{ar:'شركة العبوات'},due:'2026-04-20',amt:900}];
  function agingRows(src,asOf,label){var o={};src.forEach(function(it){if(asOf&&it.due>asOf)return;var days=Math.round((new Date(asOf+'T00:00:00')-new Date(it.due+'T00:00:00'))/864e5);var k=days<=30?'b0_30':days<=60?'b31_60':days<=90?'b61_90':'b90p';var nm=typeof it.name==='string'?it.name:it.name.ar;o[nm]=o[nm]||{name:it.name,b0_30:0,b31_60:0,b61_90:0,b90p:0};o[nm][k]+=it.amt});return Object.keys(o).map(function(k){var r=o[k];r.total=r2(r.b0_30+r.b31_60+r.b61_90+r.b90p);r.b0_30=r2(r.b0_30);r.b31_60=r2(r.b31_60);r.b61_90=r2(r.b61_90);r.b90p=r2(r.b90p);r.id=k;return r})}
  if(path.indexOf('accounting/journal')===0){
    if(m==='POST'){
      var mb={};try{mb=JSON.parse(o.body)}catch(e){}
      var ls=mb.lines||[];var err=null;var md=0,mc=0;
      if(!ls.length||ls.length<2)err='القيد لازم يكون فيه سطرين على الأقل';
      var dt=String(mb.entryDate||'');
      if(!err&&!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(dt))err='تاريخ القيد مطلوب بصيغة YYYY-MM-DD';
      if(!err&&dt>TODAY)err='مش مسموح بقيد بتاريخ مستقبلي ('+dt+')';
      ls.forEach(function(l){
        var dv=Number(l&&l.debit||0),cv=Number(l&&l.credit||0);
        if(!isFinite(dv)||!isFinite(cv)){err=err||'فيه مبلغ غير رقمي';return}
        if(dv<0||cv<0){err=err||'المبلغ السالب مش مسموح';return}
        if(dv>0&&cv>0){err=err||'السطر ماينفعش يكون مدين ودائن في نفس الوقت';return}
        if(dv===0&&cv===0){err=err||'كل سطر لازم يكون فيه مدين أو دائن أكبر من صفر';return}
        var a=AC[String(l.accountCode||'')];
        if(!a){err=err||('حساب غير موجود: '+(l.accountCode||'—'));return}
        if(!a.postable){err=err||('مش مسموح بالترحيل على حساب أب: '+a.code+' — '+a.name.ar);return}
        md+=dv;mc+=cv;
      });
      if(!err&&Math.abs(md-mc)>0.005)err='القيد غير متوازن: مدين '+md.toFixed(2)+' ودائن '+mc.toFixed(2);
      if(err)return Promise.resolve(J({success:false,error:err},400));
      var num=LD.length+1;
      var ne=mk(num,dt,mb.description||'قيد يدوي','manual',ls.map(function(l){return [String(l.accountCode),Number(l.debit||0),Number(l.credit||0)]}));
      ne.manual=true;LD.unshift(ne);demoLedgerSave();
      return Promise.resolve(J({success:true,data:{entryId:ne.id,entryNumber:ne.entryNumber},message:'تم حفظ القيد'}));
    }
    var jid=url.searchParams.get('id');
    if(jid){var fe=LD.filter(function(e){return e.id===jid})[0];if(!fe)return Promise.resolve(J({success:false,error:'القيد غير موجود'},404));return Promise.resolve(J({success:true,data:{entry:fe,lines:fe.lines}}))}
    var jrows=LD.slice().sort(function(a,b){return a.entryDate<b.entryDate?1:a.entryDate>b.entryDate?-1:0}).map(function(e){var td=0,tc=0;(e.lines||[]).forEach(function(l){td+=Number(l.debit||0);tc+=Number(l.credit||0)});return {id:e.id,entryNumber:e.entryNumber,entryDate:e.entryDate,description:e.description,sourceType:e.sourceType,status:e.status,totalDebit:td.toFixed(2),totalCredit:tc.toFixed(2),lines:(e.lines||[]).length}});
    return Promise.resolve(J({success:true,data:jrows}));
  }
  if(path.indexOf('accounting/ledger')===0){
    var acc=url.searchParams.get('account')||'ar_customers';
    var code=Object.keys(AC).filter(function(k){return AC[k].key===acc})[0]||'1200';
    var from=url.searchParams.get('from')||'',to=url.searchParams.get('to')||TODAY;
    var op={d:0,c:0};if(from){LD.forEach(function(e){if(e.entryDate>=from)return;(e.lines||[]).forEach(function(l){if(l.accountCode!==code)return;op.d+=Number(l.debit||0);op.c+=Number(l.credit||0)})});op.d=r2(op.d);op.c=r2(op.c)}
    var opBal=AC[code].nb==='credit'?r2(op.c-op.d):r2(op.d-op.c);
    var run=opBal;var lrows=[];
    LD.slice().sort(function(a,b){return a.entryDate<b.entryDate?-1:1}).forEach(function(e){if(from&&e.entryDate<from)return;if(e.entryDate>to)return;(e.lines||[]).forEach(function(l){if(l.accountCode!==code)return;run=AC[code].nb==='credit'?r2(run-Number(l.credit||0)+Number(l.debit||0)):r2(run+Number(l.debit||0)-Number(l.credit||0));lrows.push({entryDate:e.entryDate,entryNumber:e.entryNumber,description:l.description||e.description,debit:l.debit,credit:l.credit,balance:run.toFixed(2),status:e.status})})});
    return Promise.resolve(J({success:true,data:{account:{code:code,name:AC[code].name,normalBalance:AC[code].nb},opening:{d:op.d.toFixed(2),c:op.c.toFixed(2),balance:opBal.toFixed(2)},rows:lrows,closing:run.toFixed(2)}}));
  }
  if(path.indexOf('accounting/trial-balance')===0){
    var asOf=url.searchParams.get('asOf')||TODAY;var tbrows=[];var td=0,tc=0;
    Object.keys(AC).forEach(function(k){var s=accSum(k,null,asOf);if(s.d===0&&s.c===0)return;td+=s.d;tc+=s.c;tbrows.push({code:AC[k].code,name:AC[k].name,type:AC[k].type,d:s.d.toFixed(2),c:s.c.toFixed(2)})});
    tbrows.sort(function(a,b){return a.code<b.code?-1:1});
    return Promise.resolve(J({success:true,data:{asOf:asOf,rows:tbrows,totals:{debit:r2(td).toFixed(2),credit:r2(tc).toFixed(2)},balanced:Math.abs(td-tc)<0.005}}));
  }
  if(path.indexOf('accounting/income-statement')===0){
    var ifrom=url.searchParams.get('from')||'2026-01-01',ito=url.searchParams.get('to')||TODAY;
    var ns=typeSum('revenue',ifrom,ito);var exTot=typeSum('expense',ifrom,ito);var s5=accSum('5100',ifrom,ito);var cogs=r2(s5.d-s5.c);var opex=r2(exTot-cogs);var gp=r2(ns-cogs);
    return Promise.resolve(J({success:true,data:{from:ifrom,to:ito,totals:{netSales:ns.toFixed(2),grossProfit:gp.toFixed(2),operatingExpenses:opex.toFixed(2),netProfit:r2(gp-opex).toFixed(2)}}}));
  }
  if(path.indexOf('accounting/balance-sheet')===0){
    var basOf=url.searchParams.get('asOf')||TODAY;
    var A=typeSum('asset',null,basOf),Lb=typeSum('liability',null,basOf),E=typeSum('equity',null,basOf);
    var P=r2(typeSum('revenue',null,basOf)-typeSum('expense',null,basOf));
    return Promise.resolve(J({success:true,data:{asOf:basOf,assets:A.toFixed(2),liabilities:Lb.toFixed(2),equity:E.toFixed(2),profit:P.toFixed(2),totalRight:r2(Lb+E+P).toFixed(2),balanced:Math.abs(A-(Lb+E+P))<0.005}}));
  }
  if(path.indexOf('accounting/aging')===0){
    var aasOf=url.searchParams.get('asOf')||TODAY;
    if(url.searchParams.get('party')==='supplier'){
      var sr=agingRows(AGING_S,aasOf);var st=r2(sr.reduce(function(s,r){return s+r.total},0));var apb=accBal('2100',aasOf);
      if(Math.abs(st-apb)>0.005)sr.push({id:'adj',name:{ar:'غير مخصص'},b0_30:r2(apb-st),b31_60:0,b61_90:0,b90p:0,total:r2(apb-st)});
      return Promise.resolve(J({success:true,data:{estimated:true,asOf:aasOf,rows:sr}}));
    }
    var cr=agingRows(AGING_C,aasOf);var ct=r2(cr.reduce(function(s,r){return s+r.total},0));var arb=accBal('1200',aasOf);
    if(Math.abs(ct-arb)>0.005)cr.push({id:'adj',name:{ar:'غير مخصص'},b0_30:r2(arb-ct),b31_60:0,b61_90:0,b90p:0,total:r2(arb-ct)});
    return Promise.resolve(J({success:true,data:{asOf:aasOf,rows:cr}}));
  }
  if(path.indexOf('accounting/opening')===0){
    var arb2=accBal('1200',TODAY),apb2=accBal('2100',TODAY);
    if(m==='POST'){
      var prior=LD.filter(function(e){return e.sourceType==='opening'})[0];if(prior)return Promise.resolve(J({success:false,error:'الأرصدة الافتتاحية اترحلت قبل كده في القيد '+prior.entryNumber},409));
      var ob={};try{ob=JSON.parse(o.body)}catch(e){}
      if(['cash','bank','wallet'].some(function(k){return !isFinite(Number(ob[k]||0))||Number(ob[k]||0)<0}))return Promise.resolve(J({success:false,error:'المبالغ لازم تكون أرقام غير سالبة'},400));
      var cv=function(x){var n=Number(x||0);return isFinite(n)&&n>0?r2(n):0};
      var ocash=cv(ob.cash),obank=cv(ob.bank),owallet=cv(ob.wallet);
      var oinv=0; /* demo inventory is already posted in the seed ledger */
      var odr=r2(ocash+obank+owallet+oinv);
      if(odr<=0)return Promise.resolve(J({success:false,error:'مفيش أرصدة تدخل في القيد الافتتاحي — اكتب مبلغ في الصندوق أو البنك أو المحفظة'},400));
      var ols=[];
      if(ocash>0)ols.push(['1110',ocash,0]);
      if(obank>0)ols.push(['1120',obank,0]);
      if(owallet>0)ols.push(['1130',owallet,0]);
      if(oinv>0)ols.push(['1310',oinv,0]);
      ols.push(['3900',0,odr]);
      var one=mk(LD.length+1,TODAY,'أرصدة افتتاحية','opening',ols);LD.unshift(one);
      window.__demoOpeningPosted=one.entryNumber;try{if(window.sessionStorage)sessionStorage.setItem('bravo_demo_opening',one.entryNumber)}catch(e){}demoLedgerSave();
      return Promise.resolve(J({success:true,data:{entryId:one.id,entryNumber:one.entryNumber,totalDebit:odr.toFixed(2),totalCredit:odr.toFixed(2)},message:'تم ترحيل الأرصدة الافتتاحية'}));
    }
    return Promise.resolve(J({success:true,data:{ar:{total:'0.00',rows:[{id:'c1',name:'شركة النور للتجارة',balance:arb2.toFixed(2),inGl:arb2.toFixed(2),opening:'0.00'}]},ap:{total:'0.00',rows:[{id:'s1',name:'مورد الخامات',balance:apb2.toFixed(2),inGl:apb2.toFixed(2),opening:'0.00'}]},inventory:{products:'0.00',raw:'0.00',packaging:'0.00',total:'0.00'},alreadyPosted:(function(){var e=LD.filter(function(e){return e.sourceType==='opening'})[0];return e?{id:e.id,entryNumber:e.entryNumber,entryDate:e.entryDate}:null})()}}));
  }
  if(path.indexOf('accounting/accounts')===0){
    var casOf=url.searchParams.get('asOf')||TODAY;var M={},RT=[];
    ASEED.forEach(function(r){M[r[0]]={id:r[0],code:r[0],name:{ar:r[1]},type:r[2],normalBalance:r[3],isPostable:r[6],isSystem:true,systemKey:r[5],balance:r[6]?accBal(r[0],casOf):0,children:[]}});
    ASEED.forEach(function(r){if(r[4]&&M[r[4]])M[r[4]].children.push(M[r[0]]);else RT.push(M[r[0]])});
    function roll(n){if(n.children.length){var t=0;n.children.forEach(function(c){t+=roll(c)});n.balance=r2(t);return t}return n.balance}
    RT.forEach(roll);
    function out(n){return {id:n.id,code:n.code,name:n.name.ar,type:n.type,normalBalance:n.normalBalance,isPostable:n.isPostable,isSystem:true,systemKey:n.systemKey,balance:Number(n.balance).toFixed(2),children:n.children.map(out)}}
    return Promise.resolve(J({success:true,data:{asOf:casOf,roots:RT.map(out),totals:{ar:accBal('1200',casOf).toFixed(2),ap:accBal('2100',casOf).toFixed(2),arSubledger:accBal('1200',casOf).toFixed(2),apSubledger:accBal('2100',casOf).toFixed(2)}}}));
  }
}
return Promise.resolve(J({ok:true,success:true,values:{},data:[],items:[],results:[],rows:[],total:0}))}
return of.apply(this,arguments)};
})();
