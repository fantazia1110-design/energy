import PurchasesView, { type PurchasesTab } from '@/components/sections/views/PurchasesView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for all purchases tabs. */
export function PurchasesPageView({
  sectionId,
  defaultTab,
  initialCreate,
}: {
  sectionId?: SectionId;
  defaultTab?: PurchasesTab;
  initialCreate?: boolean;
}) {
  return <PurchasesView sectionId={sectionId} defaultTab={defaultTab} initialCreate={initialCreate} />;
}

export default PurchasesPageView;
