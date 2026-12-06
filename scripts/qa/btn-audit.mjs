// usage: node btn-audit.mjs out.json route1 route2 ...
import { chromium } from 'playwright-core';
import fs from 'fs';
const [,, out, ...routes] = process.argv;
const res = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out,'utf8')) : {};
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
for (const r of routes){
  if (res[r]) continue;
  try{
    await p.goto('http://localhost:3100'+r,{waitUntil:'domcontentloaded',timeout:70000});
    await p.waitForLoadState('networkidle',{timeout:6000}).catch(()=>{});
    await p.waitForTimeout(800);
    res[r]=await p.evaluate(()=>{
      const els=[...document.querySelectorAll('button,a.btn,[role=button],a[class*=btn]')].filter(e=>e.offsetWidth>0&&!e.closest('nav,aside,[class*=sidebar]'));
      return els.map(e=>{const c=getComputedStyle(e);const t=(e.innerText||e.getAttribute('aria-label')||e.title||'').trim().slice(0,24);
        const kind=/حفظ|إضافة|اضافة|تسجيل|إتمام|تحصيل|دفع/.test(t)?'primary':/إلغاء|الغاء|حذف/.test(t)?'danger':'other';
        return {t,kind,bg:c.backgroundColor,bgi:c.backgroundImage==='none'?'':c.backgroundImage.slice(0,40),fg:c.color,rad:c.borderRadius,h:Math.round(e.getBoundingClientRect().height),fs:c.fontSize,fw:c.fontWeight,cls:(e.className||'').toString().slice(0,50)};});
    });
    console.log(r,res[r].length);
  }catch(e){console.log(r,'ERR',e.message.slice(0,60));}
  fs.writeFileSync(out,JSON.stringify(res));
}
await b.close();
