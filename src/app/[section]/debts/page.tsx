import type { SectionId } from '@/settings';
import { DebtsListPage } from '@/sections/pages';

/** صفحة الديون داخل القسم */
export default async function SectionDebtsPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <DebtsListPage sectionId={sectionId} />;
}
