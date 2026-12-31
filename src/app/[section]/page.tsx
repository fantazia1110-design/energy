import type { SectionId } from '@/settings';
import { SectionDashboard } from '@/components/shell';

export default async function Page({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <SectionDashboard sectionId={sectionId} />;
}
