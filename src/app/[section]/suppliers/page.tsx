import type { SectionId } from '@/config/sections';
import { SuppliersListPage } from '@/sections/suppliers/pages';

/** صفحة الموردين داخل القسم */
export default async function SectionSuppliersPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <SuppliersListPage sectionId={sectionId} />;
}
