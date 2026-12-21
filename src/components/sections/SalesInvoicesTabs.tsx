'use client';

/**
 * صفحة واحدة للفواتير والمبيعات بتابين.
 *
 * الدمج دمج مش حذف: كل تاب بيرندر الشاشة الأصلية زي ما هي
 * (نفس الأعمدة ونفس الفلاتر ونفس الإجراءات)، فمفيش وظيفة بتضيع.
 * المسارين /sales و /invoices فاضلين شغالين وكل واحد بيفتح تابّه.
 */
import PageTabs from '@/design/primitives/PageTabs';
import React, { useState } from 'react';
import { FileCheck2, FileText, ShoppingCart, Tags } from 'lucide-react';
import InvoicesView from '@/components/sections/views/InvoicesView';
import SalesView from '@/components/sections/views/SalesView';
import PriceListsView from '@/components/sections/views/PriceListsView';
import EtaDocumentsView from '@/components/sections/views/EtaDocumentsView';
import type { SectionId } from '@/config/sections';

export type SalesInvoicesTab = 'invoices' | 'sales' | 'price-lists' | 'eta';

export default function SalesInvoicesTabs({
  sectionId,
  initialTab = 'invoices',
}: {
  sectionId?: SectionId;
  initialTab?: SalesInvoicesTab;
}) {
  const [tab, setTab] = useState<SalesInvoicesTab>(initialTab);
  const tabs: Array<{ key: SalesInvoicesTab; label: string; icon: React.ReactNode }> = [
    { key: 'invoices', label: 'الفواتير', icon: <FileText size={18} /> },
    { key: 'sales', label: 'المبيعات', icon: <ShoppingCart size={18} /> },
    { key: 'price-lists', label: 'قوائم الأسعار', icon: <Tags size={18} /> },
    { key: 'eta', label: 'الفاتورة الإلكترونية', icon: <FileCheck2 size={18} /> },
  ];

  return (
    <div>
      <PageTabs tabs={tabs} active={tab} onChange={(k) => setTab(k as SalesInvoicesTab)} ariaLabel="الفواتير والمبيعات" />
      {tab === 'invoices' ? (
        <InvoicesView sectionId={sectionId} />
      ) : tab === 'sales' ? (
        <SalesView sectionId={sectionId} />
      ) : tab === 'price-lists' ? (
        <PriceListsView sectionId={sectionId} />
      ) : (
        <EtaDocumentsView sectionId={sectionId} />
      )}
    </div>
  );
}
