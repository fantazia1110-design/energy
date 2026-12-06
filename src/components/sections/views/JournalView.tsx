'use client';

/** القيود اليومية — قائمة القيود مع فتح القيد لسطوره. */
import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronLeft, RefreshCw, BookOpen, Hash, ArrowUpRight, ArrowDownRight, ListOrdered } from 'lucide-react';
import { Button } from '@/design/primitives/Button';
import PageHeader from '@/components/shell/PageHeader';
import DataTable from '@/design/primitives/table/DataTable';
import StatRow from '@/design/primitives/StatRow';
import { StatCard } from '@/design/primitives/Card';
import TableDetailRow from '@/design/primitives/table/TableDetailRow';
import { StatusBadge } from '@/design/primitives/Badge';
import { NUM_CELL } from '@/design/primitives/table/numCell';
import { formatMoney } from '../money';
import ManualEntryModal from '../ManualEntryModal';

interface EntryRow {
  id: string;
  entryNumber: string;
  entryDate: string;
  description: string | null;
  sourceType: string;
  status: string;
  totalDebit: string;
  totalCredit: string;
  lines: number;
}
interface LineRow {
  id: string;
  lineNo: number;
  debit: string;
  credit: string;
  description: string | null;
  accountCode: string;
  accountName: { ar?: string } | null;
}

/** المبالغ: الفورمات الموحّد للبرنامج (نفس الشكل لكل مبلغ بما فيهم الصفر) */
const money = (v: string | number | null | undefined) => formatMoney(v);
/** التاريخ: صيغة عربية طويلة «٠٤ ديسمبر ٢٠٢٦» زي شاشات التقارير */
const longDate = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: '2-digit', month: 'long', year: 'numeric' });
const day = (v: string) => {
  if (!v) return '—';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? '—' : longDate.format(d);
};

