import { notFound } from 'next/navigation';
import { SECTION_IDS, isSectionId } from '@/config/sections';

/**
 * مسار قسم واحد لكل الأقسام الثلاثة — بدل ثلاث نسخ من كل صفحة.
 * الشكل والمحتوى من مكوّنات src/sections نفسها؛ هنا فقط التحقق من القسم.
 */
// القسم غير المعروف يُرفض صراحة في الأسفل عبر notFound — لذا لا قيد على [id] الفرعية
// حتى تُولّد صفحات التفاصيل عند الطلب لأي معرّف (UUID حقيقي أو معرّف تجريبي).
export const dynamicParams = true;

export function generateStaticParams() {
  return SECTION_IDS.map((section) => ({ section }));
}

export default async function SectionLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!isSectionId(section)) notFound();
  return <>{children}</>;
}
