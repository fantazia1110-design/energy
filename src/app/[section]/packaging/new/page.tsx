import type { SectionId } from '@/settings';
import { PackagingPage } from '@/sections/pages';

export default async function SectionNewPackagingPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <PackagingPage sectionId={sectionId} openNew />;
}

