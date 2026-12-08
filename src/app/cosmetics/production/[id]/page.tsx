import { demoParams } from '@/lib/demo-static-params';

/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
export const dynamicParams = true;

export function generateStaticParams() {
  return demoParams('cosmetics', 'production');
}

import { ProductionDetailPage } from '@/sections/production/pages';

export default async function CosmeticsProductionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProductionDetailPage sectionId="cosmetics" id={id} />;
}
