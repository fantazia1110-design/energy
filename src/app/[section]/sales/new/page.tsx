import type { SectionId } from '@/settings';
import { SalesFormPage } from '@/sections/pages';

export default async function SectionNewSalePage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <SalesFormPage sectionId={sectionId} title="فاتورة بيع جديدة" />;
}
