'use client';

import { useParams } from 'next/navigation';
import type { SectionId } from '@/config/sections';
import { SupplierFormPage } from '@/sections/suppliers/pages';

export default function SectionSuppliersIdEditPage() {
  const sectionId = useParams().section as SectionId;
  const params = useParams();
  const id = Array.isArray(params.id) ? params.id[0] : (params.id as string);
  return <SupplierFormPage id={id} sectionId={sectionId} />;
}
