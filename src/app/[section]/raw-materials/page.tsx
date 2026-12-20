import type { SectionId } from '@/config/sections';
import RawMaterialsTabs from '@/components/sections/RawMaterialsTabs';

/** المواد الخام وأسعارها في صفحة واحدة بتابين — نفس الشاشتين بنفس الوظائف */
export default async function Page({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <RawMaterialsTabs sectionId={sectionId} initialTab="materials" />;
}
