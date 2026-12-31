import type { SectionId } from '@/settings';
import { PosPage } from '@/sections/pages';

export default async function SectionPosPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <PosPage sectionId={sectionId} />;
}

