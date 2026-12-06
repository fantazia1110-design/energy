'use client';

import Link from 'next/link';
import React from 'react';
import { buildSectionNav } from '@/config/navigation';
import type { SectionId } from '@/config/sections';
import Icon3d from './Icon3d';
import { ICON_3D } from '@/design/system/icons3d';

/** نغمة كل بطاقة (تدرّج خفيف) — بالتناوب زي موقع المرجع */
const TONES = ['blue', 'gold', 'pink', 'teal'] as const;

/**
 * «المجالات الرئيسية»: شبكة بطاقات (3 في الصف على الموبايل) بأيقونات ثلاثية كبيرة،
 * كل بطاقة رابط لصفحة موجودة فعلًا في قايمة القسم. لا روابط جديدة ولا تغيير صلاحيات.
 */
export default function SectionAreasGrid({ sectionId }: { sectionId: SectionId }) {
  const items = buildSectionNav(sectionId).filter((i) => ICON_3D[i.key]);
  return (
    <section className="areas" data-section-areas="">
      <h2 className="areas-title">الأقسام الرئيسية</h2>
      <div className="areas-grid">
        {items.map((item, i) => (
          <Link key={item.key} href={item.href} className={`area-card tone-${TONES[i % TONES.length]}`}>
            <span className="area-ico"><Icon3d name={item.key} /></span>
            <b>{item.label}</b>
          </Link>
        ))}
      </div>
    </section>
  );
}
