import Link from 'next/link';
import { SearchX } from 'lucide-react';
import EmptyState from '@/design/primitives/feedback/EmptyState';
import { CardShell } from '@/design/primitives/Card';
import { SECTION_IDS, SECTIONS } from '@/config/sections';

/**
 * صفحة غير موجودة — تظهر عند قسم غير صالح في المسار الديناميكي
 * ([section] layout يحوّل إليها بـ notFound) أو أي رابط خاطئ،
 * بنفس شكل صفحة «ليست لديك صلاحية» وألوان الأقسام الأصلية.
 */
export default function NotFoundPage() {
  return (
    <div className="min-h-screen grid place-items-center p-4" dir="rtl">
      <CardShell className="max-w-md w-full">
        <div className="card-body">
          <EmptyState
            icon={<SearchX size={32} />}
            title="الصفحة غير موجودة"
            description="الرابط الذي فتحته غير صحيح أو القسم غير موجود. ارجع للصفحة الرئيسية أو اختر قسمًا."
          />
          <div className="text-center mt-3 flex flex-wrap justify-center gap-3">
            <Link href="/">الصفحة الرئيسية</Link>
            {SECTION_IDS.map((id) => (
              <Link key={id} href={SECTIONS[id].basePath} className="font-bold">
                {SECTIONS[id].name}
              </Link>
            ))}
          </div>
        </div>
      </CardShell>
    </div>
  );
}
