#!/usr/bin/env node
/**
 * ============================================================================
 * B92 — سيرفر الإنتاج مع تفاوض ترميز: brotli أولًا ثم gzip
 * ----------------------------------------------------------------------------
 * لا يغيّر أي CSS ولا ترتيب الطبقات. كل ما يفعله:
 *
 *   1) يخدم `/_next/static/**` بنفسه من القرص، ويختار النسخة المضغوطة
 *      المناسبة حسب `Accept-Encoding`:
 *         br   → file.css.br     (Content-Encoding: br)
 *         gzip → file.css.gz     (Content-Encoding: gzip)
 *         لا شيء → الملف الأصلي    (بلا ترميز)
 *      مع `Cache-Control: public, max-age=31536000, immutable` و`Vary: Accept-Encoding`
 *      و`ETag` + دعم `304`.
 *
 *   2) يعترض صفحات HTML الصغيرة (≤ 256KB) ويضغطها brotli عند طلب العميل له،
 *      مع سقوط تلقائي إلى gzip (ضغط Next المدمج) لمن لا يدعم br.
 *
 *   3) أي مسار آخر يُمرَّر إلى Next كما هو (`handle`).
 *
 * الاستخدام:  PORT=3000 node scripts/serve.mjs
 * ============================================================================
 */
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, normalize, sep } from 'node:path';
import { brotliCompressSync, gunzipSync, inflateSync, constants as zc } from 'node:zlib';
import next from 'next';

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const ROOT = process.cwd();
const STATIC_ROOT = join(ROOT, '.next');
const MAX_HTML = 256 * 1024;

const TYPES = {
  '.css': 'text/css; charset=UTF-8',
  '.js': 'application/javascript; charset=UTF-8',
  '.mjs': 'application/javascript; charset=UTF-8',
  '.json': 'application/json; charset=UTF-8',
  '.map': 'application/json; charset=UTF-8',
  '.txt': 'text/plain; charset=UTF-8',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
};

const acceptsBr = (h = '') => /(^|,|\s)br(\s*;|,|$)/.test(h);
const acceptsGzip = (h = '') => /(^|,|\s)gzip(\s*;|,|$)/.test(h);

/* ── (1) أصول `_next/static` مع تفاوض الترميز ── */
function serveStatic(req, res, urlPath) {
  /* `/_next/static/chunks/x.css` → `.next/static/chunks/x.css` */
  const rel = normalize(urlPath.replace(/^\/_next/, '')).replace(/^(\.\.[/\\])+/, '');
  const file = join(STATIC_ROOT, rel);
  if (!file.startsWith(STATIC_ROOT + sep)) return false;
  if (!existsSync(file) || !statSync(file).isFile()) return false;

  const ext = extname(file).toLowerCase();
  const type = TYPES[ext] || 'application/octet-stream';
  const ae = req.headers['accept-encoding'] || '';

  /* النسخة المضغوطة تُستخدم فقط لو كانت أحدث من المصدر (تمنع تقديم محتوى قديم). */
  const srcTime = statSync(file).mtimeMs;
  const freshEnc = (p2) => existsSync(p2) && statSync(p2).mtimeMs >= srcTime;

  let chosen = { path: file, enc: null, immutable: true };
  if (acceptsBr(ae) && freshEnc(file + '.br')) chosen = { path: file + '.br', enc: 'br', immutable: true };
  else if (acceptsGzip(ae) && freshEnc(file + '.gz')) chosen = { path: file + '.gz', enc: 'gzip', immutable: true };
  /* العميل لا يقبل أي ضغط ⇒ نخدمه الملف الأصلي بلا ترميز (chosen الافتراضي). */

  const st = statSync(chosen.path);
  const etag = `W/"${st.size.toString(16)}-${Math.floor(st.mtimeMs).toString(16)}"`;
  const headers = {
    'Content-Type': type,
    'Content-Length': String(st.size),
    'Cache-Control': 'public, max-age=31536000, immutable',
    'Vary': 'Accept-Encoding',
    'ETag': etag,
    'Last-Modified': new Date(st.mtimeMs).toUTCString(),
  };
  if (chosen.enc) headers['Content-Encoding'] = chosen.enc;

  if (req.headers['if-none-match'] === etag) {
    res.writeHead(304, headers);
    res.end();
    return true;
  }
  res.writeHead(200, headers);
  if (req.method === 'HEAD') { res.end(); return true; }
  createReadStream(chosen.path).pipe(res);
  return true;
}

