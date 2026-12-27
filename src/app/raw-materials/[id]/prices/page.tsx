import { allDemoParams } from '@/lib/server';
/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
export const dynamicParams = true;

export function generateStaticParams() {
  return allDemoParams('raw-materials');
}

import { RawMaterialPricesPage as PricesViewPage } from '@/sections/pages';

export default function RawMaterialPricesPage() {
  return <PricesViewPage />;
}
