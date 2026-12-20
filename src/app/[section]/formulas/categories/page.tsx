import type { SectionId } from '@/config/sections';
import { CategoryManagerPage } from '@/sections/formulas/pages';

/** صفحة إدارة التصنيفات (أقسام التركيبات) داخل القسم */
export default async function SectionCategoriesPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <CategoryManagerPage sectionId={sectionId} />;
}
