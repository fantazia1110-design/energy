import type { SectionId } from '@/config/sections';
import { demoParams } from '@/lib/demo-static-params';
import { SECTION_IDS } from '@/config/sections';

/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
export const dynamicParams = true;

export function generateStaticParams() {
  return SECTION_IDS.map((section) => ({ section, type: ['summary'] }));
}

import { ReportDetailPage, ReportsListPage } from '@/sections/reports/pages';

export default async function SectionReportDetailPage({
  params,
}: {
  params: Promise<{ section: SectionId; type: string[] }>;
}) {
  const { section: sectionId, type } = await params;
  // «summary» هي صفحة التقارير نفسها (الملخص)، وأي مقاطع إضافية بعد نوع
  // التقرير رابط غير صالح — لا نتجاهلها ونعرض تقريرًا لم يُطلب.
  if (type?.length === 1 && type[0] === 'summary') return <ReportsListPage sectionId={sectionId} />;
  return <ReportDetailPage sectionId={sectionId} type={type?.length === 1 ? type[0] : ''} />;
}
