'use client';

import { useParams } from 'next/navigation';
import type { SectionId } from '@/config/sections';
import { RawMaterialFormPage } from '@/sections/raw-materials/pages';

export default function SectionEditRawMaterialPage() {
  const sectionId = useParams().section as SectionId;
  const params = useParams();
  const id = Array.isArray(params.id) ? params.id[0] : (params.id as string);
  return <RawMaterialFormPage id={id} sectionId={sectionId} />;
}
