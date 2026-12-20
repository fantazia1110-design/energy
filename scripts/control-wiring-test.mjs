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
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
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

/* ── 4) مطابقة مواصفة المحركات: 10 محركات · 52 إعدادًا · تسميات عربي/إنجليزي ── */
console.log('4) مواصفة المحركات (specs.ts)');
{
  const ts = (await import('typescript')).default;
  const src = readFileSync(new URL('../src/design/system/control/specs.ts', import.meta.url), 'utf8');
  const js = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, verbatimModuleSyntax: false },
  }).outputText;
  /* specs.ts بيستورد لوحة الألوان المولَّدة — نترجمها كمان جوه مجلد الاختبار
     عشان الاختبار يفضل معزول عن aliases المشروع (@/...). */
  const paletteSrc = readFileSync(new URL('../src/design/system/palette.ts', import.meta.url), 'utf8');
  const paletteJs = ts.transpileModule(paletteSrc, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, verbatimModuleSyntax: false },
  }).outputText;
  writeFileSync(join(work, 'palette.mjs'), paletteJs, 'utf8');
  const specsFile = join(work, 'specs.mjs');
  writeFileSync(specsFile, js.replaceAll("'@/design/system/palette'", "'./palette.mjs'"), 'utf8');
  const { ENGINES, DEFAULT_SETTINGS_SPECS } = await import(pathToFileURL(specsFile).href);

  const EXPECTED_ENGINES = [
    'layout', 'theme', 'animation', 'visual_effects', 'table_grid',
    'media', 'localization', 'currency_units', 'permissions_workflow', 'security_backup',
  ];
  const EXPECTED_COUNTS = {
    layout: 4, theme: 8, animation: 10, visual_effects: 3, table_grid: 4,
    media: 3, localization: 3, currency_units: 12, permissions_workflow: 4, security_backup: 6,
  };

  check('عدد المحركات = 10', ENGINES.length === 10, String(ENGINES.length));
  check('ترتيب/أسماء المحركات مطابق للمواصفة', JSON.stringify(ENGINES.map((e) => e.id)) === JSON.stringify(EXPECTED_ENGINES));
  check('كل محرك له عنوان عربي وإنجليزي ووصف', ENGINES.every((e) => e.labelAr && e.labelEn && e.descriptionAr));
  check('عدد الإعدادات = 57', DEFAULT_SETTINGS_SPECS.length === 57, String(DEFAULT_SETTINGS_SPECS.length));

  const actual = {};
  for (const spec of DEFAULT_SETTINGS_SPECS) actual[spec.engine] = (actual[spec.engine] || 0) + 1;
  check(
    'توزيع الإعدادات لكل محرك مطابق (4·8·10·3·4·3·3·12·4·6)',
    JSON.stringify(actual) === JSON.stringify(EXPECTED_COUNTS),
    JSON.stringify(actual),
  );

  const duplicates = DEFAULT_SETTINGS_SPECS
    .map((s2) => `${s2.engine}.${s2.key}`)
    .filter((id, i, all) => all.indexOf(id) !== i);
  check('مفيش مفتاح مكرر داخل نفس المحرك', duplicates.length === 0, duplicates.slice(0, 3).join(', '));

  const missingLabels = DEFAULT_SETTINGS_SPECS.filter((s2) => !s2.labelAr?.trim() || !s2.labelEn?.trim());
  check('كل إعداد له تسمية عربية وإنجليزية', missingLabels.length === 0, missingLabels.map((x) => x.key).join(', '));

  const badDefaults = DEFAULT_SETTINGS_SPECS.filter((s2) => s2.defaultValue === undefined || s2.defaultValue === null || s2.defaultValue === '');
  check('كل إعداد له قيمة افتراضية معلنة', badDefaults.length === 0, badDefaults.map((x) => x.key).join(', '));

  const badNumbers = DEFAULT_SETTINGS_SPECS.filter((s2) => {
    if (s2.type !== 'number') return false;
    const v = Number(s2.defaultValue);
    return !Number.isFinite(v) || !Number.isFinite(s2.min) || !Number.isFinite(s2.max) || s2.min >= s2.max || v < s2.min || v > s2.max;
  });
  check('كل إعداد رقمي: افتراضي داخل الحد الأدنى/الأقصى', badNumbers.length === 0, badNumbers.map((x) => x.key).join(', '));

  const badSelects = DEFAULT_SETTINGS_SPECS.filter(
    (s2) => s2.type === 'select' && (!Array.isArray(s2.options) || s2.options.length < 2 || !s2.options.some((o2) => o2.value === s2.defaultValue) || s2.options.some((o2) => !o2.labelAr)),
  );
  check('كل قائمة اختيارات: خيارات معلنة والافتراضي واحد منها', badSelects.length === 0, badSelects.map((x) => x.key).join(', '));

  const badColors = DEFAULT_SETTINGS_SPECS.filter((s2) => s2.type === 'color' && !/^#[0-9a-f]{6}$/i.test(String(s2.defaultValue)));
  check('كل إعداد لون: hex من ست خانات', badColors.length === 0, badColors.map((x) => x.key).join(', '));

  /* كل مفتاح لازم يكون مذكور خارج specs.ts (policyBool / policyNumber / policyChoice / ربط مباشر) */
  const sources = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|tsx)$/.test(entry.name) && !full.endsWith('specs.ts')) sources.push(readFileSync(full, 'utf8'));
    }
  };
  walk(new URL('../src', import.meta.url).pathname);
  const corpus = sources.join('\n');
  const unbound = DEFAULT_SETTINGS_SPECS.filter((s2) => !corpus.includes(`'${s2.key}'`));
  check('كل الإعدادات الـ57 مربوطة بمكان حقيقي خارج specs.ts', unbound.length === 0, unbound.map((x) => x.engine + '.' + x.key).join(', '));
}

rmSync(work, { recursive: true, force: true });

if (failures.length) {
  console.error('\n✗ control wiring: ' + failures.length + ' فشل');
  process.exit(1);
}
console.log('\n✓ control wiring: كل الفحوص نجحت (افتراضيات + تشفير + تكرار + مواصفة 57 إعدادًا)');
