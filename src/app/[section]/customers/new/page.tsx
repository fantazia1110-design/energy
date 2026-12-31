import type { SectionId } from '@/settings';
import { CustomerFormPage } from '@/sections/pages';

export default async function NewCustomerPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <CustomerFormPage sectionId={sectionId} />;
}
