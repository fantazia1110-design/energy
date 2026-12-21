'use client';

/**
 * تكلفة وتسعير الطلبية + مسودات التسعير في صفحة واحدة بتابين.
 * كل تاب بيرندر الشاشة الأصلية بنفس وظائفها، و/formula-lab/drafts فاضل شغال.
 */
import PageTabs from '@/design/primitives/PageTabs';
import React, { useState } from 'react';
import { FileEdit, FlaskConical } from 'lucide-react';
import FormulaLabView from '@/components/sections/views/FormulaLabView';
import SavedOperatingFormulasView from '@/components/sections/views/SavedOperatingFormulasView';
import type {Formula} from '@/lib/formula-store';
import PricingDraftsView from '@/components/sections/views/PricingDraftsView';
import type { SectionId } from '@/config/sections';

export type FormulaLabTab = 'lab' | 'drafts' | 'saved';

export default function FormulaLabTabs({
  sectionId,
  initialTab = 'lab',
}: {
  sectionId?: SectionId;
  initialTab?: FormulaLabTab;
}) {
  const [openFormula,setOpenFormula]=useState<Formula|null>(null);
  const [tab, setTab] = useState<FormulaLabTab>(initialTab);
  const [visited, setVisited] = useState<Record<FormulaLabTab, boolean>>({ lab: initialTab === 'lab', drafts: initialTab === 'drafts',saved:initialTab==='saved' });
  const selectTab = (key: string) => {
    const next = key as FormulaLabTab;
    setVisited((previous) => ({ ...previous, [next]: true }));
    setTab(next);
  };
  const tabs: Array<{ key: FormulaLabTab; label: string; icon: React.ReactNode }> = [
    { key: 'lab', label: 'تسعير الطلبية', icon: <FlaskConical size={18} /> },
    {key:'saved',label:'التركيبات بالتشغيل',icon:<FlaskConical size={18}/>},
    { key: 'drafts', label: 'مسودات التسعير', icon: <FileEdit size={18} /> },
  ];
  const navigation = (
    <div className="formula-workspace-tabs">
      <PageTabs dock={false} tabs={tabs} active={tab} onChange={selectTab} ariaLabel="تسعير الطلبية ومسوداتها" />
    </div>
  );
  return (
    <div className="formula-lab-workspace">
      {visited.lab && <div className="pricing-tab-panel" hidden={tab !== 'lab'} inert={tab !== 'lab'}>
        <FormulaLabView openFormula={openFormula} sectionId={sectionId} navigation={navigation} active={tab === 'lab'} />
      </div>}
      {visited.saved && <div className="pricing-tab-panel" hidden={tab!=='saved'} inert={tab!=='saved'}><SavedOperatingFormulasView sectionId={sectionId} navigation={navigation} onOpen={formula=>{setOpenFormula(formula);selectTab('lab');}}/></div>}
      {visited.drafts && <div className="pricing-tab-panel" hidden={tab !== 'drafts'} inert={tab !== 'drafts'}>
        <PricingDraftsView sectionId={sectionId} navigation={navigation} active={tab === 'drafts'} />
      </div>}
    </div>
  );
}
