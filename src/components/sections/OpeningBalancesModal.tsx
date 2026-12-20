'use client';

/**
 * نافذة الأرصدة الافتتاحية: بتعرض اللي هيترحّل من القاعدة نفسها قبل أي كتابة،
 * وتاخد النقدية/البنك/المحافظ من المستخدم، وبعدين ترحّل قيد واحد.
 */
import React, { useEffect, useState } from 'react';
import Modal from '@/design/primitives/overlay/Modal';
import { Button } from '@/design/primitives/Button';
import { Checkbox } from '@/design/primitives/field/ChoiceFields';
import { formatMoney } from './money';

interface PartyRow { id: string; name: string; balance: string; inGl: string; opening: string }
interface Preview {
  ar: { total: string; rows: PartyRow[] };
  ap: { total: string; rows: PartyRow[] };
  inventory: { products: string; raw: string; packaging: string; total: string };
  alreadyPosted: { id: string; entryNumber: string; entryDate: string } | null;
}

const money = (v: string | number) => formatMoney(v);

export default function OpeningBalancesModal({
  isOpen,
  onClose,
  onPosted,
}: {
  isOpen: boolean;
  onClose: () => void;
  onPosted?: () => void;
}) {
  const [preview, setPreview] = useState<Preview | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [cash, setCash] = useState('');
  const [bank, setBank] = useState('');
  const [wallet, setWallet] = useState('');
  const [includeInventory, setIncludeInventory] = useState(true);

  useEffect(() => {
    if (!isOpen) return;
    let alive = true;
    /* حالة التحميل والتصفير في ميكروتاسك — لا setState متزامن داخل effect */
    queueMicrotask(() => {
      if (!alive) return;
      setLoading(true);
      setError('');
    });
    fetch('/api/accounting/opening', { cache: 'no-store' })
      .then((r) => r.json())
      .then((j: { success?: boolean; data?: Preview; error?: string }) => {
        if (!alive) return;
        if (j?.success && j.data) setPreview(j.data);
        else setError(j?.error || 'تعذر حساب الأرصدة الافتتاحية');
      })
      .catch(() => alive && setError('تعذر الاتصال بالخادم'))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [isOpen]);

  const post = async () => {
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/accounting/opening', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cash, bank, wallet, includeInventory }),
      });
      const j = (await res.json()) as { success?: boolean; error?: string; data?: { entryNumber?: string } };
      if (!res.ok || !j?.success) {
        setError(j?.error || 'تعذر ترحيل الأرصدة الافتتاحية');
      } else {
        onPosted?.();
        onClose();
      }
    } catch {
      setError('تعذر الاتصال بالخادم');
    }
    setSaving(false);
  };

  const disabled = !!preview?.alreadyPosted;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="الأرصدة الافتتاحية"
      subtitle="قيد واحد يفتح الدفاتر على أرصدة العملاء والموردين الحالية"
      size="xl"
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button bare type="button" className="rounded-[var(--r-control)] border border-[color:var(--sys-border)] px-4 py-2 text-xs text-[color:var(--sys-text-2)]" onClick={onClose}>
            إلغاء
          </Button>
          <Button type="button" className="rounded-[var(--r-control)] px-4 py-2 text-xs" disabled={disabled || saving || loading} onClick={() => void post()}>
            {saving ? 'جاري الترحيل…' : 'ترحيل القيد الافتتاحي'}
          </Button>
        </div>
      }
    >
      <div className="max-h-[58vh] space-y-3 overflow-y-auto pe-1 text-xs" dir="rtl">
        {loading && <div className="text-[color:var(--sys-text-3)]">جاري حساب الأرصدة…</div>}
        {error && <div className="rounded-[var(--r-control)] bg-[color:var(--sys-danger-soft)] px-3 py-2 text-[color:var(--sys-danger-text)]">{error}</div>}

        {preview && (
          <>
            {preview.alreadyPosted && (
              <div className="rounded-[var(--r-control)] bg-[color:var(--sys-warning-soft)] px-3 py-2 text-[color:var(--sys-warning-text)]">
                الأرصدة الافتتاحية اترحّلت قبل كده في القيد {preview.alreadyPosted.entryNumber}. لو محتاج تعديلها، اعكس القيد الأول.
              </div>
            )}

            <div className="rounded-[var(--r-card)] border border-[color:var(--sys-border)]">
              <div className="flex items-center justify-between border-b border-[color:var(--sys-surface-3)] px-3 py-2">
                <span className="text-[color:var(--sys-text-2)]">حساب العملاء (1200) — {preview.ar.rows.length} عميل</span>
                <span className="font-mono tabular-nums text-[color:var(--sys-text)]">{money(preview.ar.total)}</span>
              </div>
              <div className="flex items-center justify-between px-3 py-2">
                <span className="text-[color:var(--sys-text-2)]">حساب الموردون (2100) — {preview.ap.rows.length} مورد</span>
                <span className="font-mono tabular-nums text-[color:var(--sys-text)]">{money(preview.ap.total)}</span>
              </div>
            </div>

            <label className="flex items-center gap-2 text-[color:var(--sys-text-2)]">
              <Checkbox bare checked={includeInventory} onChange={setIncludeInventory} />
              ترحيل تقدير المخزون: منتجات {money(preview.inventory.products)} — خامات {money(preview.inventory.raw)} — عبوات {money(preview.inventory.packaging)} (إجمالي {money(preview.inventory.total)})
            </label>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 [&>*]:min-w-0">
              <label className="block">
                <span className="mb-1 block text-[color:var(--sys-text-3)]">النقدية بالصندوق</span>
                <input
                  value={cash}
                  onChange={(e) => setCash(e.target.value)}
                  placeholder="0.00"
                  className="h-9 w-full rounded-[var(--r-control)] border border-[color:var(--sys-border)] bg-[color:var(--sys-surface)] px-2 text-left font-mono text-xs tabular-nums text-[color:var(--sys-text)]"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[color:var(--sys-text-3)]">البنك</span>
                <input
                  value={bank}
                  onChange={(e) => setBank(e.target.value)}
                  placeholder="0.00"
                  className="h-9 w-full rounded-[var(--r-control)] border border-[color:var(--sys-border)] bg-[color:var(--sys-surface)] px-2 text-left font-mono text-xs tabular-nums text-[color:var(--sys-text)]"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[color:var(--sys-text-3)]">المحافظ الإلكترونية</span>
                <input
                  value={wallet}
                  onChange={(e) => setWallet(e.target.value)}
                  placeholder="0.00"
                  className="h-9 w-full rounded-[var(--r-control)] border border-[color:var(--sys-border)] bg-[color:var(--sys-surface)] px-2 text-left font-mono text-xs tabular-nums text-[color:var(--sys-text)]"
                />
              </label>
            </div>

            <p className="text-[var(--p-px-11)] leading-5 text-[color:var(--sys-text-3)]">
              الفرق بيقفل على حساب 3900 «أرصدة افتتاحية». اللي اترحّل بالفعل في الدفتر لنفس الطرف مش بيتكرر،
              فحساب 1200 و2100 بيطلعوا مطابقين لكشوف الحساب بعد الترحيل.
            </p>
          </>
        )}
      </div>
    </Modal>
  );
}
