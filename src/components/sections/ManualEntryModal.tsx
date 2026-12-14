'use client';

/**
 * قيد يدوي متوازن: مستخدم بيختار حسابات مرحّلة ويوزّع مدين/دائن،
 * والخادم بيرفض أي قيد غير متوازن أو فيه حساب غير قابل للترحيل.
 */
import React, { useEffect, useMemo, useState } from 'react';
import Modal from '@/design/primitives/overlay/Modal';
import { Button } from '@/design/primitives/Button';
import DateField from './DateField';
import Select from '@/design/primitives/field/Select';
import { formatMoney } from './money';

interface AccountNode { id: string; code: string; name: string; isPostable: boolean; children: AccountNode[] }
interface Line { key: number; accountId: string; debit: string; credit: string; description: string }

const money = (v: string | number) => formatMoney(v);
const localISO = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

let seq = 1;
const emptyLine = (): Line => ({ key: seq++, accountId: '', debit: '', credit: '', description: '' });

export default function ManualEntryModal({
  isOpen,
  onClose,
  onSaved,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSaved?: (entryNumber: string) => void;
}) {
  const [accounts, setAccounts] = useState<{ value: string; label: string }[]>([]);
  const [date, setDate] = useState(localISO(new Date()));
  const [description, setDescription] = useState('');
  const [lines, setLines] = useState<Line[]>([emptyLine(), emptyLine()]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    /* تصفير رسائل الجلسة السابقة + تحميل دليل الحسابات: التنفيذ في ميكروتاسك حتى
       تفضل الكتابة في الحالة خارج مسار الـeffect المتزامن. */
    queueMicrotask(() => {
      setError('');
      setSaved(null);
    });
    fetch('/api/accounting/accounts', { cache: 'no-store' })
      .then((r) => r.json())
      .then((j: { success?: boolean; data?: { roots?: AccountNode[] } | AccountNode[] }) => {
        const roots = Array.isArray(j?.data) ? j.data : j?.data?.roots ?? [];
        const flat: { value: string; label: string }[] = [];
        const walk = (list: AccountNode[]) =>
          list.forEach((a) => {
            if (a.isPostable) flat.push({ value: a.id, label: `${a.code} — ${a.name}` });
            walk(a.children || []);
          });
        walk(roots);
        setAccounts(flat);
      })
      .catch(() => setError('تعذر تحميل الحسابات'));
  }, [isOpen]);

  const totals = useMemo(() => {
    const d = lines.reduce((s, l) => s + Number(l.debit || 0), 0);
    const c = lines.reduce((s, l) => s + Number(l.credit || 0), 0);
    return { d, c, diff: d - c };
  }, [lines]);

  const balanced = Math.abs(totals.diff) < 0.005 && totals.d > 0;
  const filled = lines.filter((l) => l.accountId && (Number(l.debit || 0) > 0 || Number(l.credit || 0) > 0));

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/accounting/journal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date,
          description,
          lines: filled.map((l) => ({
            accountId: l.accountId,
            debit: l.debit || '0',
            credit: l.credit || '0',
            description: l.description || description,
          })),
        }),
      });
      const j = (await res.json()) as { success?: boolean; error?: string; data?: { entryNumber?: string } };
      if (!res.ok || !j?.success) {
        setError(j?.error || 'تعذر حفظ القيد');
      } else {
        const num = j.data?.entryNumber || '';
        setSaved(num);
        onSaved?.(num);
        setLines([emptyLine(), emptyLine()]);
        setDescription('');
      }
    } catch {
      setError('تعذر الاتصال بالخادم');
    }
    setSaving(false);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="قيد يدوي"
      subtitle="مدين = دائن، والحسابات لازم تكون مرحّلة"
      size="xl"
      footer={
        <div className="flex items-center justify-between gap-2">
          <span className={`text-xs font-semibold ${balanced ? 'text-[color:var(--sys-success-text)]' : 'text-[color:var(--sys-danger-text)]'}`}>
            مدين {money(totals.d)} / دائن {money(totals.c)} {balanced ? '— متوازن' : `— الفرق ${money(totals.diff)}`}
          </span>
          <div className="flex items-center gap-2">
            <Button bare type="button" className="rounded-[var(--r-control)] border border-[color:var(--sys-border)] px-4 py-2 text-xs text-[color:var(--sys-text-2)]" onClick={onClose}>
              إغلاق
            </Button>
            <Button type="button" className="rounded-[var(--r-control)] px-4 py-2 text-xs" disabled={!balanced || saving || filled.length < 2} onClick={() => void save()}>
              {saving ? 'جاري الحفظ…' : 'حفظ القيد'}
            </Button>
          </div>
        </div>
      }
    >
      <div className="max-h-[58vh] space-y-3 overflow-y-auto pe-1 text-xs" dir="rtl">
        {error && <div className="rounded-[var(--r-control)] bg-[color:var(--sys-danger-soft)] px-3 py-2 text-[color:var(--sys-danger-text)]">{error}</div>}
        {saved && <div className="rounded-[var(--r-control)] bg-[color:var(--sys-success-soft)] px-3 py-2 text-[color:var(--sys-success-text)]">تم حفظ القيد {saved}</div>}

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[color:var(--sys-text-3)]">التاريخ</span>
          <DateField value={date} onChange={setDate} label="تاريخ القيد" />
        </div>

        <label className="block">
          <span className="mb-1 block text-[color:var(--sys-text-3)]">البيان</span>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="مثال: تسوية مخزون"
            className="h-9 w-full rounded-[var(--r-control)] border border-[color:var(--sys-border)] bg-[color:var(--sys-surface)] px-2 text-xs text-[color:var(--sys-text)]"
          />
        </label>

        <div className="space-y-2">
          {lines.map((l, idx) => (
            <div key={l.key} className="rounded-[var(--r-card)] border border-[color:var(--sys-border)] p-2">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-[var(--p-px-11)] font-semibold text-[color:var(--sys-text-3)]">سطر {idx + 1}</span>
                <Button
                  bare
                  type="button"
                  className="h-6 px-1 text-[var(--p-px-11)] text-[color:var(--sys-danger-text)]"
                  onClick={() => setLines((prev) => (prev.length > 2 ? prev.filter((x) => x.key !== l.key) : prev))}
                  aria-label="حذف السطر"
                >
                  حذف
                </Button>
              </div>
              <Select
                options={accounts}
                value={l.accountId}
                valueLabel={accounts.find((a) => a.value === l.accountId)?.label}
                onChange={(v) => setLines((prev) => prev.map((x) => (x.key === l.key ? { ...x, accountId: v } : x)))}
                placeholder="اختر حساب"
              />
              <div className="mt-2 grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="mb-1 block text-[var(--p-px-11)] text-[color:var(--sys-text-3)]">مدين</span>
                  <input
                    value={l.debit}
                    onChange={(e) => {
                      const v = e.target.value;
                      setLines((prev) => prev.map((x) => (x.key === l.key ? { ...x, debit: v, credit: v ? '' : x.credit } : x)));
                    }}
                    placeholder="0.00"
                    className="h-9 w-full rounded-[var(--r-control)] border border-[color:var(--sys-border)] bg-[color:var(--sys-surface)] px-2 text-left font-mono text-xs tabular-nums text-[color:var(--sys-text)]"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[var(--p-px-11)] text-[color:var(--sys-text-3)]">دائن</span>
                  <input
                    value={l.credit}
                    onChange={(e) => {
                      const v = e.target.value;
                      setLines((prev) => prev.map((x) => (x.key === l.key ? { ...x, credit: v, debit: v ? '' : x.debit } : x)));
                    }}
                    placeholder="0.00"
                    className="h-9 w-full rounded-[var(--r-control)] border border-[color:var(--sys-border)] bg-[color:var(--sys-surface)] px-2 text-left font-mono text-xs tabular-nums text-[color:var(--sys-text)]"
                  />
                </label>
              </div>
            </div>
          ))}
          <Button bare type="button" className="rounded-[var(--r-chip)] border border-[color:var(--sys-border)] px-3 py-1 text-[var(--p-px-11)] text-[color:var(--sys-text-2)]" onClick={() => setLines((prev) => [...prev, emptyLine()])}>
            + سطر
          </Button>
        </div>
      </div>
    </Modal>
  );
}
