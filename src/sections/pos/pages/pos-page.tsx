import PosView from '@/components/sections/views/PosView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for the point-of-sale screen. */
export function PosPage({ sectionId }: { sectionId?: SectionId }) {
  return <PosView sectionId={sectionId} />;
}

export default PosPage;
