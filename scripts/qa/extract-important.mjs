import postcss from 'postcss';
import fs from 'fs'; import path from 'path';
const files=[]; (function w(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name); if(e.isDirectory())w(p); else if(p.endsWith('.css'))files.push(p);}})(path.resolve('src'));
const out=[];
for(const f of files){
  const root=postcss.parse(fs.readFileSync(f,'utf8'),{from:f});
  root.walkDecls(d=>{ if(!d.important) return;
    const rule=d.parent; if(rule.type!=='rule') {out.push({f:path.relative(process.cwd(),f),line:d.source.start.line,skip:'parent:'+rule.type+(rule.name||''),prop:d.prop});return;}
    const at=[]; let p=rule.parent; while(p&&p.type!=='root'){ if(p.type==='atrule') at.push(p.name+' '+p.params); p=p.parent;}
    out.push({f:path.relative(process.cwd(),f),line:d.source.start.line,sel:rule.selector,prop:d.prop,val:d.value,at});
  });
}
fs.writeFileSync(process.env.TARGETS||'/tmp/targets.json',JSON.stringify(out));
console.log(out.length,'important decls', out.filter(o=>o.skip).length,'skipped (keyframes etc)', new Set(out.map(o=>o.f)).size,'files', out.filter(o=>o.at&&o.at.length).length,'inside at-rules');
