import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return demoParams('detergents', 'customers');
}

import { CustomerFormPage } from '@/sections/customers/pages';

export default async function DetergentsCustomerEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CustomerFormPage id={id} sectionId="detergents" />;
}
