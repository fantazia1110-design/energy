import type { SectionId } from '@/settings';
import { RawMaterialFormPage } from '@/sections/pages';

export default async function SectionNewRawMaterialPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <RawMaterialFormPage sectionId={sectionId} />;
}
