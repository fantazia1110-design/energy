import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return demoParams('cosmetics', 'academy');
}

import { AcademyLessonPage } from '@/sections/academy/pages';

export default async function CosmeticsAcademyLessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AcademyLessonPage sectionId="cosmetics" id={id} />;
}
