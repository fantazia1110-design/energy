import type { SectionId } from '@/config/sections';
import { CustomerFormPage } from '@/sections/pages';

export default async function NewCustomerPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <CustomerFormPage sectionId={sectionId} />;
}
