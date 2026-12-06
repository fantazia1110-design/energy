import RawMaterialsTabs from '@/components/sections/RawMaterialsTabs';

/** المواد الخام وأسعارها في صفحة واحدة بتابين — نفس الشاشتين بنفس الوظائف */
export default function Page() {
  return <RawMaterialsTabs sectionId="detergents" initialTab="materials" />;
}
