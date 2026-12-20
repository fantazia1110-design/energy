import type { SectionId } from '@/config/sections';
import { demoParams } from '@/lib/demo-static-params';
import { SECTION_IDS } from '@/config/sections';

/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
export const dynamicParams = true;

export function generateStaticParams() {
  return SECTION_IDS.flatMap((section) => demoParams(section, 'suppliers').map((p) => ({ section, ...p })));
}

import { SupplierDetailViewPage } from '@/sections/suppliers/pages';

export default async function SectionSupplierDetailsPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <SupplierDetailViewPage sectionId={sectionId} />;
}
