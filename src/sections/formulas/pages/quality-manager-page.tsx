import QualityManagerView from '@/components/sections/views/QualityManagerView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for the formula quality manager. */
export function QualityManagerPage({ sectionId }: { sectionId?: SectionId }) {
  return <QualityManagerView sectionId={sectionId} />;
}

export default QualityManagerPage;
