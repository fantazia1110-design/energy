import PricingDraftsView from '@/components/sections/views/PricingDraftsView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for the pricing drafts list. */
export function PricingDraftsPage({ sectionId }: { sectionId?: SectionId }) {
  return <PricingDraftsView sectionId={sectionId} />;
}

export default PricingDraftsPage;
