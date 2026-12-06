import DebtsCollectView from '@/components/sections/views/DebtsCollectView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for the debt collection list. */
export function DebtsCollectPage({ sectionId }: { sectionId?: SectionId }) {
  return <DebtsCollectView sectionId={sectionId} />;
}

export default DebtsCollectPage;
