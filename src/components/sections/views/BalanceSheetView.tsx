'use client';

/** الميزانية العمومية: الأصول مقابل الخصوم والحقوق وأرباح الفترة. */
import React, { useEffect, useState } from 'react';
import { RefreshCw, Landmark } from 'lucide-react';
import { Button } from '@/design/primitives/Button';
import DateField from '../DateField';
import ExportButtons from '../ExportButtons';
import PageHeader from '@/components/shell/PageHeader';
import DataTable from '@/design/primitives/table/DataTable';
import { StatusBadge } from '@/design/primitives/Badge';
import { NUM_CELL } from '@/design/primitives/table/numCell';
import { formatMoney } from '../money';

interface Data { asOf: string; assets: string; liabilities: string; equity: string; profit: string; totalRight: string; balanced: boolean }
const day = (v: string) => (v ? new Date(v).toLocaleDateString('ar-EG-u-nu-latn', { day: '2-digit', month: 'long', year: 'numeric' }) : '—');
const money = (v: string | number) => formatMoney(v as string | number);

export default function BalanceSheetView() {
  const [data, setData] = useState<Data | null>(null);
  const [asOf, setAsOf] = useState(new Date().toISOString().slice(0, 10));
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const requestKey = asOf;
  const loading = loadedKey !== requestKey;

  const load = async () => {
    try {
      const res = await fetch(`/api/accounting/balance-sheet?asOf=${asOf}`, { cache: 'no-store' });
      const json = (await res.json()) as { success?: boolean; data?: Data };
      setData(json?.success && json.data ? json.data : null);
    } catch {
      setData(null);
    }
    setLoadedKey(requestKey);
  };

  useEffect(() => {
    /* نبدأ الطلب في الميكروتاسك التالي: التحميل عملية خارجية، والكتابة في الحالة بتحصل بعد await
       فمفيش setState متزامن جوه الـeffect (ولا رندر متسلسل). */
    let alive = true;
    Promise.resolve().then(() => {
      if (alive) void load();
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asOf]);

  return (
    <div className="p-4 md:p-6" dir="rtl">
      <PageHeader
        icon={<Landmark />}
        title="الميزانية العمومية"
        subtitle={`حتى ${day(asOf)}`}
        actions={
          <>
          <ExportButtons
            filename={`balance-sheet-${asOf}`}
            title="الميزانية العمومية"
            subtitle={`حتى ${asOf}`}
            columns={[
              { key: 'label', label: 'البند' },
              { key: 'value', label: 'القيمة', numeric: true },
            ]}
            rows={data ? [
              { label: 'إجمالي الأصول', value: data.assets },
              { label: 'الخصوم', value: data.liabilities },
              { label: 'حقوق الملكية', value: data.equity },
              { label: 'أرباح الفترة', value: data.profit },
              { label: 'الإجمالي', value: data.totalRight },
            ] : []}
          />
          <DateField value={asOf} onChange={setAsOf} label="bs-asof" />
          <Button bare type="button" className="h-10 gap-1.5 rounded-[var(--p-px-10)] border border-[color:var(--sys-border)] px-3 text-xs text-[color:var(--sys-text-2)]" onClick={() => { setLoadedKey(null); void load(); }}>
            <RefreshCw size={14} />
            تحديث
          </Button>
          </>
        }
      />

      {loading ? (
        <div className="text-sm text-[color:var(--sys-text-3)]">جاري التحميل…</div>
      ) : !data ? (
        <div className="rounded-[var(--r-card)] border border-[color:var(--sys-border)] bg-[color:var(--sys-surface)] p-8 text-center text-sm text-[color:var(--sys-text-2)]">تعذر تحميل الميزانية</div>
      ) : (
        <>
          <div className="mb-3">
            <StatusBadge
              tone={data.balanced ? 'green' : 'red'}
              label={data.balanced ? 'الميزانية متوازنة: الأصول = الخصوم + الحقوق + أرباح الفترة' : 'الميزانية غير متوازنة — راجع القيود'}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <DataTable<{ label: string; value: string; strong?: boolean }>
              autoPaginate={false}
              data={[{ label: 'إجمالي الأصول', value: data.assets, strong: true }]}
              keyExtractor={(r) => r.label}
              columns={[
                { key: 'label', header: 'الأصول', align: 'start', render: (r) => r.label },
                { key: 'value', header: 'القيمة', cellAlign: 'start', render: (r) => <span className={NUM_CELL}>{money(r.value)}</span> },
              ]}
            />
            <DataTable<{ label: string; value: string; strong?: boolean }>
              autoPaginate={false}
              data={[
                { label: 'الخصوم', value: data.liabilities },
                { label: 'حقوق الملكية', value: data.equity },
                { label: 'أرباح الفترة', value: data.profit },
                { label: 'الإجمالي', value: data.totalRight, strong: true },
              ]}
              keyExtractor={(r) => r.label}
              columns={[
                { key: 'label', header: 'الخصوم والحقوق', align: 'start', render: (r) => (r.strong ? <strong>{r.label}</strong> : r.label) },
                { key: 'value', header: 'القيمة', cellAlign: 'start', render: (r) => <span className={`${NUM_CELL}${r.strong ? ' font-bold' : ''}`}>{money(r.value)}</span> },
              ]}
            />
          </div>
        </>
      )}
    </div>
  );
}
