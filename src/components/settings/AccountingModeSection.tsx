'use client';

/**
 * مفتاح «وضع مبسط / محاسبي» في الإعدادات.
 * التخزين في settings بمفتاح accounting_mode عبر putSetting (جلسة + CSRF)،
 * والافتراضي 'simple'. الترحيل المحاسبي شغال في الوضعين — المفتاح بيخفي الشاشات بس.
 */
import React, { useEffect, useState } from 'react';
import { Calculator, Check, Loader2 } from 'lucide-react';
import { putSetting } from '@/lib/client-csrf';
import { useToast } from '@/design/primitives/feedback/Toast';
import { Button } from '@/design/primitives/Button';

type Mode = 'simple' | 'full';

const OPTIONS: Array<{ key: Mode; title: string; description: string }> = [
  {
    key: 'simple',
    title: 'وضع مبسط',
    description: 'حسابات العملاء والموردين وكشوف الحساب والتحصيل من غير مصطلحات محاسبية.',
  },
  {
    key: 'full',
    title: 'وضع محاسبي',
    description: 'شجرة حسابات وقيود مزدوجة وميزان مراجعة وقوائم مالية، مع كل شاشات الوضع المبسط.',
  },
];

export default function AccountingModeSection() {
  const toast = useToast();
  const [mode, setMode] = useState<Mode>('simple');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<Mode | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch('/api/settings?key=accounting_mode', { cache: 'no-store' });
        const json = (await res.json().catch(() => null)) as
          | { success?: boolean; values?: Record<string, unknown> }
          | null;
        /* فشل القراءة لا يعني «مبسط»: الاختيار يفضل مقفولًا بدل كتابة
           وضع لم يُقرأ فوق المحفوظ. */
        if (!res.ok || !json?.success) return;
        if (alive) setMode(json.values?.accounting_mode === 'full' ? 'full' : 'simple');
      } catch {
        return;
      }
      if (alive) setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, []);

  const choose = async (next: Mode) => {
    if (next === mode || saving) return;
    setSaving(next);
    try {
      const res = await putSetting('accounting_mode', next);
      const json = res ? ((await res.json().catch(() => null)) as { success?: boolean } | null) : null;
      if (!res || !res.ok || !json?.success) throw new Error('فشل الحفظ');
      setMode(next);
      window.location.reload();
      toast.success?.(next === 'full' ? 'تم تفعيل الوضع المحاسبي' : 'تم الرجوع للوضع المبسط');
    } catch {
      toast.error?.('تعذر حفظ الوضع — حاول مرة أخرى');
    } finally {
      setSaving(null);
    }
  };

  return (
    <div dir="rtl">
      <div className="mb-4 flex items-start gap-3">
        <span className="mt-0.5 flex h-10 w-10 items-center justify-center rounded-[var(--r-control)] bg-[color:var(--sys-surface-3)] text-[color:var(--sys-text-2)]">
          <Calculator size={20} />
        </span>
        <div>
          <h3 className="text-sm font-bold text-[color:var(--sys-text)]">الوضع المحاسبي</h3>
          <p className="mt-1 text-xs leading-6 text-[color:var(--sys-text-2)]">
            الترحيل المحاسبي شغال في الوضعين، والوضع المبسط بيخفي شاشات الحسابات والقيود والتقارير بس — مفيش أي بيانات بتتمسح.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {OPTIONS.map((opt) => {
          const active = mode === opt.key;
          return (
            <Button
              bare
              key={opt.key}
              type="button"
              onClick={() => choose(opt.key)}
              disabled={loading || saving !== null}
              className={`relative flex flex-col items-start gap-2 rounded-[var(--r-card)] border p-4 text-right transition ${
                active ? 'border-[color:var(--sys-text-3)] bg-[color:var(--sys-surface-2)]' : 'border-[color:var(--sys-border)] bg-[color:var(--sys-surface)] hover:border-[color:var(--sys-border-strong)]'
              }`}
            >
              <span className="flex w-full items-center justify-between">
                <span className="text-sm font-bold text-[color:var(--sys-text)]">{opt.title}</span>
                {saving === opt.key ? (
                  <Loader2 size={16} className="animate-spin text-[color:var(--sys-text-3)]" />
                ) : active ? (
                  <span className="flex h-5 w-5 items-center justify-center rounded-[var(--p-px-999)] bg-[color:var(--sys-text-2)] text-[color:var(--sys-surface)]">
                    <Check size={12} />
                  </span>
                ) : null}
              </span>
              <span className="text-xs leading-6 text-[color:var(--sys-text-2)]">{opt.description}</span>
            </Button>
          );
        })}
      </div>
    </div>
  );
}
