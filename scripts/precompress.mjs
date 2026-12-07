#!/usr/bin/env node
/**
 * ============================================================================
 * B92 — ضغط مسبق لأصول البناء: Brotli (.br) + gzip (.gz)
 * ----------------------------------------------------------------------------
 * يمرّ على `.next/static` (CSS · JS · JSON …) وينتج بجوار كل ملف:
 *   file.css  →  file.css.br  (brotli q11)  +  file.css.gz (gzip -9)
 * لا يُلمس أي ملف أصلي، ولا يُعاد الضغط لو النسخة المضغوطة أحدث من المصدر.
 *
 * الاستخدام:
 *   node scripts/precompress.mjs          # بناء تدريجي
 *   node scripts/precompress.mjs --report # أرقام الحجم فقط بدون كتابة
 * ============================================================================
 */
import { existsSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join, extname, relative } from 'node:path';
import { brotliCompressSync, gzipSync, constants as zc } from 'node:zlib';

const ROOT = process.cwd();
const DIRS = ['.next/static'];
/** نضغط ما يستفيد فعلًا: نص ومصادر. الصور والوسائط تُترك كما هي. */
const TEXT = new Set(['.css', '.js', '.mjs', '.json', '.map', '.svg', '.txt', '.xml', '.html', '.woff', '.ttf']);
const SKIP = new Set(['.br', '.gz', '.woff2', '.png', '.jpg', '.jpeg', '.webp', '.avif', '.gif', '.ico', '.mp4', '.mp3']);

const report = process.argv.includes('--report');

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, out);
    else out.push({ path: p, size: st.size, mtime: st.mtimeMs });
  }
  return out;
}

let files = 0, skipped = 0, rawB = 0, brB = 0, gzB = 0, ms = 0;

for (const d of DIRS) {
  for (const f of walk(join(ROOT, d))) {
    const ext = extname(f.path);
    if (SKIP.has(ext) || !TEXT.has(ext)) { skipped++; continue; }
    if (f.size < 1024) { skipped++; continue; }

    const brPath = f.path + '.br';
    const gzPath = f.path + '.gz';
    const fresh = existsSync(brPath) && existsSync(gzPath)
      && statSync(brPath).mtimeMs >= f.mtime && statSync(gzPath).mtimeMs >= f.mtime;

    if (report) {
      rawB += f.size;
      if (existsSync(brPath)) brB += statSync(brPath).size;
      if (existsSync(gzPath)) gzB += statSync(gzPath).size;
      files++;
      continue;
    }
    if (fresh) {
      rawB += f.size; brB += statSync(brPath).size; gzB += statSync(gzPath).size; files++;
      continue;
    }

    const t0 = Date.now();
    const buf = await readFile(f.path);
    const br = brotliCompressSync(buf, {
      params: {
        [zc.BROTLI_PARAM_QUALITY]: 11,
        [zc.BROTLI_PARAM_LGWIN]: 24,
        [zc.BROTLI_PARAM_MODE]: ext === '.woff' || ext === '.ttf' ? zc.BROTLI_MODE_FONT : zc.BROTLI_MODE_TEXT,
      },
    });
    const gz = gzipSync(buf, { level: 9 });
    writeFileSync(brPath, br);
    writeFileSync(gzPath, gz);
    ms += Date.now() - t0;

    files++; rawB += f.size; brB += br.length; gzB += gz.length;
  }
}

const pct = (a, b) => (b ? (100 * a / b).toFixed(1) + '%' : '—');
console.log(
  `[precompress] ${files} ملفًا · خام ${(rawB / 1024).toFixed(0)}KB · ` +
  `br ${(brB / 1024).toFixed(0)}KB (${pct(brB, rawB)}) · gz ${(gzB / 1024).toFixed(0)}KB (${pct(gzB, rawB)})` +
  (report ? ' — تقرير فقط' : ` · ${skipped} متجاوَز · ${ms}ms`)
);
