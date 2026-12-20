#!/usr/bin/env node
/**
 * إضافة وظيفة/صفحة جديدة بنفس شكل BRAVO — من غير شرح التصميم كل مرة.
 *
 * الاستخدام:
 *   node scripts/new-function.mjs <kind> <route> "<العنوان بالعربي>"
 *   kind: list | form | dashboard | pos | report | detail | settings
 *   مثال: node scripts/new-function.mjs list loyalty "نقاط الولاء"
 *
 * بيولّد ملفين بس:
 *   1) src/sections/<route>/pages/<route>-page.tsx  (الشاشة من القالب المركزي)
 *   2) src/app/[section]/<route>/page.tsx           (غلاف توجيه واحد لكل الأقسام)
 * فتظهر الصفحة في الأقسام الثلاثة بنفس الشكل والألوان تلقائيًا.
 * بعدها: أضف رابطها في src/config/navigation.ts وسطر بياناتها في الـ API إن لزم.
 */
import fs from 'node:fs';
import path from 'node:path';

const [kind, route, title] = process.argv.slice(2);
const KINDS = {
  list: { template: 'ListPageTemplate', from: '@/components/templates/ListPageTemplate', list: true },
  form: { template: 'FormPageTemplate', from: '@/components/templates/PageArchetypes', body: (t) => `<FormPageTemplate title="${t}" />` },
  dashboard: { template: 'DashboardTemplate', from: '@/components/templates/DashboardTemplate', body: (t) => `<DashboardTemplate title="${t}" />` },
  detail: { template: 'DetailPageTemplate', from: '@/components/templates/PageArchetypes', body: (t) => `<DetailPageTemplate title="${t}" />` },
  settings: { template: 'SettingsPageTemplate', from: '@/components/templates/PageArchetypes', body: (t) => `<SettingsPageTemplate title="${t}" />` },
  pos: { template: 'PosPage', from: '@/sections/pos/pages', body: () => `<PosPage sectionId={sectionId} />` },
  report: { template: 'ReportsListPage', from: '@/sections/reports/pages', body: () => `<ReportsListPage sectionId={sectionId} />` },
};
if (!KINDS[kind] || !route || !/^[a-z][a-z0-9-]*$/.test(route) || !title) {
  console.error('الاستخدام: node scripts/new-function.mjs <list|form|dashboard|pos|report|detail|settings> <route> "<العنوان>"');
  process.exit(1);
}
const name = route.split('-').map((s) => s[0].toUpperCase() + s.slice(1)).join('');
const pageFile = path.join('src/sections', route, 'pages', `${route}-page.tsx`);
const routeFile = path.join('src/app/[section]', route, 'page.tsx');
for (const f of [pageFile, routeFile]) {
  if (fs.existsSync(f)) { console.error(`موجود بالفعل: ${f}`); process.exit(1); }
}
const k = KINDS[kind];
fs.mkdirSync(path.dirname(pageFile), { recursive: true });
fs.mkdirSync(path.dirname(routeFile), { recursive: true });
const pageBody = k.list
  ? `'use client';

/** ${title} — شاشة قائمة من القالب المركزي، نفس شكل البرنامج تلقائيًا. */
import { useState } from 'react';
import { LayoutGrid } from 'lucide-react';
import ListPageTemplate from '@/components/templates/ListPageTemplate';
import { SECTIONS, type SectionId } from '@/config/sections';

export function ${name}Page({ sectionId }: { sectionId: SectionId }) {
  const [search, setSearch] = useState('');
  const section = SECTIONS[sectionId];
  return (
    <ListPageTemplate
      title="${title}"
      icon={LayoutGrid}
      color={section.color}
      colorLight={section.colorLight}
      search={{ value: search, onChange: setSearch }}
      columns={[{ key: 'name', header: 'الاسم', render: (row: { name: string }) => row.name }]}
      data={[]}
      keyExtractor={(row: { name: string }) => row.name}
    />
  );
}
export default ${name}Page;
`
  : `'use client';

/** ${title} — شاشة من القالب المركزي (${k.template})، نفس شكل البرنامج تلقائيًا. */
import { ${k.template} } from '${k.from}';
import type { SectionId } from '@/config/sections';

export function ${name}Page({ sectionId }: { sectionId: SectionId }) {
  return ${k.body(title)};
}
export default ${name}Page;
`;
fs.writeFileSync(pageFile, pageBody);
fs.writeFileSync(routeFile, `import type { SectionId } from '@/config/sections';
import { ${name}Page } from '@/sections/${route}/pages/${route}-page';

/** ${title} — غلاف واحد يخدم الأقسام الثلاثة. */
export default async function Page({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <${name}Page sectionId={sectionId} />;
}
`);
console.log(`اتعملت الصفحة في الأقسام الثلاثة: /detergents/${route} · /cosmetics/${route} · /perfumes/${route}`);
console.log(`الملفات: ${pageFile} + ${routeFile}`);
console.log('الخطوة الأخيرة: أضف رابطها في src/config/navigation.ts');
