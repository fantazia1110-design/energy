import { allDemoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return allDemoParams('customers');
}

import { CustomerStatementViewPage } from '@/sections/customers/pages';

export default async function CustomerStatementPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CustomerStatementViewPage id={id} />;
}
