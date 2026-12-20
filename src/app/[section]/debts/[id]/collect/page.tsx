import type { SectionId } from '@/config/sections';
import View from './view';
import { demoParams } from '@/lib/demo-static-params';
import { SECTION_IDS } from '@/config/sections';

/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
export const dynamicParams = true;

export function generateStaticParams() {
  return SECTION_IDS.flatMap((section) => demoParams(section, 'debts').map((p) => ({ section, ...p })));
}

export default async function Page({ params }: { params: Promise<{ section: SectionId; id: string }> }) {
  return <View params={params} />;
}
