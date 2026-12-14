import fs from 'node:fs';
import path from 'node:path';
// Ratchet legacy debt, while preventing new local font sizes/families.
const baselinePath='scripts/typography-baseline.json';
const patterns=[/font-size\s*:\s*(?!0\b)[\d.]+(?:px|rem|em|pt|%)/g,/font-family\s*:\s*(?!var\(|inherit\b)[^;}]+/g,/fontSize\s*:\s*['"`][\d.]+(?:px|rem|em|pt|%)/g,/fontFamily\s*:\s*['"](?!var\(|inherit\b)[^'"]+/g,/font\s*:\s*[\d.]+(?:px|rem|pt)\s+[^;}]+/g];
const counts={};
function walk(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,entry.name);if(entry.isDirectory())walk(file);else if(/\.(css|tsx?|jsx?)$/.test(file)){const content=fs.readFileSync(file,'utf8').replace(/\/\*[\s\S]*?\*\//g,'');const count=patterns.reduce((sum,pattern)=>sum+[...content.matchAll(pattern)].length,0);if(count)counts[file]=count;}}}
walk('src');
if(process.argv.includes('--baseline')){fs.writeFileSync(baselinePath,JSON.stringify(counts,null,2)+'\n');console.log('Recorded legacy typography debt.');process.exit(0);}
const baseline=JSON.parse(fs.readFileSync(baselinePath,'utf8'));
const failures=Object.entries(counts).filter(([file,count])=>count>(baseline[file]||0));
if(failures.length){console.error('Typography guard: use --type-* / --fs-* and --sys-font, not local sizes or font stacks.');for(const [file,count] of failures)console.error(`${file}: ${count} literals (budget ${baseline[file]||0})`);process.exit(1);}
console.log('Typography guard passed: no new fixed font sizes or families. Legacy files remain explicitly budgeted.');
