/**
 * ============================================================================
 * BRAVO Control Wiring Test — تحقق آلي من ربط «التحكم المركزي» وقت التشغيل
 * ----------------------------------------------------------------------------
 * 1) افتراضيات `scripts/control-policy.mjs` لازم تطابق حرفيًا
 *    `src/design/system/control/runtime-defaults.ts`.
 * 2) تشفير النسخ AES-256-GCM: دورة كاملة (كتابة → قراءة) مع/بدون التشفير،
 *    وتوافق قراءة البLOBات القديمة غير المشفّرة.
 * 3) تكرار النسخ: تحويل ساعة/يوم/أسبوع لمللي ثانية + تجاوز البيئة.
 *
 * التشغيل: `npm run control:check` (لا يحتاج قاعدة بيانات ولا شبكة).
 * ============================================================================
 */
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const failures = [];
const check = (label, ok, extra = '') => {
  if (ok) console.log('  ✓ ' + label);
  else {
    failures.push(label + (extra ? ' — ' + extra : ''));
    console.error('  ✗ ' + label + (extra ? ' — ' + extra : ''));
  }
};

/* ── 1) تطابق الافتراضيات بين السكربتات والتطبيق ── */
const tsSource = readFileSync(new URL('../src/design/system/control/runtime-defaults.ts', import.meta.url), 'utf8');
const tsValue = (key) => {
  const m = new RegExp(`${key}:\\s*([^,\\n]+)`).exec(tsSource);
  if (!m) return null;
  const raw = m[1].trim();
  if (raw === 'true' || raw === 'false') return raw === 'true';
  const quoted = /^'([^']+)'/.exec(raw);
  if (quoted) return quoted[1];
  const num = Number(raw);
  return Number.isFinite(num) ? num : null;
};

const { CONTROL_DEFAULTS, BACKUP_FREQUENCY_MS, backupIntervalMs, backupEncryptionEnabled } = await import(
  './control-policy.mjs'
);

console.log('1) افتراضيات المحرك');
check('apiRateLimitPerMin = ' + CONTROL_DEFAULTS.apiRateLimitPerMin, tsValue('apiRateLimitPerMin') === CONTROL_DEFAULTS.apiRateLimitPerMin);
check('autoBackupFrequency = ' + CONTROL_DEFAULTS.autoBackupFrequency, tsValue('autoBackupFrequency') === CONTROL_DEFAULTS.autoBackupFrequency);
check('encryptBackupsAes256 = ' + CONTROL_DEFAULTS.encryptBackupsAes256, tsValue('encryptBackupsAes256') === CONTROL_DEFAULTS.encryptBackupsAes256);
check('syncImagesOffline = ' + CONTROL_DEFAULTS.syncImagesOffline, tsValue('syncImagesOffline') === CONTROL_DEFAULTS.syncImagesOffline);

/* ── 2) دورة تشفير كاملة ── */
console.log('2) تشفير النسخ AES-256-GCM');
const work = mkdtempSync(join(tmpdir(), 'bravo-control-'));
const roots = { encrypted: join(work, 'enc-root'), plain: join(work, 'plain-root') };
const sourceFile = join(work, 'sample.txt');
const sourceText = 'BRAVO backup round-trip\n' + 'x'.repeat(500) + '\n';
writeFileSync(sourceFile, sourceText, 'utf8');

for (const [mode, root, flag] of [
  ['مشفّر', roots.encrypted, '1'],
  ['غير مشفّر', roots.plain, '0'],
]) {
  process.env.BRAVO_BACKUP_ROOT = root;
  process.env.BRAVO_BACKUP_ENCRYPT = flag;
  const core = await import('./backup-core.mjs?' + flag); // نسخة مستقلة لكل جذر
  core.ensureLayout();
  const captured = core.captureFile(root, sourceFile);
  const roundTrip = core.readBlob(captured.sha);
  check(`${mode}: الملف يعود مطابقًا بايت ببايت`, roundTrip?.toString('utf8') === sourceText);
  const blobPath = join(root, 'blobs', captured.sha.slice(0, 2), captured.sha.slice(2, 4), captured.sha);
  const head = readFileSync(blobPath).subarray(0, 5).toString('ascii');
  check(`${mode}: بادئة الـblob ${head === 'BRVB1' ? 'BRVB1' : 'brotli'}`, flag === '1' ? head === 'BRVB1' : head !== 'BRVB1');
}

/* توافق خلفي: blob قديم غير مشفّر يُقرأ والتشفير مفعّل */
{
  const plainSha = createHash('sha256').update(Buffer.from(sourceText, 'utf8')).digest('hex');
  process.env.BRAVO_BACKUP_ROOT = roots.plain;
  process.env.BRAVO_BACKUP_ENCRYPT = '1';
  const core = await import('./backup-core.mjs?compat');
  const legacy = core.readBlob(plainSha);
  check('توافق: blob قديم غير مشفّر يُقرأ والتشفير مفعّل', legacy?.toString('utf8') === sourceText);
}

/* ── 3) تكرار النسخ ── */
console.log('3) تكرار النسخ التلقائي');
check('كل ساعة = 3600000', BACKUP_FREQUENCY_MS.hourly === 3_600_000);
check('يوميًا = 86400000', BACKUP_FREQUENCY_MS.daily === 86_400_000);
check('أسبوعيًا = 604800000', BACKUP_FREQUENCY_MS.weekly === 604_800_000);
const weekly = await backupIntervalMs({ envFrequency: 'weekly', fallbackMs: 600_000 });
check('تجاوز البيئة weekly يغلب المحرك', weekly.ms === 604_800_000 && weekly.source === 'env:frequency');
const policyDefault = await backupIntervalMs({ fallbackMs: 600_000 });
check('بلا قاعدة بيانات ⇒ افتراضي المحرك daily', policyDefault.frequency === CONTROL_DEFAULTS.autoBackupFrequency && policyDefault.ms === BACKUP_FREQUENCY_MS.daily);
const encDefault = await backupEncryptionEnabled();
check('بلا قاعدة بيانات ⇒ التشفير مفعّل (افتراضي المواصفة)', encDefault.enabled === CONTROL_DEFAULTS.encryptBackupsAes256);

rmSync(work, { recursive: true, force: true });

if (failures.length) {
  console.error('\n✗ control wiring: ' + failures.length + ' فشل');
  process.exit(1);
}
console.log('\n✓ control wiring: كل الفحوص نجحت (' + 4 + ' افتراضيات + تشفير + تكرار)');
