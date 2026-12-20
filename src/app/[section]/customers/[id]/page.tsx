import type { SectionId } from '@/config/sections';
import { demoParams } from '@/lib/demo-static-params';
import { SECTION_IDS } from '@/config/sections';

/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
export const dynamicParams = true;

export function generateStaticParams() {
  return SECTION_IDS.flatMap((section) => demoParams(section, 'customers').map((p) => ({ section, ...p })));
}

import { CustomerDetailViewPage } from '@/sections/customers/pages';

export default async function SectionCustomerDetailsPage({ params }: { params: Promise<{ section: SectionId; id: string }> }) {
  const { section: sectionId, id } = await params;
  return <CustomerDetailViewPage id={id} sectionId={sectionId} />;
}
