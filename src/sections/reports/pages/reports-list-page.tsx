import ReportsView from '@/components/sections/views/ReportsView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for the reports list. */
export function ReportsListPage({ sectionId }: { sectionId?: SectionId }) {
  return <ReportsView sectionId={sectionId} />;
}

export default ReportsListPage;
