import type { SectionId } from '@/config/sections';
import ChequesView from '@/components/sections/views/ChequesView';

/** صفحة الشيكات داخل القسم */
export default async function SectionChequesPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <ChequesView sectionId={sectionId} />;
}
