'use client';

/** قائمة الدخل: صافي المبيعات، مجمل الربح، المصروفات، صافي الربح. */
import React, { useEffect, useState } from 'react';
import { RefreshCw, TrendingUp } from 'lucide-react';
import { Button } from '@/design/primitives/Button';
import DateField from '../DateField';
import ExportButtons from '../ExportButtons';
import PageHeader from '@/components/shell/PageHeader';
import DataTable from '@/design/primitives/table/DataTable';
import { NUM_CELL } from '@/design/primitives/table/numCell';
import { formatMoney } from '../money';

interface Data { from: string; to: string; totals: { netSales: string; grossProfit: string; operatingExpenses: string; netProfit: string } }

const day = (v: string) => (v ? new Date(v).toLocaleDateString('ar-EG-u-nu-latn', { day: '2-digit', month: 'long', year: 'numeric' }) : '—');
const money = (v: string | number) => formatMoney(v as string | number);
// التواريخ بالتوقيت المحلي — toISOString بيحوّل لـUTC ويرجّع يوم سابق في القاهرة
const localISO = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const yearStart = () => localISO(new Date(new Date().getFullYear(), 0, 1));

export default function IncomeStatementView() {
  const [data, setData] = useState<Data | null>(null);
  const [from, setFrom] = useState(yearStart());
  const [to, setTo] = useState(localISO(new Date()));
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      const res = await fetch(`/api/accounting/income-statement?from=${from}&to=${to}`, { cache: 'no-store' });
      const json = (await res.json()) as { success?: boolean; data?: Data };
      setData(json?.success && json.data ? json.data : null);
    } catch {
      setData(null);
    }
    setLoading(false);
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
  }, []);

  const cogs = data ? Number(data.totals.netSales) - Number(data.totals.grossProfit) : 0;
  const lines = data
    ? [
        { label: 'صافي المبيعات', value: data.totals.netSales, strong: false },
        { label: '(-) تكلفة البضاعة المباعة', value: cogs, strong: false },
        { label: 'مجمل الربح', value: data.totals.grossProfit, strong: true },
        { label: '(-) المصروفات التشغيلية', value: data.totals.operatingExpenses, strong: false },
        { label: 'صافي الربح', value: data.totals.netProfit, strong: true },
      ]
    : [];

  return (
    <div className="p-4 md:p-6" dir="rtl">
      <PageHeader
        icon={<TrendingUp />}
        title="قائمة الدخل"
        subtitle={`من ${day(from)} إلى ${day(to)}`}
        actions={
          <>
          <ExportButtons
            filename={`income-statement-${from}_${to}`}
            title="قائمة الدخل"
            subtitle={`من ${from} إلى ${to}`}
            columns={[
              { key: 'label', label: 'البند' },
              { key: 'value', label: 'القيمة', numeric: true },
            ]}
            rows={lines.map((l) => ({ label: l.label, value: l.value }))}
          />
          <DateField value={from} onChange={setFrom} label="is-from" />
          <DateField value={to} onChange={setTo} label="is-to" />
          <Button bare type="button" className="h-10 gap-1.5 rounded-[var(--p-px-10)] border border-[color:var(--sys-border)] px-3 text-xs text-[color:var(--sys-text-2)]" onClick={() => { setLoading(true); void load(); }}>
            <RefreshCw size={14} />
            تحديث
          </Button>
          </>
        }
      />

      {loading ? (
        <div className="text-sm text-[color:var(--sys-text-3)]">جاري التحميل…</div>
      ) : !data ? (
        <div className="rounded-[var(--r-card)] border border-[color:var(--sys-border)] bg-[color:var(--sys-surface)] p-8 text-center text-sm text-[color:var(--sys-text-2)]">تعذر تحميل القائمة</div>
      ) : (
        <DataTable<(typeof lines)[number]>
          autoPaginate={false}
          data={lines}
          keyExtractor={(l) => l.label}
          columns={[
            { key: 'label', header: 'البند', align: 'start', render: (l) => (l.strong ? <strong>{l.label}</strong> : l.label) },
            { key: 'value', header: 'القيمة', cellAlign: 'start', render: (l) => <span className={`${NUM_CELL}${l.strong ? ' font-bold' : ''}`}>{money(l.value)}</span> },
          ]}
        />
      )}
    </div>
  );
}
