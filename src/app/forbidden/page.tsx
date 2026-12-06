import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import EmptyState from '@/design/primitives/feedback/EmptyState';
import { CardShell } from '@/design/primitives/Card';

export default function ForbiddenPage() {
  return (
    <div className="min-h-screen grid place-items-center p-4" dir="rtl">
      <CardShell className="max-w-md w-full">
        <div className="card-body">
          <EmptyState
            icon={<ShieldAlert size={32} />}
            title="ليست لديك صلاحية لهذه الصفحة"
            description="اطلب من مدير النظام إضافة الصلاحية، أو ارجع للصفحة الرئيسية."
          />
          <div className="text-center mt-3">
            <Link href="/">الصفحة الرئيسية</Link>
          </div>
        </div>
      </CardShell>
    </div>
  );
}
