'use client';

import { useSearchParams } from 'next/navigation';
import type { SectionId } from '@/config/sections';
import { SalesInvoicesTabs, type SalesInvoicesTab } from '@/components/sections/shared';

/**
 * قارئ تاب الفواتير من الرابط في العميل.
 * قراءة التاب في الخادم (`await searchParams`) تجعل المسار ديناميكيًا
 * فيرفض التصدير الثابت توليده؛ القراءة هنا تبقي الهيكل ثابتًا
 * وتقرأ الرابط عند التشغيل في المتصفح (مع Suspense في الصفحة الأم).
 */
export function InvoicesTabsClient({ sectionId }: { sectionId: SectionId }) {
  const searchParams = useSearchParams();
  const tab = searchParams.get('tab');
  const initialTab: SalesInvoicesTab =
    tab === 'eta' || tab === 'price-lists' || tab === 'sales' ? tab : 'invoices';
  return <SalesInvoicesTabs sectionId={sectionId} initialTab={initialTab} />;
}
