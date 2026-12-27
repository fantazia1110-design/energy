import type { SectionId } from '@/config/sections';
import { SectionDashboard } from '@/components/shell';

export default async function Page({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <SectionDashboard sectionId={sectionId} />;
}
