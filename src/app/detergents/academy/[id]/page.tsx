import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return demoParams('detergents', 'academy');
}

import { AcademyLessonPage } from '@/sections/academy/pages';

export default async function DetergentsAcademyLessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AcademyLessonPage sectionId="detergents" id={id} />;
}
