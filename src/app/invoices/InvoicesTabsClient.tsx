'use client';

import { useSearchParams } from 'next/navigation';
import { SalesInvoicesTabs, type SalesInvoicesTab } from '@/components/sections/shared';

/**
 * قارئ تاب الفواتير من الرابط في العميل (المسار المختصر ‎/invoices‎).
 * قراءة التاب في الخادم تجعل المسار ديناميكيًا فلا يقبلها التصدير الثابت؛
 * القراءة هنا تبقي الهيكل ثابتًا وتقرأ الرابط في المتصفح.
 */
export function InvoicesTabsClient() {
  const searchParams = useSearchParams();
  const tab = searchParams.get('tab');
  const initialTab: SalesInvoicesTab =
    tab === 'eta' || tab === 'price-lists' || tab === 'sales' ? tab : 'invoices';
  return <SalesInvoicesTabs initialTab={initialTab} />;
}
