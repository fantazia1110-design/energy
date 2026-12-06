'use client';

import { useParams } from 'next/navigation';
import { RawMaterialFormPage } from '@/sections/raw-materials/pages';

export default function DetergentsEditRawMaterialPage() {
  const params = useParams();
  const id = Array.isArray(params.id) ? params.id[0] : (params.id as string);
  return <RawMaterialFormPage id={id} sectionId="detergents" />;
}
