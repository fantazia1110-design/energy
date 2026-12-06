import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return demoParams('detergents', 'customers');
}

import { CustomerPaymentViewPage } from '@/sections/customers/pages';

export default async function DetergentsCustomerPaymentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CustomerPaymentViewPage id={id} sectionId="detergents" />;
}
