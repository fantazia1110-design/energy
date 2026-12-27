import { allDemoParams } from '@/lib/server';
/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
export const dynamicParams = true;

export function generateStaticParams() {
  return allDemoParams('customers');
}

import { CustomerPaymentViewPage } from '@/sections/pages';

export default async function CustomerPaymentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CustomerPaymentViewPage id={id} />;
}
