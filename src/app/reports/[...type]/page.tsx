
export const dynamicParams = false;

export function generateStaticParams() {
  return [{ type: ['summary'] }];
}

import { ReportDetailPage } from '@/sections/reports/pages';

export default async function ReportsDetailPage({
  params,
}: {
  params: Promise<{ type: string[] }>;
}) {
  const { type } = await params;
  return <ReportDetailPage type={type?.[0] ?? ''} />;
}
