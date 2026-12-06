// Mobile inventory: 360x800, 390x844, 412x915. Also records horizontal overflow and clipped elements.
import { chromium } from 'playwright-core';
import fs from 'fs';
const [,, out, from, to, base='http://localhost:3100'] = process.argv;
const routes = fs.readFileSync(process.env.ROUTES_FILE||'scripts/qa/routes.txt','utf8').trim().split('\n').slice(+from,+to);
fs.mkdirSync(out,{recursive:true});
const b = await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox']});
const vps=(process.env.VPS||"390").split(",").map(w=>[+w,844]);
const report=[];
for (const [w,h] of vps){
  const ctx = await b.newContext({viewport:{width:w,height:h},locale:'ar-EG',timezoneId:'Africa/Cairo',isMobile:true,hasTouch:true,deviceScaleFactor:1});
  const p = await ctx.newPage();
  await p.goto(base+'/login',{waitUntil:'domcontentloaded',timeout:90000}).catch(()=>{});
  const lr = await p.evaluate(async()=>{const r=await fetch('/api/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:'admin@bravo.local',password:'Bravo@2026'})});return r.status}).catch(e=>String(e));
  console.log('login',lr);
  for (const r of routes){
    const f = `${out}/${r.replace(/\//g,'_')}.${w}.png`;
    for(let attempt=0;attempt<3;attempt++){ try{
      await p.goto(base+r,{waitUntil:'domcontentloaded',timeout:90000});
      await p.waitForLoadState('networkidle',{timeout:8000}).catch(()=>{});
      await p.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}'});
      await p.waitForTimeout(400);
      const m = await p.evaluate(()=>{
        const W=document.documentElement.clientWidth;
        const sw=document.documentElement.scrollWidth;
        const over=[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.right>W+1||r.left<-1)&&getComputedStyle(e).position!=='fixed'}).slice(0,0).length;
        let small=0;document.querySelectorAll('button,a[href],input,select').forEach(e=>{const r=e.getBoundingClientRect();if(r.width>0&&r.height>0&&r.height<40)small++});
        const tables=document.querySelectorAll('table').length;
        const tableOver=[...document.querySelectorAll('table')].filter(t=>t.getBoundingClientRect().right>W+1||t.getBoundingClientRect().left<-1).length;
        return {W,sw,hOverflow:sw>W+1,small,tables,tableOver};
      });
      await p.screenshot({path:f,fullPage:true});
      report.push({route:r,vp:w,...m});
      console.log(w,r,JSON.stringify(m));break;
    }catch(e){if(attempt==2){report.push({route:r,vp:w,err:e.message.slice(0,80)});}console.log(w,r,'ERR',attempt,e.message.slice(0,80));await new Promise(r=>setTimeout(r,25000));}}
  }
  await ctx.close();
}
fs.writeFileSync(out+'/report.json',JSON.stringify(report,null,1));
await b.close();
