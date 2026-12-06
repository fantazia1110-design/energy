/**
 * يُشغّل السيرفر المستقل (.next/standalone) ويحمّل متغيرات البيئة من .env.local
 * بدون طباعة أي أسرار على الشاشة.
 */
import { spawn } from 'node:child_process';
import { readFileSync, existsSync, cpSync, rmSync } from 'node:fs';

/* نسخة standalone لازم تحتوي أصول الواجهة (.next/static + public)،
   وأي `next build` جديد بيولّد مجلد standalone من غيرهم. هنا نزامنهم
   تلقائيًا قبل التشغيل عشان الصفحات تفتح بالتصميم بدل ما الـcss/js يرجعوا 404. */
if (!existsSync('.next/standalone/server.js')) {
  console.error('[start-standalone] مفيش بناء standalone. شغّل `npm run build` الأول.');
  process.exit(1);
}
try {
  for (const [src, dst] of [
    ['.next/static', '.next/standalone/.next/static'],
    ['public', '.next/standalone/public'],
  ]) {
    if (!existsSync(src)) continue;
    rmSync(dst, { recursive: true, force: true });
    cpSync(src, dst, { recursive: true });
  }
} catch (err) {
  console.error('[start-standalone] فشل نسخ الأصول الثابتة:', err?.message || err);
}

const env = { ...process.env };
try {
  const raw = readFileSync('.env.local', 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const m = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/.exec(line);
    if (!m) continue;
    const key = m[1];
    let value = m[2];
    // إزالة الاقتباسات المحيطة إن وُجدت
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (!(key in env)) env[key] = value;
  }
} catch (err) {
  console.error('[start-standalone] لم يُقرأ .env.local:', err?.message || err);
  process.exit(1);
}

const child = spawn(process.execPath, ['.next/standalone/server.js'], {
  stdio: 'inherit',
  env,
});
child.on('exit', (code) => process.exit(code ?? 1));
