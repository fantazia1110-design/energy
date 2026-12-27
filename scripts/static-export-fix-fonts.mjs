// Rewrite only static-export CSS. Dynamic/server deployments keep root paths.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
const base = process.env.BASE_PATH || '';
if (!/^\/[a-zA-Z0-9_-]+$/.test(base)) throw new Error('Invalid BASE_PATH');
const dir = 'out/_next/static';
let changed = 0;
async function walk(path) {
  for (const entry of await readdir(path, {withFileTypes:true})) {
    const file = join(path, entry.name);
    if (entry.isDirectory()) await walk(file);
    else if (entry.name.endsWith('.css')) {
      const source = await readFile(file, 'utf8');
      const updated = source.replaceAll('/fonts/tajawal/', `${base}/fonts/tajawal/`);
      if (updated !== source) { await writeFile(file, updated); changed++; }
    }
  }
}
await walk(dir);
if (!changed) throw new Error('No Tajawal font references found in static CSS');
console.log(`Updated font base paths in ${changed} CSS files`);
