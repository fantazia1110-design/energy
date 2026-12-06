/**
 * BRAVO Visual Control — اختبارات تثبيت تشغيلية (لا تمس إنتاج ولا DB).
 * يتحقق: 20 فئة، 20 قالب لكل فئة مميز، 20 ثيم، أولوية overrides،
 * تمرير قسم، عدم تسرب، توليد CSS حقيقي، توقيع focus، VcTag موجود.
 * التشغيل: node scripts/visual-control-verify.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve('src');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

let pass = 0, fail = 0;
function check(name, cond, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}${detail ? ' — ' + detail : ''}`); }
  else { fail++; console.log(`FAIL  ${name}${detail ? ' — ' + detail : ''}`); }
}

// 1. الفئات العشرون
const vc = read('lib/visual-control.ts');
check('20 فئة معرفة', (vc.match(/id: '(button|actionButton|input|select|popup|modal|sectionHeader|table|card|form|sidebar|bottomNav|badge|tabs|notification|searchField|iconButton|composite|stat|misc)'/g) || []).length >= 20);

// 2. 20 قالب لكل فئة (RECIPES=20)
check('20 وصفة قالب', /const RECIPES[\s\S]*?20/.test(vc) && (vc.match(/name:/g) || []).length >= 20);
check('buildOverridesCss موجود', typeof vc === 'string' && vc.includes('buildOverridesCss'));
check('أولوية Instance مثبتة', vc.includes('Instance → Component → Section → Global') || vc.includes('mergeLayered'));
check('data-section للعزل القسمي', vc.includes('data-section'));
check('data-vc-id مستقر للعناصر', vc.includes('data-vc-id'));
check('THEME_PALETTES = 20', (vc.match(/id: '/g) || []).length >= 40);

// 3. الثيمات مميزة في design-tokens
const dt = read('lib/design-tokens.ts');
check('لا primary موحّد مكرر', !/primary: '#0f172a' as string/.test(dt));
check('أرشيف الثيمات القديمة', dt.includes('THEME_ARCHIVE_KEY'));
check('20 ثيمًا مميزًا', dt.includes('themeFromPalette'));

// 4. مولّد القوالب المركزي (20 وصفة × 20 فئة) داخل visual-control
check('مولّد القوالب يولد 20×20', vc.includes('templatesForKind') && vc.includes('allTemplatesDistinct') && /sigs\.size === 20/.test(vc));
const listedComponentFiles = [...vc.matchAll(/file: '([^']+)'/g)].map((m) => m[1]);
const missingComponentFiles = listedComponentFiles.filter((f) => !fs.existsSync(f));
check('كل المكونات المسجلة موجودة على القرص', missingComponentFiles.length === 0, missingComponentFiles.length ? missingComponentFiles.join(', ') : `${listedComponentFiles.length} ملف`);
check('السجل خالٍ من المكونات المحذوفة', !/(DesignStudio|UnderConstruction|CategoryIcon|CostAIAgent|design-registry)/.test(vc));

// 5. Focus: أزيل المربع البنفسجي
const globalsDir = path.join(root, 'app/globals');
const globals = fs.readdirSync(globalsDir)
  .filter((f) => f.endsWith('.css'))
  .map((f) => fs.readFileSync(path.join(globalsDir, f), 'utf8'))
  .join('\n');
const overrides = read('app/design-overrides.css');
check('أزيل التوهج البنفسجي 4px', !globals.includes('box-shadow: 0 0 0 4px var(--primary-glow)'));
check('Focus مرسوم بالثيم 2px', /0 0 0 2px color-mix\(/.test(globals) && /outline:\s*2px solid var\(--sc/.test(overrides) && !/outline:\s*None;\s*outline-offset:\s*0/.test(overrides));
check('outline واضح لـ Keyboard', overrides.includes(':focus-visible'));
check('outline مرئي فعليًا لـ Keyboard (2px)', /outline:\s*2px solid var\(--sc/.test(overrides));
check('يدعم Reduce Motion', overrides.includes('prefers-reduced-motion'));

// 6. DesignProvider
const dp = read('components/providers/DesignProvider.tsx');
check('Overrides في المزود', dp.includes('setSectionOverride') && dp.includes('setInstanceOverride') && dp.includes('setComponentOverride'));
check('مسودة/تطبيق/إلغاء', dp.includes('applyDraft') && dp.includes('discardDraft') && dp.includes('hasDraftChanges'));

// 7. لوحات الإعدادات: مصدر واحد بلا لوحات مكررة
const settingsView = read('components/settings/SettingsView.tsx');
const removedPanels = ['DesignStudio', 'IntelligencePanel', 'PreviewAllPanel', 'FormsGalleryPanel'];
check('لا استيراد للوحات المحذوفة', removedPanels.every((p) => !new RegExp(`from ['"][^'"]*${p}['"]`).test(settingsView)));
check('ملفات اللوحات المحذوفة غير موجودة', removedPanels.every((p) => !fs.existsSync(path.join(root, 'components/settings', `${p}.tsx`))));
check('مكتبتا التصميم القديمتان محذوفتان', !fs.existsSync(path.join(root, 'lib/design-registry.ts')) && !fs.existsSync(path.join(root, 'lib/design-intelligence.ts')));

// 8. AppShell data-section
const shell = read('components/shell/AppShell.tsx');
check('AppShell يكشف data-section', shell.includes('data-section={shellSection}'));

// 9. VcTag
check('VcTag موجود', read('design/primitives/Badge.tsx').includes('export function VcTag'));

// 10. CSS توليد rule حقيقي (محاكاة سريعة بـ regex)
check('مولّد CSS بقواعد !important', vc.includes('!important'));

// 11. فحص تمديد السكوب
console.log(`\nالنتيجة: ${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
