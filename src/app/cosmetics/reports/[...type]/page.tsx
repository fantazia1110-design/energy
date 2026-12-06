import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return [{ type: ['summary'] }];
}

import { ReportDetailPage } from '@/sections/reports/pages';

export default async function CosmeticsReportDetailPage({
  params,
}: {
  params: Promise<{ type: string[] }>;
}) {
  const { type } = await params;
  return <ReportDetailPage sectionId="cosmetics" type={type?.[0] ?? ''} />;
}
