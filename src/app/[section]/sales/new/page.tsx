import type { SectionId } from '@/config/sections';
import { SalesFormPage } from '@/sections/pages';

export default async function SectionNewSalePage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <SalesFormPage sectionId={sectionId} title="فاتورة بيع جديدة" />;
}
