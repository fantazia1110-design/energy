'use client';

/** أعمار ديون العملاء — من الفواتير غير المسددة، مش من الدفتر. */
import React, { useEffect, useState } from 'react';
import { RefreshCw, Hourglass, CalendarClock, Calendar, AlertTriangle } from 'lucide-react';
import { Button } from '@/design/primitives/Button';
import ExportButtons from '../ExportButtons';
import PageHeader from '@/components/shell/PageHeader';
import DataTable from '@/design/primitives/table/DataTable';
import StatRow from '@/design/primitives/StatRow';
import { StatCard } from '@/design/primitives/Card';
import { StatusBadge } from '@/design/primitives/Badge';
import { NUM_CELL } from '@/design/primitives/table/numCell';
import { formatMoney } from '../money';

interface Row { id: string; name: { ar?: string } | string | null; b0_30: string; b31_60: string; b61_90: string; b90p: string; total: string }
/** الاسم ممكن يوصل كائن {ar} أو نص حسب مصدر البيانات — نعرضه في الحالتين */
const partyName = (name: Row['name']) => (typeof name === 'string' ? name : name?.ar || '');
const money = (v: string | number) => formatMoney(v as string | number);

export default function AgingView() {
  const [rows, setRows] = useState<Row[]>([]);
  const [party, setParty] = useState<'customer' | 'supplier'>('customer');
  /* التحميل مشتق: أي مفتاح طلب لم يكتمل بعد = جاري التحميل (مفيش setState متزامن داخل effect) */
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const requestKey = party;
  const loading = loadedKey !== requestKey;

  const load = async () => {
    try {
      const res = await fetch(`/api/accounting/aging?party=${party}`, { cache: 'no-store' });
      const json = (await res.json()) as { success?: boolean; data?: { rows: Row[] } };
      setRows(json?.success && json.data?.rows ? json.data.rows : []);
    } catch {
      setRows([]);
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
  }, [party]);

  const totals = rows.reduce(
    (acc, r) => ({
      a: acc.a + Number(r.b0_30 || 0),
      b: acc.b + Number(r.b31_60 || 0),
      c: acc.c + Number(r.b61_90 || 0),
      d: acc.d + Number(r.b90p || 0),
      t: acc.t + Number(r.total || 0),
    }),
    { a: 0, b: 0, c: 0, d: 0, t: 0 }
  );

  type AgRow = Row;
  const tableRows: AgRow[] = [
    ...rows,
    { id: '__total', name: { ar: 'الإجمالي' }, b0_30: String(totals.a), b31_60: String(totals.b), b61_90: String(totals.c), b90p: String(totals.d), total: String(totals.t) },
  ];

  return (
    <div className="p-4 md:p-6" dir="rtl">
      <PageHeader
        icon={<Hourglass />}
        title="أعمار الديون"
        subtitle={
          party === 'customer'
            ? 'أرصدة العملاء المتبقية موزعة على شرائح عمر الفاتورة'
            : 'أرصدة الموردين — تقديري: الرصيد موزّع على إيصالات الاستلام الآجلة من الأحدث للأقدم'
        }
        actions={
          <>
            <Button bare type="button" className={`rounded-[var(--r-chip)] border px-3 py-1 text-[var(--p-px-11)] ${party === 'customer' ? 'border-[color:var(--sys-brand)] bg-[color:var(--sys-brand-soft)] text-[color:var(--sys-brand)]' : 'border-[color:var(--sys-border)] text-[color:var(--sys-text-2)]'}`} onClick={() => setParty('customer')}>
              العملاء
            </Button>
            <Button bare type="button" className={`rounded-[var(--r-chip)] border px-3 py-1 text-[var(--p-px-11)] ${party === 'supplier' ? 'border-[color:var(--sys-brand)] bg-[color:var(--sys-brand-soft)] text-[color:var(--sys-brand)]' : 'border-[color:var(--sys-border)] text-[color:var(--sys-text-2)]'}`} onClick={() => setParty('supplier')}>
              الموردون
            </Button>
            {party === 'supplier' && <StatusBadge tone="amber" label="تقديري" />}
            <ExportButtons
              filename={party === "customer" ? "aging-customers" : "aging-suppliers"}
              title={party === "customer" ? "أعمار ديون العملاء" : "أعمار ديون الموردين (تقديري)"}
              subtitle="أرصدة العملاء المتبقية موزعة على شرائح عمر الفاتورة"
              columns={[
                { key: 'name', label: 'العميل' },
                { key: 'b0_30', label: '0-30', numeric: true },
                { key: 'b31_60', label: '31-60', numeric: true },
                { key: 'b61_90', label: '61-90', numeric: true },
                { key: 'b90p', label: '+90', numeric: true },
                { key: 'total', label: 'الإجمالي', numeric: true },
              ]}
              rows={rows.map((r) => ({ name: partyName(r.name), b0_30: r.b0_30, b31_60: r.b31_60, b61_90: r.b61_90, b90p: r.b90p, total: r.total }))}
            />
            <Button bare type="button" className="h-10 gap-1.5 rounded-[var(--p-px-10)] border border-[color:var(--sys-border)] px-3 text-xs text-[color:var(--sys-text-2)]" onClick={() => { setLoadedKey(null); void load(); }}>
              <RefreshCw size={14} />
              تحديث
            </Button>
          </>
        }
      />

        <StatRow>
          <StatCard label="إجمالي المستحق" value={money(totals.t)} icon={<Hourglass size={20} />} color="var(--sp-blue-600)" colorLight="var(--sp-blue-400)" index={0} />
          <StatCard label="حتى 30 يوم" value={money(totals.a)} icon={<CalendarClock size={20} />} color="var(--sp-green-600)" colorLight="var(--sp-green-400)" index={1} />
          <StatCard label="من 31 إلى 90 يوم" value={money(totals.b + totals.c)} icon={<Calendar size={20} />} color="var(--sp-amber-600)" colorLight="var(--sp-amber-400)" index={2} />
          <StatCard label="أكثر من 90 يوم" value={money(totals.d)} icon={<AlertTriangle size={20} />} color="var(--sp-red-600)" colorLight="var(--sp-red-400)" index={3} />
        </StatRow>
      {loading ? (
        <div className="text-sm text-[color:var(--sys-text-3)]">جاري التحميل…</div>
      ) : rows.length === 0 ? (
        <div className="rounded-[var(--r-card)] border border-[color:var(--sys-border)] bg-[color:var(--sys-surface)] p-8 text-center text-sm text-[color:var(--sys-text-2)]">
          {party === 'customer' ? 'مفيش أرصدة مستحقة على العملاء' : 'مفيش أرصدة مستحقة للموردين'}
        </div>
      ) : (
        <>
        <div className="overflow-hidden rounded-[var(--r-card)] border border-[color:var(--sys-border)] bg-[color:var(--sys-surface)] md:hidden">
          {/* موبايل: كارت لكل عميل — ٥ أعمدة أرقام مش بتتسع في 390 */}
          <div>
            {rows.map((r) => (
              <div key={r.id} className="border-b border-[color:var(--sys-surface-3)] px-3 py-3 last:border-0">
                <div className="mb-2 break-words text-xs font-semibold text-[color:var(--sys-text)]">{partyName(r.name)}</div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[var(--p-px-11)]">
                  <div className="flex items-center justify-between"><span className="text-[color:var(--sys-text-3)]">0-30</span><span className="font-mono tabular-nums text-[color:var(--sys-text)]">{money(r.b0_30)}</span></div>
                  <div className="flex items-center justify-between"><span className="text-[color:var(--sys-text-3)]">31-60</span><span className="font-mono tabular-nums text-[color:var(--sys-text)]">{money(r.b31_60)}</span></div>
                  <div className="flex items-center justify-between"><span className="text-[color:var(--sys-text-3)]">61-90</span><span className="font-mono tabular-nums text-[color:var(--sys-text)]">{money(r.b61_90)}</span></div>
                  <div className="flex items-center justify-between"><span className="text-[color:var(--sys-text-3)]">+90</span><span className="font-mono tabular-nums text-[color:var(--sys-text)]">{money(r.b90p)}</span></div>
                </div>
                <div className="mt-1 flex items-center justify-between border-t border-[color:var(--sys-surface-3)] pt-1 text-[var(--p-px-11)] font-bold">
                  <span className="text-[color:var(--sys-text-2)]">الإجمالي</span>
                  <span className="font-mono tabular-nums text-[color:var(--sys-text)]">{money(r.total)}</span>
                </div>
              </div>
            ))}
            <div className="flex items-center justify-between bg-[color:var(--sys-surface-2)] px-3 py-2 text-xs font-bold">
              <span>إجمالي العملاء</span>
              <span className="font-mono tabular-nums">{money(totals.t)}</span>
            </div>
          </div>
        </div>
        <div className="hidden md:block">
          <DataTable<AgRow>
            autoPaginate={false}
            data={tableRows}
            keyExtractor={(r) => r.id}
            rowWrapper={({ children, item }) => (
              <tr className={item.id === '__total' ? 'border-t-4 border-[color:var(--sys-border-strong)] bg-[color:var(--sys-surface-2)] font-bold' : 'default-hover'}>{children}</tr>
            )}
            columns={[
              { key: 'name', header: party === 'customer' ? 'العميل' : 'المورد', align: 'start', render: (r) => partyName(r.name) },
              { key: 'b0_30', header: '0-30', cellAlign: 'start', render: (r) => <span className={NUM_CELL}>{money(r.b0_30)}</span> },
              { key: 'b31_60', header: '31-60', cellAlign: 'start', render: (r) => <span className={NUM_CELL}>{money(r.b31_60)}</span> },
              { key: 'b61_90', header: '61-90', cellAlign: 'start', render: (r) => <span className={NUM_CELL}>{money(r.b61_90)}</span> },
              { key: 'b90p', header: '+90', cellAlign: 'start', render: (r) => <span className={NUM_CELL}>{money(r.b90p)}</span> },
              { key: 'total', header: 'الإجمالي', cellAlign: 'start', render: (r) => <span className={`${NUM_CELL} font-bold`}>{money(r.total)}</span> },
            ]}
          />
        </div>
        </>
      )}
    </div>
  );
}
