'use client';

import React from 'react';
import { useSearchParams } from 'next/navigation';
import { LayoutGrid } from 'lucide-react';
import PageHeader from '@/components/shell/PageHeader';
import TemplateBlockView from '@/design/blocks/TemplateBlockView';
import { SECTION_TEMPLATES, SHARED_COMPONENTS } from '@/config/templates';
import { sectionColor, sectionStyleVars } from '@/config/sections';

/** كارت بلوك واحد — عنوانه + المكوّنات اللي بيستخدمها + العرض */
function Block({ section, block }: { section: (typeof SECTION_TEMPLATES)[number]; block: (typeof SECTION_TEMPLATES)[number]['blocks'][number] }) {
  return (
    <section id={`b-${section.key}-${block.id}`} className="card overflow-hidden w-full">
      <div className="card-header flex items-center justify-between gap-4 flex-wrap">
        <h2  className="tpl-auto-1">
          {block.title}
        </h2>
        <div className="flex items-center gap-2 flex-wrap">
          {block.uses.map((u) => (
            <code
              key={u}
              
             className="tpl-auto-2">
              {u}
            </code>
          ))}
        </div>
      </div>
      <div className="card-body">
        <TemplateBlockView section={section} block={block} />
      </div>
    </section>
  );
}

export default function TemplatesPage() {
  /* مصدر الحقيقة هو الـ query param — القائمة بتغيره والصفحة بتتبعه */
  const params = useSearchParams();
  const key = params.get('section');
  const active =
    key && SECTION_TEMPLATES.some((s) => s.key === key)
      ? key
      : SECTION_TEMPLATES[0].key;

  const section = SECTION_TEMPLATES.find((s) => s.key === active) ?? SECTION_TEMPLATES[0];
  /* نفس دالة الألوان اللي بتشغّل القائمة الجانبية والترويسة */
  const pal = sectionColor(section.key);
  const sc = pal.sc;

  return (
    <div
      data-page="templates"
      /* الاسكرول والعناصر بتاخد لون القسم المعروض.
         sectionStyleVars هي الدالة المركزية الوحيدة لألوان الأقسام في sections.ts
         (moduleCssVars متخصصة في الوحدات وما بتغطّش مفاتيح الأقسام دي). */
      // eslint-disable-next-line no-restricted-syntax -- مصدر الألوان المركزي في config/sections.ts
      style={sectionStyleVars(section.key) as React.CSSProperties}
    >
      <PageHeader
        icon={<LayoutGrid />}
        title="معرض القوالب الموحّدة"
        subtitle="كل صفحة قسم بتاخد مكوّناتها من نفس السجل — عدّل المكوّن، يتغيّر في كل البرنامج"
      />

      <div className="flex flex-col gap-6 tpl-auto-3" >
          {/* المكوّنات المشتركة — نفس السجل اللي كل الأقسام بتستخدمه */}
          <section className="card overflow-hidden w-full">
            <div className="card-header flex items-center justify-between gap-4 flex-wrap">
              <h2 className="tpl-auto-1">المكوّنات المشتركة</h2>
              <span className="tpl-auto-2">السجل الموحّد لكل الأقسام</span>
            </div>
            <div className="card-body flex flex-col gap-2">
              {SHARED_COMPONENTS.map((c) => (
                <div key={c.name} className="flex items-center justify-between gap-4 flex-wrap">
                  <code className="tpl-auto-2">{c.name}</code>
                  <span className="tpl-auto-2">{c.note}</span>
                  <code className="tpl-auto-2">{c.file}</code>
                </div>
              ))}
            </div>
          </section>

          {/* بلوكات القسم — دي الحاجات اللي بتظهر في القسم الحقيقي */}
          {[...section.blocks, ...(section.extra ?? [])].map((b) => (
            <Block key={b.id} section={section} block={b} />
          ))}
      </div>
    </div>
  );
}