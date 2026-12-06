/**
 * Experimental: for each !important declaration (targets.json from extract-important.mjs) checks on the live app
 * whether another rule/inline style/animation could compete. Result: only ~4% were provably removable.
 * Kept as reference; not part of CI.
 */
import { chromium } from 'playwright-core';
import fs from 'fs';
const [,, from, to, acc='/tmp/acc3.json'] = process.argv;
const routes = fs.readFileSync(process.env.ROUTES_FILE||'scripts/qa/routes.txt','utf8').trim().split('\n').slice(+from,+to);
const targets = JSON.parse(fs.readFileSync(process.env.TARGETS||'/tmp/targets.json','utf8'));
const CSSP = [];
let A = fs.existsSync(acc)? JSON.parse(fs.readFileSync(acc,'utf8')) : {t:{}, links:[]};
const b = await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--no-sandbox']});
const pageFn = (targets) => {
  const SH=['margin','padding','border','background','font','transition','animation','overflow','flex','grid','outline','list-style','text-decoration','column','mask','scroll','place'];
  const fam = p => { if(p.startsWith('--')) return p; if(/^(top|right|bottom|left|inset)(-|$)/.test(p)) return 'inset'; if(/(^|-)gap$/.test(p)) return 'gap'; if(p==='line-height') return 'font'; if(/^(width|height|min-|max-)/.test(p)&&/(width|height)$/.test(p)) return 'size'; for(const s of SH){ if(p===s||p.startsWith(s+'-')) return s; } return p; };
  const norm = s => s.replace(/\s*([>+~,])\s*/g,'$1').replace(/\s+/g,' ').replace(/'/g,'"').trim();
  const splitTop = (s) => { const parts=[];let d=0,q=null,cur='';for(const ch of s){ if(q){cur+=ch;if(ch===q)q=null;continue;} if(ch==='"'||ch==="'"){q=ch;cur+=ch;continue;} if('(['.includes(ch))d++; if(')]'.includes(ch))d--; if(d===0&&ch===','){parts.push(cur);cur='';} else cur+=ch;} parts.push(cur); return parts.map(x=>x.trim()); };
  // important competitors (any layer)
  const imp = {};
  const walk = rules => { for (const r of rules) { if (r.type===1) { for (let i=0;i<r.style.length;i++){ const p=r.style[i]; if(r.style.getPropertyPriority(p)==='important'){ (imp[fam(p)] ||= []).push({selN:norm(r.selectorText), sels:splitTop(r.selectorText)}); } } } else if (r.cssRules) walk(r.cssRules); } };
  for (const s of document.styleSheets) { try { walk(s.cssRules); } catch(e){} }
  const mqOk = at => (at||[]).every(a => { const [n,...rest]=a.split(' '); if(n!=='media') return true; try { return matchMedia(rest.join(' ')).matches; } catch(e){ return false; } });
  const TK = new Set(targets.map(t=>norm(t.sel)+'|'+fam(t.prop)));
  const ids = new WeakMap(); let nid=0; const id = el => { if(!ids.has(el)) ids.set(el, nid++); return ids.get(el); };
  const out = {}; const groups = {};
  targets.forEach((t, i) => { if (!mqOk(t.at)) return; const f=fam(t.prop); const selN=norm(t.sel); let ev=0, un=null;
    for (const part of splitTop(t.sel)) { let els; try { els=document.querySelectorAll(part); } catch(e){ continue; } ev+=els.length;
      for (const el of els) { (groups[id(el)+'|'+f] ||= []).push(i);
        if (!un && el.style && [...el.style].some(p=>fam(p)===f)) un='inline';
        if (!un && getComputedStyle(el).animationName!=='none') un='animated';
        if (!un) { for (const c of (imp[f]||[])) { if (c.selN===selN || TK.has(c.selN+'|'+f)) continue; for (const s of c.sels) { try { if (el.matches(s)) { un='imp-competitor'; break; } } catch(e){ un='parse'; break; } } if(un)break; } } } }
    if (ev||un) out[i]={ev,un}; });
  const links=[]; for (const g of Object.values(groups)) { const u=[...new Set(g)]; for (let k=1;k<u.length;k++) links.push([u[0],u[k]]); }
  return {out, links};
};
for (const [tag,w,h] of [['d',1440,900],['m',390,844]]) {
  const ctx = await b.newContext({viewport:{width:w,height:h}, locale:'ar-EG'});
  const p = await ctx.newPage();
  for (const r of routes) {
    const t=Date.now();
    try { await p.goto('http://localhost:3100'+r,{waitUntil:'domcontentloaded',timeout:60000}); await p.waitForLoadState('networkidle',{timeout:6000}).catch(()=>{}); await p.waitForTimeout(300);
      const {out,links} = await p.evaluate(pageFn, targets.map(t=>({sel:t.sel,prop:t.prop,at:t.at})));
      for (const [i,v] of Object.entries(out)) { const a=(A.t[i] ||= {ev:0,un:null}); a.ev+=v.ev; if(v.un && !a.un) a.un=v.un; }
      const seen=new Set(A.links.map(x=>x.join('-'))); for(const l of links){ const k=l.join('-'); if(!seen.has(k)){seen.add(k);A.links.push(l);} }
      fs.writeFileSync(acc,JSON.stringify(A));
      console.log(tag,r,((Date.now()-t)/1000).toFixed(1)+'s',Object.keys(out).length);
    } catch(e){ console.log(tag,r,'ERR',e.message.slice(0,100)); }
  }
  await ctx.close();
}
await b.close();
