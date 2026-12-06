/**
 * Full-page screenshots of every route in scripts/qa/routes.txt at desktop (1440) and mobile (390).
 * Usage: node scripts/qa/shots.mjs <outdir> <from> <to> [baseUrl]   (dev server must be running)
 * Compare two output dirs with: node scripts/qa/diff.mjs <dirA> <dirB>
 */
import { chromium } from 'playwright-core';
import fs from 'fs';
const [,, out, from, to, base='http://localhost:3100'] = process.argv;
const routes = fs.readFileSync(process.env.ROUTES_FILE||'scripts/qa/routes.txt','utf8').trim().split('\n').slice(+from,+to);
fs.mkdirSync(out,{recursive:true});
const b = await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox']});
const vps=[['d',1440,900]];
for (const [tag,w,h] of vps){
  const ctx = await b.newContext({viewport:{width:w,height:h},locale:'ar-EG',timezoneId:'Africa/Cairo'});
  const p = await ctx.newPage();
  for (const r of routes){
    const f = `${out}/${r.replace(/\//g,'_')}.${tag}.png`;
    const t=Date.now();
    try{
      await p.goto(base+r,{waitUntil:'domcontentloaded',timeout:60000});
      await p.waitForLoadState('networkidle',{timeout:8000}).catch(()=>{});
      await p.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}'});
      await p.waitForTimeout(9000);
      if(process.env.CLICK_TEXT){await p.getByRole('button',{name:process.env.CLICK_TEXT}).first().click().catch(()=>{});await p.waitForTimeout(1500);}
      await p.screenshot({path:f,fullPage:true});
      console.log(tag,r,((Date.now()-t)/1000).toFixed(1)+'s');
    }catch(e){console.log(tag,r,'ERR',e.message.slice(0,80));}
  }
  await ctx.close();
}
await b.close();
