
/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
export const dynamicParams = true;

export function generateStaticParams() {
  return [{ type: ['summary'] }];
}

import { ReportDetailPage, ReportsListPage } from '@/sections/reports/pages';

export default async function ReportsDetailPage({
  params,
}: {
  params: Promise<{ type: string[] }>;
}) {
  const { type } = await params;
  if (type?.length === 1 && type[0] === 'summary') return <ReportsListPage />;
  return <ReportDetailPage type={type?.length === 1 ? type[0] : ''} />;
}
