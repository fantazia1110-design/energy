import { chromium } from 'playwright-core';
import fs from 'fs';
const [,, outjson, ...routes] = process.argv;
const b = await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox']});
const ctx = await b.newContext({viewport:{width:1440,height:900},locale:'ar-EG'});
const p = await ctx.newPage(); const all=[];
for (const r of routes){
  try{
  await p.goto('http://localhost:3100'+r,{waitUntil:'domcontentloaded',timeout:60000});
  await p.waitForLoadState('networkidle',{timeout:6000}).catch(()=>{});
  await p.waitForTimeout(6000);
  const rows = await p.evaluate(()=>{
    const out=[];
    document.querySelectorAll('button,a.btn,a[class*="action-btn"]').forEach(el=>{
      const svg=el.querySelector('svg'); const rc=el.getBoundingClientRect();
      if(!svg||rc.width<10||rc.height<10||!el.innerText.trim()) return;
      const cs=getComputedStyle(el);
      let w=svg.parentElement; let wrap='bare';
      while(w&&w!==el){const c=getComputedStyle(w);const r=w.getBoundingClientRect();
        if(c.backgroundColor!=='rgba(0, 0, 0, 0)'||c.backgroundImage!=='none'){wrap=(parseFloat(c.borderRadius)>=r.width/2-1?'circle':'box')+Math.round(r.width);break;} w=w.parentElement;}
      const sr=svg.getBoundingClientRect();
      const first = (sr.left+sr.width/2) > (rc.left+rc.width/2) ? 'right':'left';
      out.push({cls:(el.className||'').toString().split(' ').filter(x=>/btn|action|hdr/.test(x)).slice(0,3).join('.'),h:Math.round(rc.height),icon:Math.round(sr.width),wrap,side:first,radius:cs.borderRadius,gap:cs.columnGap,txt:el.innerText.trim().slice(0,14)});
    });
    return out;});
  rows.forEach(x=>all.push({route:r,...x}));
  console.log(r,rows.length);
  }catch(e){console.log(r,'ERR',e.message.slice(0,60));}
}
fs.writeFileSync(outjson,JSON.stringify(all)); await b.close();
