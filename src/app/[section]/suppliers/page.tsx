import type { SectionId } from '@/settings';
import { SuppliersListPage } from '@/sections/pages';

/** صفحة الموردين داخل القسم */
export default async function SectionSuppliersPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <SuppliersListPage sectionId={sectionId} />;
}
