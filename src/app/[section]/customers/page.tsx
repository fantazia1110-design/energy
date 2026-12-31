import type { SectionId } from '@/settings';
import { CustomersListPage } from '@/sections/pages';

/** صفحة العملاء داخل القسم */
export default async function SectionCustomersPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <CustomersListPage sectionId={sectionId} />;
}
