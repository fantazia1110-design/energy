/**
 * هيكل تحميل موحّد للتنقّل بين الصفحات.
 * بيفتح كـSuspense fallback من `loading.tsx` في جذر التطبيق وفي جذور الأقسام،
 * فالمستخدم بيشوف استجابة فورية بدل ما الصفحة القديمة تتجمّد لحد ما الجديدة تجهز.
 * كل القياسات من التوكنات (مفيش أرقام محلية).
 */
import Skeleton, { SkeletonText } from '@/design/primitives/feedback/Skeleton';

export default function RouteLoading({ label = 'جاري تحميل الشاشة…' }: { label?: string }) {
  return (
    <div className="space-y-[var(--sp-3)] p-[var(--sp-3)]" role="status" aria-live="polite">
      <span className="sr-only">{label}</span>
      <div className="rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-[var(--sp-3)]">
        <Skeleton height="var(--p-rem-1-6)" width="40%" radius="var(--r-chip)" />
        <div className="mt-[var(--sp-2)]">
          <SkeletonText lines={2} />
        </div>
      </div>
      <div className="grid gap-[var(--sp-3)] sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <div
            key={index}
            className="rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-[var(--sp-3)]"
          >
            <Skeleton height="var(--p-rem-1-2)" width="55%" radius="var(--r-chip)" />
            <div className="mt-[var(--sp-2)]">
              <SkeletonText lines={3} />
            </div>
          </div>
        ))}
      </div>
      <div className="rounded-[var(--r-card)] border border-[var(--border)] bg-[var(--surface)] p-[var(--sp-3)]">
        <SkeletonText lines={5} />
      </div>
    </div>
  );
}
