import type { SectionId } from '@/config/sections';
import SalesInvoicesTabs, { type SalesInvoicesTab } from '@/components/sections/SalesInvoicesTabs';

/** الفواتير والمبيعات وقوائم الأسعار والفاتورة الإلكترونية في صفحة واحدة بتابات */
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ section: SectionId }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { section: sectionId } = await params;
  const { tab } = await searchParams;
  const initialTab: SalesInvoicesTab =
    tab === 'eta' || tab === 'price-lists' || tab === 'sales' ? tab : 'invoices';
  return <SalesInvoicesTabs sectionId={sectionId} initialTab={initialTab} />;
}
