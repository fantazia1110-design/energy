import CategoryManagerView from '@/components/sections/views/CategoryManagerView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for the formula category manager. */
export function CategoryManagerPage({ sectionId }: { sectionId?: SectionId }) {
  return <CategoryManagerView sectionId={sectionId} />;
}

export default CategoryManagerPage;
