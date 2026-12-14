'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { Check } from 'lucide-react';
import { ALL_SECTION_THEMES, SECTION_THEMES, isSectionNavigable } from '@/design/system/control/sections';
import { SectionIcon } from '@/design/control/icons';

/**
 * دليل الأقسام — الجزء الوحيد اللي كان مستقل في `ThemeStudio` القديم.
 * ---------------------------------------------------------------------------
 * التعديل بقى في مكانه الطبيعي: ألوان الأقسام الستة بتتعدّل من صفوف محرك
 * «الثيمات والألوان» فوق (specs.ts → deptColor*)، واللوحة الكاملة من
 * «مصدر اللون الواحد». الشاشة دي **قراءة وتنقّل بس** — مفيش حقل لون هنا،
 * فمفيش مصدر تاني للقيم.
 */
export default function SectionsDirectory() {
  const router = useRouter();

  return (
    <div>
      <div className="cc-note">
        <Check size={13} aria-hidden /> ثيم واحد موحّد للبرنامج كله — التمييز اللوني بيجي من
        <span className="cc-color-code"> لون القسم </span>
        اللي بيسري على الهيدر والأزرار والبطاقات والجداول والنوافذ والقوائم المنسدلة.
      </div>

      <div className="cc-section-head">
        <h3>دليل الأقسام — 17 قسمًا</h3>
        <span className="cc-chip">اضغط أي بطاقة للانتقال إلى القسم</span>
      </div>

      <div className="cc-sections">
        {ALL_SECTION_THEMES.map((s) => (
          <button
            key={s.id}
            type="button"
            className="cc-section"
            style={{ '--sec-accent': s.accent } as React.CSSProperties}
            onClick={() => {
              if (isSectionNavigable(s.id)) router.push(s.route);
            }}
            title={isSectionNavigable(s.id) ? `الانتقال إلى ${s.nameAr}` : `${s.nameAr} — شاشة قادمة`}
            aria-disabled={!isSectionNavigable(s.id)}
          >
            <span className="cc-section-icon">
              <SectionIcon name={s.icon} size={15} />
            </span>
            <div className="cc-section-name">{s.nameAr}</div>
            <div className="cc-section-route">{s.route}</div>
            <div className="cc-section-dots">
              {/* لون واحد لكل قسم — مفيش درجات فاتحة/غامقة جانبه */}
              <span className="cc-section-dot" style={{ background: s.accent }} />
            </div>
          </button>
        ))}
      </div>

      <div className="cc-section-head">
        <h3>الأقسام الأساسية</h3>
        <span className="cc-chip">{SECTION_THEMES.length} قسمًا</span>
      </div>
      <div className="cc-card">
        <div className="cc-settings">
          {SECTION_THEMES.map((s) => (
            <div className="cc-row" key={s.id}>
              <div className="cc-row-label">
                <div className="cc-row-name">
                  <SectionIcon name={s.icon} size={14} /> {s.nameAr}
                </div>
                <div className="cc-row-code">{s.route}</div>
              </div>
              <div className="cc-section-dots" aria-hidden>
                <span className="cc-section-dot" style={{ background: s.accent }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="cc-note cc-mt">
        المصدر الوحيد لألوان الأقسام هو
        <span className="cc-color-code"> src/design/system/control/sections.ts </span>
        (مقروء من لوحة <span className="cc-color-code">--p-*</span>) — لا يكتب أي مكوّن لونه بنفسه.
      </div>
    </div>
  );
}
