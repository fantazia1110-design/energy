'use client';

/**
 * تكلفة وتسعير الطلبية + مسودات التسعير في صفحة واحدة بتابين.
 * كل تاب بيرندر الشاشة الأصلية بنفس وظائفها، و/formula-lab/drafts فاضل شغال.
 */
import PageTabs from '@/design/primitives/PageTabs';
import React, { useState } from 'react';
import { FileEdit, FlaskConical } from 'lucide-react';
import FormulaLabView from '@/components/sections/views/FormulaLabView';
import PricingDraftsView from '@/components/sections/views/PricingDraftsView';
import type { SectionId } from '@/config/sections';

export type FormulaLabTab = 'lab' | 'drafts';

export default function FormulaLabTabs({
  sectionId,
  initialTab = 'lab',
}: {
  sectionId?: SectionId;
  initialTab?: FormulaLabTab;
}) {
  const [tab, setTab] = useState<FormulaLabTab>(initialTab);
  const tabs: Array<{ key: FormulaLabTab; label: string; icon: React.ReactNode }> = [
    { key: 'lab', label: 'تسعير الطلبية', icon: <FlaskConical size={18} /> },
    { key: 'drafts', label: 'مسودات التسعير', icon: <FileEdit size={18} /> },
  ];
  return (
    <div>
      <PageTabs tabs={tabs} active={tab} onChange={(k) => setTab(k as FormulaLabTab)} ariaLabel="تسعير الطلبية ومسوداتها" />
      {tab === 'lab' ? <FormulaLabView sectionId={sectionId} /> : <PricingDraftsView sectionId={sectionId} />}
    </div>
  );
}
