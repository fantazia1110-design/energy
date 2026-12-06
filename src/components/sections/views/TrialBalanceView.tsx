'use client';

/** ميزان المراجعة: مدين ودائن لكل حساب مرحّل + فحص التوازن. */
import React, { useEffect, useState } from 'react';
import { RefreshCw, Scale, ArrowUpRight, ArrowDownRight, ListOrdered } from 'lucide-react';
import { Button } from '@/design/primitives/Button';
import PageHeader from '@/components/shell/PageHeader';
import DataTable from '@/design/primitives/table/DataTable';
import StatRow from '@/design/primitives/StatRow';
import { StatCard } from '@/design/primitives/Card';
import { StatusBadge } from '@/design/primitives/Badge';
import DateField from '../DateField';
import ExportButtons from '../ExportButtons';
import { NUM_CELL } from '@/design/primitives/table/numCell';
import { formatMoney } from '../money';

interface Row { code: string; name: { ar?: string } | null; type: string; d: string; c: string }
interface Data { asOf: string; rows: Row[]; totals: { debit: string; credit: string }; balanced: boolean }

const money = (v: string | number) => formatMoney(v as string | number);

export default function TrialBalanceView() {
  const [data, setData] = useState<Data | null>(null);
  const [asOf, setAsOf] = useState(new Date().toISOString().slice(0, 10));
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const requestKey = asOf;
  const loading = loadedKey !== requestKey;

  const load = async () => {
    try {
      const res = await fetch(`/api/accounting/trial-balance?asOf=${asOf}`, { cache: 'no-store' });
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

  type TbRow = Row & { total?: boolean };
  const tableRows: TbRow[] = data
    ? [...data.rows, { code: '', name: { ar: 'الإجمالي' }, type: '', d: data.totals.debit, c: data.totals.credit, total: true }]
    : [];

  return (
    <div className="p-4 md:p-6" dir="rtl">
      <PageHeader
        icon={<Scale />}
        title="ميزان المراجعة"
        subtitle="أرصدة كل الحسابات حتى تاريخ محدد"
        actions={
          <>
            <ExportButtons
              filename={`trial-balance-${asOf}`}
              title="ميزان المراجعة"
              subtitle={`حتى ${asOf}`}
              columns={[
                { key: 'code', label: 'الكود' },
                { key: 'name', label: 'الحساب' },
                { key: 'debit', label: 'مدين', numeric: true },
                { key: 'credit', label: 'دائن', numeric: true },
              ]}
              rows={(data?.rows || []).map((r) => ({ code: r.code, name: r.name?.ar || '', debit: r.d, credit: r.c }))}
              totalsRow={data ? { code: '', name: 'الإجمالي', debit: data.totals.debit, credit: data.totals.credit } : undefined}
            />
            <DateField value={asOf} onChange={setAsOf} label="tb-asof" />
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
        <div className="rounded-[var(--r-card)] border border-[color:var(--sys-border)] bg-[color:var(--sys-surface)] p-8 text-center text-sm text-[color:var(--sys-text-2)]">تعذر تحميل الميزان</div>
      ) : (
        <>
          <StatRow>
            <StatCard label="مجموع المدين" value={money(data.totals.debit)} icon={<ArrowUpRight size={20} />} color="var(--sp-blue-600)" colorLight="var(--sp-blue-400)" index={0} />
            <StatCard label="مجموع الدائن" value={money(data.totals.credit)} icon={<ArrowDownRight size={20} />} color="var(--sp-green-600)" colorLight="var(--sp-green-400)" index={1} />
            <StatCard label="عدد الحسابات" value={data.rows.length} icon={<ListOrdered size={20} />} color="var(--sp-violet-600)" colorLight="var(--sp-violet-400)" index={2} />
            <StatCard label="الفرق بين المدين والدائن" value={money((Number(data.totals.debit) || 0) - (Number(data.totals.credit) || 0))} icon={<Scale size={20} />} color={data.balanced ? 'var(--sp-green-600)' : 'var(--sp-red-600)'} colorLight={data.balanced ? 'var(--sp-green-400)' : 'var(--sp-red-400)'} index={3} />
          </StatRow>
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <StatusBadge
              tone={data.balanced ? 'green' : 'red'}
              label={data.balanced ? 'الميزان متوازن: مجموع المدين = مجموع الدائن' : 'الميزان غير متوازن — راجع القيود'}
            />
            <span className={NUM_CELL}>{money(data.totals.debit)} / {money(data.totals.credit)}</span>
          </div>
          <DataTable<TbRow>
            columns={[
              { key: 'code', header: 'الكود', align: 'start', render: (r) => (r.total ? '' : r.code) },
              { key: 'name', header: 'الحساب', align: 'start', render: (r) => (r.total ? <strong>{r.name?.ar}</strong> : r.name?.ar || '') },
              { key: 'd', header: 'مدين', cellAlign: 'start', render: (r) => <span className={`${NUM_CELL}${r.total ? ' font-bold' : ''}`}>{money(r.d)}</span> },
              { key: 'c', header: 'دائن', cellAlign: 'start', render: (r) => <span className={`${NUM_CELL}${r.total ? ' font-bold' : ''}`}>{money(r.c)}</span> },
            ]}
            data={tableRows}
            keyExtractor={(r) => r.total ? 'total' : r.code}
            autoPaginate={false}
            rowWrapper={({ children, item }) => (
              <tr className={item.total ? 'border-t-4 border-[color:var(--sys-border-strong)] bg-[color:var(--sys-surface-2)] font-bold' : 'default-hover'}>{children}</tr>
            )}
            emptyMessage="لا توجد حسابات مرحّلة"
          />
        </>
      )}
    </div>
  );
}
