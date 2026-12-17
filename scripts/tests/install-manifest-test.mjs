import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';
const manifest=JSON.parse(await readFile('public/bravo.webmanifest','utf8'));
assert.equal(manifest.id,'/');assert.equal(manifest.scope,'/');assert.equal(manifest.start_url,'/');assert.equal(manifest.display,'standalone');
for(const n of [192,512]) {
  const item=manifest.icons.find(i=>i.src===`/pwa-icons/bravo-${n}.png`);
  assert(item);assert.equal(item.type,'image/png');assert.equal(item.sizes,`${n}x${n}`);
  const meta=await sharp(`public${item.src}`).metadata();assert.equal(meta.format,'png');assert.equal(meta.width,n);assert.equal(meta.height,n);
}
const apple=await sharp('public/pwa-icons/bravo-180.png').metadata();assert.equal(apple.width,180);assert.equal(apple.height,180);
console.log('Local application manifest and PNG icons validated');
