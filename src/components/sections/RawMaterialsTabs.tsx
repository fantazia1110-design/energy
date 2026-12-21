'use client';

/**
 * المواد الخام + أسعار الخامات في صفحة واحدة بتابين.
 * الدمج دمج مش حذف: كل تاب بيرندر الشاشة الأصلية بكل أعمدةها وإجراءاتها،
 * والمسار القديم /raw-materials/prices فاضل شغال ويفتح تاب الأسعار.
 */
import PageTabs from '@/design/primitives/PageTabs';
import React, { useState } from 'react';
import { FlaskConical, Layers } from 'lucide-react';
import RawMaterialsView from '@/components/sections/views/RawMaterialsView';
import RawMaterialPricesListView from '@/components/sections/views/RawMaterialPricesListView';
import { moduleCssVars, type SectionId } from '@/config/sections';

export type RawMaterialsTab = 'materials' | 'prices';

export default function RawMaterialsTabs({
  sectionId,
  initialTab = 'materials',
}: {
  sectionId?: SectionId;
  initialTab?: RawMaterialsTab;
}) {
  const [tab, setTab] = useState<RawMaterialsTab>(initialTab);
  const tabs: Array<{ key: RawMaterialsTab; label: string; icon: React.ReactNode }> = [
    { key: 'materials', label: 'المواد الخام', icon: <FlaskConical size={18} /> },
    { key: 'prices', label: 'أسعار الخامات', icon: <Layers size={18} /> },
  ];
  return (
    <div data-section="raw-materials" style={moduleCssVars('raw-materials')}>
      <PageTabs tabs={tabs} active={tab} onChange={(k) => setTab(k as RawMaterialsTab)} ariaLabel="المواد الخام وأسعارها" />
      {tab === 'materials' ? <RawMaterialsView sectionId={sectionId} /> : <RawMaterialPricesListView sectionId={sectionId} />}
    </div>
  );
}
