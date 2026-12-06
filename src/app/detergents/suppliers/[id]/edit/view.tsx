'use client';

import { useParams } from 'next/navigation';
import { SupplierFormPage } from '@/sections/suppliers/pages';

export default function DetergentsSuppliersIdEditPage() {
  const params = useParams();
  const id = Array.isArray(params.id) ? params.id[0] : (params.id as string);
  return <SupplierFormPage id={id} sectionId="detergents" />;
}
