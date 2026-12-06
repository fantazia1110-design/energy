import AcademyLessonView from '@/components/sections/views/AcademyLessonView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for an academy lesson. */
export function AcademyLessonPage({ sectionId, id }: { sectionId?: SectionId; id: string }) {
  return <AcademyLessonView sectionId={sectionId} id={id} />;
}

export default AcademyLessonPage;
