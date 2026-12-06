import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return demoParams('detergents', 'customers');
}

import { CustomerDetailViewPage } from '@/sections/customers/pages';

export default async function DetergentsCustomerDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CustomerDetailViewPage id={id} sectionId="detergents" />;
}