/* ── (2) ضغط HTML صغير بـbrotli عند الطلب ── */
function wrapHtml(res, req) {
  if (!acceptsBr(req.headers['accept-encoding'] || '')) return res;

  const origin = { writeHead: res.writeHead.bind(res), write: res.write.bind(res), end: res.end.bind(res) };
  let mode = 'buffer';            // buffer → (compress | passthrough)
  let buf = [];
  let total = 0;
  let status = 200;
  let head = {};

  const mergedHeaders = () => {
    const out = { ...res.getHeaders(), ...head };
    for (const k of Object.keys(out)) if (out[k] === undefined) delete out[k];
    return out;
  };
  const goPass = () => {
    mode = 'passthrough';
    origin.writeHead(status, mergedHeaders());
    if (buf.length) { origin.write(Buffer.concat(buf)); buf = []; }
  };

  res.writeHead = (code, headers) => { status = code; if (headers) head = headers; return res; };
  res.write = (chunk, enc, cb) => {
    if (typeof enc === 'function') { cb = enc; enc = undefined; }
    if (chunk) {
      if (mode === 'passthrough') return origin.write(chunk, enc, cb);
      const b = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, enc);
      buf.push(b); total += b.length;
      if (total > MAX_HTML) goPass();
    }
    if (cb) cb();
    return true;
  };
  res.end = (chunk, enc, cb) => {
    if (typeof enc === 'function') { cb = enc; enc = undefined; }
    if (chunk && mode === 'passthrough') return origin.end(chunk, enc, cb);

    if (mode === 'passthrough') { origin.end(); if (cb) cb(); return res; }
    if (chunk) { const b = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, enc); buf.push(b); total += b.length; }

    const body = Buffer.concat(buf);
    const h = mergedHeaders();
    const type = String(h['Content-Type'] || h['content-type'] || '');
    const hadEnc = String(h['Content-Encoding'] || h['content-encoding'] || '').toLowerCase();

    /* نضغط HTML فقط. حمولات RSC (text/x-component) تُترك كما هي: ضغطها يفسد
       prefetch الراوتر (ERR_CONTENT_DECODING_FAILED) بلا مكسب يُذكر — صفحة HTML هي الثقل الحقيقي.
       وإن كان Next قد ضغطها (gzip) نفكّها أولًا حتى لا يحدث ضغط مزدوج. */
    const textLike = /text\/html/i.test(type);
    const compressible = status === 200 && textLike && hadEnc !== 'br';

    /* غير نصّي (أو مضغوط مسبقًا) ⇒ نمرّره كما هو بلا أي فكّ أو إعادة ضغط. */
    if (!compressible) {
      mode = 'passthrough';
      origin.writeHead(status, h);
      origin.write(body);
      origin.end();
      if (cb) cb();
      return res;
    }

    let plain = body;
    try {
      if (hadEnc === 'gzip') plain = gunzipSync(body);
      else if (hadEnc === 'deflate') plain = inflateSync(body);
    } catch {
      /* جسم غير متوقّع: نمرّره كما هو بدل إفساده */
      mode = 'passthrough';
      origin.writeHead(status, h);
      origin.write(body);
      origin.end();
      if (cb) cb();
      return res;
    }

    if (plain.length < 1024) {
      mode = 'passthrough';
      origin.writeHead(status, h);
      origin.write(plain);
      origin.end();
      if (cb) cb();
      return res;
    }

    const out = brotliCompressSync(plain, {
      params: { [zc.BROTLI_PARAM_QUALITY]: 11, [zc.BROTLI_PARAM_MODE]: zc.BROTLI_MODE_TEXT },
    });
    delete h['Content-Length'];
    delete h['content-length'];
    delete h['Content-Encoding'];
    delete h['content-encoding'];
    h['Content-Encoding'] = 'br';
    h['Content-Length'] = String(out.length);
    h['Vary'] = h['Vary'] ? `${h['Vary']}, Accept-Encoding` : 'Accept-Encoding';
    mode = 'passthrough';
    origin.writeHead(status, h);
    origin.write(out);
    origin.end();
    if (cb) cb();
    return res;
  };
  return res;
}

const app = next({ dev: false, dir: ROOT });
await app.prepare();
const handle = app.getRequestHandler();

const server = createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  if (urlPath.startsWith('/_next/static/')) {
    if (serveStatic(req, res, urlPath)) return;
  }
  if (req.method === 'GET' || req.method === 'HEAD') wrapHtml(res, req);
  handle(req, res);
});

server.listen(PORT, HOST, () => {
  console.log(`[serve] BRAVO on http://${HOST}:${PORT} · brotli→gzip negotiation · immutable static`);
});