export default function JournalView() {
  const [rows, setRows] = useState<EntryRow[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [lines, setLines] = useState<Record<string, LineRow[]>>({});
  const [loading, setLoading] = useState(true);
  const [manualOpen, setManualOpen] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  const load = async () => {
    try {
      const res = await fetch('/api/accounting/journal', { cache: 'no-store' });
      const json = (await res.json()) as { success?: boolean; data?: EntryRow[] };
      setRows(json?.success && Array.isArray(json.data) ? json.data : []);
    } catch {
      setRows([]);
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
  }, []);

  const toggle = async (id: string) => {
    if (open === id) {
      setOpen(null);
      return;
    }
    setOpen(id);
    if (!lines[id]) {
      try {
        const res = await fetch(`/api/accounting/journal?id=${id}`, { cache: 'no-store' });
        const json = (await res.json()) as { success?: boolean; data?: { lines: LineRow[] } };
        setLines((l) => ({ ...l, [id]: json?.data?.lines ?? [] }));
      } catch {
        setLines((l) => ({ ...l, [id]: [] }));
      }
    }
  };

  return (
    <div className="p-4 md:p-6" dir="rtl">
      {savedMsg && (
        <div className="mb-3 rounded-[var(--r-control)] bg-[color:var(--sys-success-soft)] px-3 py-2 text-xs font-semibold text-[color:var(--sys-success-text)]">
          تم حفظ القيد {savedMsg} — ظهر في أول القائمة
        </div>
      )}
      <PageHeader
        icon={<BookOpen />}
        title="القيود اليومية"
        subtitle={`${rows.length} قيد — كل قيد متوازن مدين = دائن`}
        actions={
          <>
            <Button type="button" className="h-9 rounded-[var(--p-px-10)] px-3 text-xs" onClick={() => setManualOpen(true)}>
              قيد يدوي
            </Button>
            <Button bare type="button" className="h-9 gap-1.5 rounded-[var(--p-px-10)] border border-[color:var(--sys-border)] bg-[color:var(--sys-surface)] px-3 text-xs font-semibold text-[color:var(--sys-text)]" onClick={() => { setLoading(true); void load(); }}>
              <RefreshCw size={14} />
              تحديث
            </Button>
          </>
        }
      />

          <StatRow>
            <StatCard label="عدد القيود" value={rows.length} icon={<Hash size={20} />} color="var(--sp-blue-600)" colorLight="var(--sp-blue-400)" index={0} />
            <StatCard label="إجمالي المدين" value={money(rows.reduce((s, r) => s + (Number(r.totalDebit) || 0), 0))} icon={<ArrowUpRight size={20} />} color="var(--sp-violet-600)" colorLight="var(--sp-violet-400)" index={1} />
            <StatCard label="إجمالي الدائن" value={money(rows.reduce((s, r) => s + (Number(r.totalCredit) || 0), 0))} icon={<ArrowDownRight size={20} />} color="var(--sp-green-600)" colorLight="var(--sp-green-400)" index={2} />
            <StatCard label="عدد السطور" value={rows.reduce((s, r) => s + (Number(r.lines) || 0), 0)} icon={<ListOrdered size={20} />} color="var(--sp-slate-600)" colorLight="var(--sp-slate-400)" index={3} />
          </StatRow>
      {loading ? (
        <div className="text-sm text-[color:var(--sys-text-3)]">جاري التحميل…</div>
      ) : rows.length === 0 ? (
        <div className="rounded-[var(--r-card)] border border-[color:var(--sys-border)] bg-[color:var(--sys-surface)] p-8 text-center">
          <p className="text-sm font-semibold text-[color:var(--sys-text)]">مفيش قيود بعد</p>
          <p className="mt-2 text-xs leading-6 text-[color:var(--sys-text-2)]">
            القيود بتتولد تلقائيًا مع أول فاتورة أو دفعة أو استلام أو مصروف. الشاشة دي بتعرضها بالترتيب الزمني.
          </p>
        </div>
      ) : (
        <>
          {/* موبايل: كل قيد كارت والمبلغان جنب بعض — مقارنة مدين/دائن بدون تمرير */}
          <div className="md:hidden">
            <div className="overflow-hidden rounded-[var(--r-card)] border border-[color:var(--sys-border)] bg-[color:var(--sys-surface)]">
              {rows.map((r) => (
                <div key={r.id} className="border-b border-[color:var(--sys-border-subtle)] p-3 last:border-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-[color:var(--sys-text)]">{r.entryNumber}</span>
                    <StatusBadge tone={r.status === 'reversed' ? 'red' : 'green'} label={r.status === 'reversed' ? 'معكوس' : 'مرحّل'} />
                  </div>
                  <div className="mt-1 text-sm text-[color:var(--sys-text)]">{r.description || r.sourceType}</div>
                  <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                    <span className="text-[color:var(--sys-text-3)]">{day(r.entryDate)}</span>
                    <span className="flex items-center gap-3 font-mono tabular-nums text-[color:var(--sys-text)]">
                      <span>مدين {money(r.totalDebit)}</span>
                      <span>دائن {money(r.totalCredit)}</span>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        <div className="hidden md:block">
          <DataTable<EntryRow>
            autoPaginate={false}
            data={rows}
            keyExtractor={(r) => r.id}
            columns={[
              { key: 'x', header: '', render: (r) => (
                <Button bare type="button" className="h-7 w-7 rounded-[var(--r-chip)] text-[color:var(--sys-text-3)]" onClick={() => void toggle(r.id)} aria-label="تفاصيل القيد">
                  {open === r.id ? <ChevronDown size={16} /> : <ChevronLeft size={16} />}
                </Button>
              ) },
              { key: 'entryNumber', header: 'رقم القيد', align: 'start', render: (r) => r.entryNumber },
              { key: 'entryDate', header: 'التاريخ', align: 'start', render: (r) => <span className="whitespace-nowrap">{day(r.entryDate)}</span> },
              { key: 'description', header: 'البيان', align: 'start', render: (r) => r.description || r.sourceType },
              { key: 'totalDebit', header: 'مدين', cellAlign: 'start', render: (r) => <span className={NUM_CELL}>{money(r.totalDebit)}</span> },
              { key: 'totalCredit', header: 'دائن', cellAlign: 'start', render: (r) => <span className={NUM_CELL}>{money(r.totalCredit)}</span> },
              { key: 'status', header: 'الحالة', render: (r) => <StatusBadge tone={r.status === 'reversed' ? 'red' : 'green'} label={r.status === 'reversed' ? 'معكوس' : 'مرحّل'} /> },
            ]}
            rowWrapper={({ children, item }) => (
              <>
                <tr className="bravo-dt-row">{children}</tr>
                {open === item.id && (
                  <TableDetailRow colSpan={7}>
                      {(lines[item.id] ?? []).map((l) => (
                        <div key={l.id} className="flex items-start gap-2 py-1 text-xs">
                          <span className="w-14 shrink-0 tabular-nums text-[color:var(--sys-text-3)]">{l.accountCode}</span>
                          <span className="min-w-0 flex-1 break-words text-[color:var(--sys-text)]">{l.accountName?.ar || ''}</span>
                          <span className={`w-24 shrink-0 text-start text-[color:var(--sys-text-2)] ${NUM_CELL}`}>{money(l.debit)}</span>
                          <span className={`w-24 shrink-0 text-start text-[color:var(--sys-text-2)] ${NUM_CELL}`}>{money(l.credit)}</span>
                        </div>
                      ))}
                  </TableDetailRow>
                )}
              </>
            )}
          />
        </div>
        </>
      )}
      <ManualEntryModal isOpen={manualOpen} onClose={() => setManualOpen(false)} onSaved={(n) => { setSavedMsg(n); setLoading(true); void load(); }} />
    </div>
  );
}
