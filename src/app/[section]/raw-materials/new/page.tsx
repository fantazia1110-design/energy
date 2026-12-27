import type { SectionId } from '@/config/sections';
import { RawMaterialFormPage } from '@/sections/pages';

export default async function SectionNewRawMaterialPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <RawMaterialFormPage sectionId={sectionId} />;
}
