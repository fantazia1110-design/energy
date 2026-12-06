import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return demoParams('cosmetics', 'customers');
}

import { CustomerStatementViewPage } from '@/sections/customers/pages';

export default async function CosmeticsCustomerStatementPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CustomerStatementViewPage id={id} sectionId="cosmetics" />;
}
