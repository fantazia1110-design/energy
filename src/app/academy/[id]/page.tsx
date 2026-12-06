import { allDemoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return allDemoParams('academy');
}

import { AcademyLessonPage as AcademyLessonPageView } from '@/sections/academy/pages';

export default async function AcademyLessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AcademyLessonPageView id={id} />;
}
