#!/usr/bin/env node
/**
 * حارس النظام المركزي: يمنع رجوع تكرار الأقسام الثلاثة.
 * - صفحات الأقسام تعيش مرة واحدة في src/app/[section]/ فقط.
 * - الاستثناء الوحيد: src/app/detergents/settings/control (مركز التحكم).
 * - كل نوع صفحة في templates له قالب موجود.
 */
import fs from 'node:fs';
import path from 'node:path';

const errors = [];
for (const section of ['cosmetics', 'perfumes']) {
  if (fs.existsSync(path.join('src/app', section))) {
    errors.push(`مجلد قسم مكرر رجع: src/app/${section} — الصفحات في src/app/[section] فقط`);
  }
}
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
if (fs.existsSync('src/app/detergents')) {
  for (const f of walk('src/app/detergents')) {
    if (f !== path.join('src/app/detergents/settings/control/page.tsx')) {
      errors.push(`ملف قسم خارج [section]: ${f}`);
    }
  }
}
const recipes = fs.readFileSync('src/config/templates.ts', 'utf8');
for (const m of recipes.slice(recipes.indexOf('PAGE_RECIPES')).matchAll(/file: '([^']+)'/g)) {
  if (!fs.existsSync(m[1])) errors.push(`قالب وصفة غير موجود: ${m[1]}`);
}

for (const old of ['src/config/page-recipes.ts','src/config/component-registry.ts']) {
  if (fs.existsSync(old)) errors.push(`سجل قديم رجع: ${old} — السجلات مدمجة في templates.ts و design/registry.ts`);
}
const nav = fs.readFileSync('src/config/navigation.ts','utf8');
if (/colorClass:\s*'/.test(nav)) errors.push('ألوان تنقل مكتوبة في navigation.ts — مكانها NAV_COLOR_CLASSES في sections.ts');
if (errors.length) {
  console.error('[central-guard] فشل:\n' + errors.map((e) => `  ✖ ${e}`).join('\n'));
  process.exit(1);
}
console.log('[central-guard] OK — مسار قسم واحد، وقوالب كل أنواع الصفحات موجودة');
