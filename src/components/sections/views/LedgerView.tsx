'use client';

/** دفتر الأستاذ — حساب واحد، فترة، ورصيد جاري. */
import React, { useEffect, useMemo, useState } from 'react';
import { RefreshCw, BookText, ArrowUpRight, ArrowDownRight, Wallet } from 'lucide-react';
import { Button } from '@/design/primitives/Button';
import PageHeader from '@/components/shell/PageHeader';
import DataTable from '@/design/primitives/table/DataTable';
import StatRow from '@/design/primitives/StatRow';
import { StatCard } from '@/design/primitives/Card';
import { NUM_CELL } from '@/design/primitives/table/numCell';
import { formatMoney } from '../money';

interface LineRow {
  entryDate: string;
  entryNumber: string;
  description: string | null;
  debit: string;
  credit: string;
  status: string;
}
interface Data {
  account: { code: string; name: { ar?: string }; normalBalance: string };
  opening: { d: string; c: string };
  rows: LineRow[];
}

const money = (v: number) => formatMoney(v as string | number);
const day = (v: string) => (v ? new Date(v).toLocaleDateString('ar-EG-u-nu-latn') : '—');

export default function LedgerView() {
  const [account, setAccount] = useState('ar_customers');
  const [data, setData] = useState<Data | null>(null);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const requestKey = account;
  const loading = loadedKey !== requestKey;

  const load = async (ref: string) => {
    try {
      const res = await fetch(`/api/accounting/ledger?account=${encodeURIComponent(ref)}`, { cache: 'no-store' });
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
      if (alive) void load(account);
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account]);

  const withRunning = useMemo(() => {
    if (!data) return [];
    const creditNormal = data.account.normalBalance === 'credit';
    let running = (Number(data.opening.d) || 0) - (Number(data.opening.c) || 0);
    if (creditNormal) running = -running;
    return data.rows.map((r) => {
      const signed = (Number(r.debit) || 0) - (Number(r.credit) || 0);
      running += creditNormal ? -signed : signed;
      return { ...r, running };
    });
  }, [data]);

  return (
    <div className="p-4 md:p-6" dir="rtl">
      <PageHeader
        icon={<BookText />}
        title="دفتر الأستاذ"
        subtitle="حركات الحساب بالترتيب مع رصيد جاري"
        actions={
          <>
          <select
            value={account}
            onChange={(e) => setAccount(e.target.value)}
            className="h-10 rounded-[var(--r-control)] border border-[color:var(--sys-border)] bg-[color:var(--sys-surface)] px-3 text-xs text-[color:var(--sys-text)]"
          >
            <option value="ar_customers">العملاء (1200)</option>
            <option value="ap_suppliers">الموردون (2100)</option>
            <option value="cash">الصندوق (1110)</option>
            <option value="bank">البنك (1120)</option>
            <option value="wallet">المحافظ الإلكترونية (1130)</option>
            <option value="sales">المبيعات (4100)</option>
            <option value="cogs">تكلفة البضاعة المباعة (5100)</option>
            <option value="tax_payable">ضريبة مبيعات مستحقة (2200)</option>
          </select>
          <Button bare type="button" className="h-10 gap-1.5 rounded-[var(--p-px-10)] border border-[color:var(--sys-border)] px-3 text-xs text-[color:var(--sys-text-2)]" onClick={() => { setLoadedKey(null); void load(account); }}>
            <RefreshCw size={14} />
            تحديث
          </Button>
          </>
        }
      />

      {loading ? (
        <div className="text-sm text-[color:var(--sys-text-3)]">جاري التحميل…</div>
      ) : !data ? (
        <div className="rounded-[var(--r-card)] border border-[color:var(--sys-border)] bg-[color:var(--sys-surface)] p-8 text-center text-sm text-[color:var(--sys-text-2)]">تعذر تحميل الحساب</div>
      ) : (
        <>
          <StatRow>
            <StatCard label="رصيد ما قبل الفترة" value={money((Number(data.opening.d) || 0) - (Number(data.opening.c) || 0))} icon={<BookText size={20} />} color="var(--sp-slate-600)" colorLight="var(--sp-slate-400)" index={0} />
            <StatCard label="إجمالي المدين" value={money(data.rows.reduce((s, r) => s + (Number(r.debit) || 0), 0))} icon={<ArrowUpRight size={20} />} color="var(--sp-violet-600)" colorLight="var(--sp-violet-400)" index={1} />
            <StatCard label="إجمالي الدائن" value={money(data.rows.reduce((s, r) => s + (Number(r.credit) || 0), 0))} icon={<ArrowDownRight size={20} />} color="var(--sp-green-600)" colorLight="var(--sp-green-400)" index={2} />
            <StatCard label="الرصيد الحالي" value={money(withRunning.length ? withRunning[withRunning.length - 1].running : (Number(data.opening.d) || 0) - (Number(data.opening.c) || 0))} icon={<Wallet size={20} />} color="var(--sp-blue-600)" colorLight="var(--sp-blue-400)" index={3} />
          </StatRow>
          <div className="mb-3 rounded-[var(--r-card)] border border-[color:var(--sys-border)] bg-[color:var(--sys-surface)] p-4">
            <div className="text-xs text-[color:var(--sys-text-3)]">الحساب</div>
            <div className="mt-1 text-sm font-bold text-[color:var(--sys-text)]">
              {data.account.code} — {data.account.name?.ar}
            </div>
            <div className="mt-2 text-[var(--p-px-11)] text-[color:var(--sys-text-3)]">
              رصيد ما قبل الفترة: {money((Number(data.opening.d) || 0) - (Number(data.opening.c) || 0))}
            </div>
          </div>
          <DataTable<(typeof withRunning)[number]>
            autoPaginate={false}
            data={withRunning}
            keyExtractor={(r, i) => `${r.entryNumber}-${i}`}
            emptyMessage="مفيش حركات على الحساب ده لحد الآن"
            columns={[
              { key: 'entryDate', header: 'التاريخ', align: 'start', render: (r) => <span className="whitespace-nowrap">{day(r.entryDate)}</span> },
              { key: 'entryNumber', header: 'القيد', align: 'start', render: (r) => r.entryNumber },
              { key: 'description', header: 'البيان', align: 'start', render: (r) => r.description || '—' },
              { key: 'debit', header: 'مدين', cellAlign: 'start', render: (r) => <span className={NUM_CELL}>{money(Number(r.debit) || 0)}</span> },
              { key: 'credit', header: 'دائن', cellAlign: 'start', render: (r) => <span className={NUM_CELL}>{money(Number(r.credit) || 0)}</span> },
              { key: 'running', header: 'الرصيد', cellAlign: 'start', render: (r) => <span className={`${NUM_CELL} font-bold`}>{money(r.running)}</span> },
            ]}
          />
        </>
      )}
    </div>
  );
}
