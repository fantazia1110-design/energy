import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return demoParams('perfumes', 'invoices');
}

import { InvoiceDetailViewPage } from '@/sections/invoices/pages';

export default async function PerfumesInvoiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <InvoiceDetailViewPage id={id} sectionId="perfumes" />;
}
