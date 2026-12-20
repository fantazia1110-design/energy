import type { SectionId } from '@/config/sections';
import { SupplierFormPage } from '@/sections/suppliers/pages';

export default async function SectionSuppliersNewPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <SupplierFormPage sectionId={sectionId} />;
}
