import SalesInvoicesTabs, { type SalesInvoicesTab } from '@/components/sections/SalesInvoicesTabs';

/** الفواتير والمبيعات وقوائم الأسعار والفاتورة الإلكترونية في صفحة واحدة بتابات */
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const initialTab: SalesInvoicesTab =
    tab === 'eta' || tab === 'price-lists' || tab === 'sales' ? tab : 'invoices';
  return <SalesInvoicesTabs initialTab={initialTab} />;
}
