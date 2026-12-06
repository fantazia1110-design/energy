import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return demoParams('cosmetics', 'invoices');
}

import { InvoiceDetailViewPage } from '@/sections/invoices/pages';

export default async function CosmeticsInvoiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <InvoiceDetailViewPage id={id} sectionId="cosmetics" />;
}
