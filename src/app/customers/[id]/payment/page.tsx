import { allDemoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return allDemoParams('customers');
}

import { CustomerPaymentViewPage } from '@/sections/customers/pages';

export default async function CustomerPaymentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CustomerPaymentViewPage id={id} />;
}
