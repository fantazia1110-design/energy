'use client';
import { ButtonLink } from '@/design/primitives/Button';
import StatRow from '@/design/primitives/StatRow';

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, FileText, Printer } from 'lucide-react';
import StandardTemplate from '@/components/templates/FormTemplates';
import { StatCard as StatCard } from '@/design/primitives/Card';
import DataTable from '@/design/primitives/table/DataTable';
import Stable from '@/design/primitives/StableSpan';
import { MoneyAmount as MoneyAmount } from '@/design/primitives/Text';
import { Button } from '@/design/primitives/Button';
import { StatusBadge as StatusBadge } from '@/design/primitives/Badge';
import { getLocalizedName } from '@/lib/localization';
import { formatNumber } from '@/lib/display-format';
import { formatDate } from '@/lib/utils';
import { sectionHref } from '@/lib/section-api';
import { moduleCssVars } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import { CSV_COLORS } from '@/design/csv-palette';
import { CardShell } from '@/design/primitives/Card';

interface StatementRow {
  id: string;
  date: string;
  type: 'invoice' | 'payment';
  reference: string;
  debit: number;
  credit: number;
  balance: number;
  status?: string;
  notes?: string | null;
}

interface CustomerStatementData {
  id: string;
  code?: string | null;
  name: { ar: string; en?: string };
  phone?: string | null;
  balance: string;
  totalPurchases: string;
  totalPayments: string;
  invoices: { id: string; invoiceNumber: string; invoiceDate: string; total: string; remainingAmount: string; status: string }[];
  payments: { id: string; paymentDate: string; amount: string; paymentMethod: string; referenceNumber?: string | null; notes?: string | null }[];
}

export default function CustomerStatementView({
  sectionId,
  id,
}: {
  sectionId?: SectionId;
  id: string;
}) {
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const [customer, setCustomer] = useState<CustomerStatementData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch(`/api/customers/${id}`, { cache: 'no-store' });
        const json = await res.json();
        if (!cancelled && json?.success) setCustomer(json.data);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const rows = useMemo<StatementRow[]>(() => {
    if (!customer) return [];
    const merged: Omit<StatementRow, 'balance'>[] = [
      ...(customer.invoices || []).map((i) => ({
        id: `inv-${i.id}`,
        date: i.invoiceDate,
        type: 'invoice' as const,
        reference: i.invoiceNumber,
        debit: Number(i.total || 0),
        credit: 0,
        status: i.status,
      })),
      ...(customer.payments || []).map((p) => ({
        id: `pay-${p.id}`,
        date: p.paymentDate,
        type: 'payment' as const,
        reference: p.referenceNumber || 'دفعة',
        debit: 0,
        credit: Number(p.amount || 0),
        notes: p.notes,
      })),
    ].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    let running = 0;
    return merged.map((r) => {
      running += r.debit - r.credit;
      return { ...r, balance: running };
    });
  }, [customer]);

  const totals = useMemo(
    () => ({
      debit: rows.reduce((s, r) => s + r.debit, 0),
      credit: rows.reduce((s, r) => s + r.credit, 0),
    }),
    [rows]
  );

  return (
    <div data-section="customers" style={moduleCssVars('customers')}>
      <div className="print:hidden">
        <StandardTemplate
          icon={<FileText />}
          title="كشف حساب العميل"
          subtitle={customer ? getLocalizedName(customer.name) : 'حركة الحساب والفواتير والمدفوعات'}
          actions={
            <div className="flex gap-2">
              <Button variant="primary" bare onClick={() => window.print()}>
                <Printer size={17} />
                طباعة
              </Button>
              <ButtonLink variant="back" href={`${base}/customers/${id}`} >
                <ArrowRight size={18} />
                رجوع
              </ButtonLink>
            </div>
          }
        />
      </div>

      {loading ? (
        <CardShell className="card-body text-center py-16 font-bold text-[color:var(--c-slate-500)]">جاري التحميل...</CardShell>
      ) : !customer ? (
        <CardShell className="card-body text-center py-16">
          <p className="font-extrabold mb-3">العميل غير موجود</p>
          <ButtonLink variant="primary" href={`${base}/customers`} >رجوع للعملاء</ButtonLink>
        </CardShell>
      ) : (
        <>
          <StatRow>
            <StatCard label="إجمالي المدين" value={<Stable><MoneyAmount plain value={totals.debit} /></Stable>} icon={<FileText size={22} />} color={CSV_COLORS.blue600} colorLight={CSV_COLORS.blue400} />
            <StatCard label="إجمالي الدائن" value={<Stable><MoneyAmount plain value={totals.credit} /></Stable>} icon={<FileText size={22} />} color={CSV_COLORS.green600} colorLight={CSV_COLORS.green400} />
            <StatCard label="الرصيد الحالي" value={<Stable><MoneyAmount plain value={Math.max(0, Number(customer.balance || 0))} /></Stable>} icon={<FileText size={22} />} color={CSV_COLORS.red600} colorLight={CSV_COLORS.red400} />
            <StatCard label="عدد الحركات" value={<Stable>{formatNumber(rows.length, 0)}</Stable>} icon={<FileText size={22} />} color={CSV_COLORS.blue600} colorLight={CSV_COLORS.blue400} />
          </StatRow>

          <CardShell className="mb-6">
            <div className="card-body grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div><p className="text-[color:var(--c-slate-500)]">العميل</p><p className="font-extrabold">{getLocalizedName(customer.name)}</p></div>
              <div><p className="text-[color:var(--c-slate-500)]">الكود</p><p className="font-extrabold" dir="ltr">{customer.code || '—'}</p></div>
              <div><p className="text-[color:var(--c-slate-500)]">الهاتف</p><p className="font-extrabold" dir="ltr">{customer.phone || '—'}</p></div>
              <div><p className="text-[color:var(--c-slate-500)]">تاريخ الكشف</p><p className="font-extrabold">{formatDate(new Date())}</p></div>
            </div>
          </CardShell>

          <CardShell>
            <div className="card-header"><h3 className="card-title">حركة الحساب</h3></div>
            <div className="card-body">
              <DataTable
                data={rows}
                keyExtractor={(r) => r.id}
                emptyMessage="لا توجد حركات على الحساب"
                columns={[
                  { key: 'date', header: 'التاريخ', render: (r) => formatDate(r.date) },
                  { key: 'type', header: 'النوع', render: (r) => (r.type === 'invoice' ? 'فاتورة' : 'دفعة') },
                  { key: 'reference', header: 'المرجع', render: (r) => <span dir="ltr">{r.reference}</span> },
                  { key: 'debit', header: 'مدين', render: (r) => (r.debit ? <MoneyAmount plain value={r.debit} /> : '—') },
                  { key: 'credit', header: 'دائن', render: (r) => (r.credit ? <MoneyAmount plain value={r.credit} /> : '—') },
                  { key: 'balance', header: 'الرصيد', render: (r) => <MoneyAmount plain value={r.balance} /> },
                  { key: 'status', header: 'الحالة', render: (r) => (r.status ? <StatusBadge status={r.status} /> : '—') },
                ]}
              />
            </div>
          </CardShell>
        </>
      )}
    </div>
  );
}
