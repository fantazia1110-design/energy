import { RawMaterialsTabs } from '@/components/sections/shared';

/** المواد الخام وأسعارها في صفحة واحدة بتابين — نفس الشاشتين بنفس الوظائف */
export default function Page() {
  return <RawMaterialsTabs initialTab="materials" />;
}
