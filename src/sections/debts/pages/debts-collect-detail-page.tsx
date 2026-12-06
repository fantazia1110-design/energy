import DebtsCollectDetailView from '@/components/sections/views/DebtsCollectDetailView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for a debt collection detail. */
export function DebtsCollectDetailPage({ sectionId, debtId }: { sectionId?: SectionId; debtId?: string }) {
  return <DebtsCollectDetailView sectionId={sectionId} debtId={debtId} />;
}

export default DebtsCollectDetailPage;
