import type { SectionId } from '@/config/sections';
import { PosPage } from '@/sections/pos/pages';

export default async function SectionPosPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <PosPage sectionId={sectionId} />;
}

