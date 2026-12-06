import PackagingView from '@/components/sections/views/PackagingView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for the packaging list. */
export function PackagingPage({ sectionId, openNew }: { sectionId?: SectionId; openNew?: boolean }) {
  return <PackagingView sectionId={sectionId} openNew={openNew} />;
}

export default PackagingPage;
