import type { SectionId } from '@/config/sections';
import { CustomersListPage } from '@/sections/customers/pages';

/** صفحة العملاء داخل القسم */
export default async function SectionCustomersPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <CustomersListPage sectionId={sectionId} />;
}
