import type { SectionId } from '@/config/sections';
import { QualityManagerPage } from '@/sections/pages';

/** صفحة إدارة الجودات داخل القسم */
export default async function SectionQualitiesPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <QualityManagerPage sectionId={sectionId} />;
}
