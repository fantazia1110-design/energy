import ReportDetailView from '@/components/sections/views/ReportDetailView';
import type { SectionId } from '@/config/sections';

/** Thin section-owned page wrapper for a single report view. */
export function ReportDetailPage({ sectionId, type }: { sectionId?: SectionId; type: string }) {
  return <ReportDetailView sectionId={sectionId} type={type} />;
}

export default ReportDetailPage;
