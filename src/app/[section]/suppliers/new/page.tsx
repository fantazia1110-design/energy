import type { SectionId } from '@/settings';
import { SupplierFormPage } from '@/sections/pages';

export default async function SectionSuppliersNewPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <SupplierFormPage sectionId={sectionId} />;
}
