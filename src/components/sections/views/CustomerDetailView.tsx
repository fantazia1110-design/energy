'use client';
import { ButtonLink } from '@/design/primitives/Button';
import StatRow from '@/design/primitives/StatRow';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CreditCard,
  FileText,
  Mail,
  MapPin,
  Phone,
  User,
  Wallet,
} from 'lucide-react';
import { DetailPageTemplate } from '@/components/templates/PageArchetypes';
import { StatCard as StatCard } from '@/design/primitives/Card';
import { StatusBadge as StatusBadge } from '@/design/primitives/Badge';
import DataTable from '@/design/primitives/table/DataTable';
import Stable from '@/design/primitives/StableSpan';
import { MoneyAmount as MoneyAmount } from '@/design/primitives/Text';
import { getLocalizedName } from '@/lib/localization';
import { formatDate, formatNumber } from '@/lib/utils';
import { sectionHref } from '@/lib/section-api';
import { moduleCssVars } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import { CDV_COLORS } from '@/design/cdv-palette';
import { CardShell } from '@/design/primitives/Card';

interface CustomerInvoice {
  id: string;
  invoiceNumber: string;
  invoiceDate: string;
  dueDate?: string | null;
  total: string;
  paidAmount: string;
  remainingAmount: string;
  status: string;
}

interface CustomerPayment {
  id: string;
  amount: string;
  paymentMethod: string;
  paymentDate: string;
  referenceNumber?: string | null;
  notes?: string | null;
}

interface CustomerData {
  id: string;
  code?: string | null;
  name: { ar: string; en?: string };
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  notes?: string | null;
  creditLimit: string;
  balance: string;
  totalPurchases: string;
  totalPayments: string;
  isActive: boolean;
  createdAt: string;
  invoices: CustomerInvoice[];
  payments: CustomerPayment[];
}

const paymentMethodLabels: Record<string, string> = {
  cash: 'نقدي',
  bank_transfer: 'تحويل بنكي',
  vodafone_cash: 'فودافون كاش',
  instapay: 'إنستا باي',
  other: 'أخرى',
};

export default function CustomerDetailView({
  sectionId,
  id,
}: {
  sectionId?: SectionId;
  id: string;
}) {
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const [customer, setCustomer] = useState<CustomerData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/customers/${id}`, { cache: 'no-store' });
        const json = await res.json();
        if (!cancelled) {
          if (json?.success && json.data) {
            setCustomer(json.data);
            setError('');
          } else {
            setCustomer(null);
            setError(json?.error || 'العميل غير موجود');
          }
        }
      } catch {
        if (!cancelled) {
          setCustomer(null);
          setError('تعذر الاتصال بالخادم');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const [now] = useState(() => Date.now());

  const stats = useMemo(() => {
    const list = customer?.invoices || [];
    const open = list.filter((i) => Number(i.remainingAmount || 0) > 0);
    return {
      invoices: list.length,
      open: open.length,
      overdue: now
        ? open.filter((i) => i.dueDate && new Date(i.dueDate).getTime() < now).length
        : 0,
    };
  }, [customer, now]);

  const header = (
    <DetailPageTemplate
      icon={<User />}
      title={customer ? getLocalizedName(customer.name) : 'ملف العميل'}
      subtitle={customer ? `كود: ${customer.code || '—'}` : 'عرض بيانات العميل وحسابه'}
      actions={
        <ButtonLink variant="back" href={`${base}/customers`} >
          <ArrowRight size={18} />
          رجوع للعملاء
        </ButtonLink>
      }
    />
  );

  if (loading) {
    return (
      <div data-section="customers" style={moduleCssVars('customers')}>
        {header}
        <CardShell className="card-body text-center py-16 text-[color:var(--c-slate-500)] font-bold">
          جاري تحميل بيانات العميل...
        </CardShell>
      </div>
    );
  }

  if (!customer) {
    return (
      <div data-section="customers" style={moduleCssVars('customers')}>
        {header}
        <CardShell className="card-body text-center py-16">
          <p className="text-lg font-extrabold mb-2">{error || 'العميل غير موجود'}</p>
          <ButtonLink variant="primary" href={`${base}/customers`} className="mt-4">
            رجوع للعملاء
          </ButtonLink>
        </CardShell>
      </div>
    );
  }

  const balance = Number(customer.balance || 0);

  return (
    <div data-section="customers" style={moduleCssVars('customers')}>
      {header}

      <StatRow>
        <StatCard
          label="الرصيد المستحق"
          value={<Stable><MoneyAmount plain value={Math.max(0, balance)} /></Stable>}
          icon={<Wallet size={22} />}
          color={CDV_COLORS.red600}
          colorLight={CDV_COLORS.red400}
        />
        <StatCard
          label="إجمالي المشتريات"
          value={<Stable><MoneyAmount plain value={Number(customer.totalPurchases || 0)} /></Stable>}
          icon={<FileText size={22} />}
          color={CDV_COLORS.blue600}
          colorLight={CDV_COLORS.blue400}
        />
        <StatCard
          label="إجمالي المدفوعات"
          value={<Stable><MoneyAmount plain value={Number(customer.totalPayments || 0)} /></Stable>}
          icon={<CreditCard size={22} />}
          color={CDV_COLORS.green600}
          colorLight={CDV_COLORS.green400}
        />
        <StatCard
          label="حد الائتمان"
          value={<Stable><MoneyAmount plain value={Number(customer.creditLimit || 0)} /></Stable>}
          icon={<Wallet size={22} />}
          color={CDV_COLORS.violet600}
          colorLight={CDV_COLORS.violet400}
        />
      </StatRow>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <CardShell className="lg:col-span-1">
          <div className="card-header">
            <h3 className="card-title">بيانات التواصل</h3>
          </div>
          <div className="card-body space-y-4 text-sm">
            <div className="flex items-center gap-3">
              <Phone size={17} className="text-[color:var(--c-slate-400)]" />
              <span dir="ltr">{customer.phone || '—'}</span>
            </div>
            <div className="flex items-center gap-3">
              <Mail size={17} className="text-[color:var(--c-slate-400)]" />
              <span dir="ltr">{customer.email || '—'}</span>
            </div>
            <div className="flex items-center gap-3">
              <MapPin size={17} className="text-[color:var(--c-slate-400)]" />
              <span>{customer.address || '—'}</span>
            </div>
            <div className="flex items-center gap-3">
              <User size={17} className="text-[color:var(--c-slate-400)]" />
              <StatusBadge status={customer.isActive ? 'active' : 'inactive'} />
            </div>
            {customer.notes && (
              <p className="text-[color:var(--c-slate-500)] border-t border-[var(--border)] pt-3">{customer.notes}</p>
            )}
            <p className="text-xs text-[color:var(--c-slate-400)]">
              مسجل منذ {formatDate(customer.createdAt)}
            </p>
          </div>
        </CardShell>

        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <CardShell className="card-body">
            <p className="text-xs text-[color:var(--c-slate-500)]">الفواتير</p>
            <p className="text-2xl font-extrabold"><Stable className="num-text">{formatNumber(stats.invoices)}</Stable></p>
          </CardShell>
          <CardShell className="card-body">
            <p className="text-xs text-[color:var(--c-slate-500)]">فواتير غير مسددة</p>
            <p className="text-2xl font-extrabold text-[color:var(--c-amber-600)]"><Stable className="num-text">{formatNumber(stats.open)}</Stable></p>
          </CardShell>
          <CardShell className="card-body">
            <p className="text-xs text-[color:var(--c-slate-500)]">فواتير متأخرة</p>
            <p className="text-2xl font-extrabold text-[color:var(--c-red-600)]"><Stable className="num-text">{formatNumber(stats.overdue)}</Stable></p>
          </CardShell>
          <div className="sm:col-span-3 flex flex-wrap gap-3">
            <ButtonLink variant="primary" href={`${base}/customers/${customer.id}/payment`} >
              <CreditCard size={17} />
              تسجيل دفعة
            </ButtonLink>
            <ButtonLink variant="outline" href={`${base}/customers/${customer.id}/statement`} >
              <FileText size={17} />
              كشف الحساب
            </ButtonLink>
            <ButtonLink variant="outline" href={`${base}/customers/${customer.id}/edit`} >
              تعديل البيانات
            </ButtonLink>
          </div>
        </div>
      </div>

      <CardShell className="mb-6">
        <div className="card-header">
          <h3 className="card-title">فواتير العميل</h3>
        </div>
        <div className="card-body">
          <DataTable
            data={customer.invoices}
            keyExtractor={(i) => i.id}
            emptyMessage="لا توجد فواتير لهذا العميل"
            columns={[
              { key: 'number', header: 'رقم الفاتورة', render: (i) => <span dir="ltr" className="font-bold">{i.invoiceNumber}</span> },
              { key: 'date', header: 'التاريخ', render: (i) => formatDate(i.invoiceDate) },
              { key: 'due', header: 'الاستحقاق', render: (i) => (i.dueDate ? formatDate(i.dueDate) : '—') },
              { key: 'total', header: 'الإجمالي', render: (i) => <MoneyAmount plain value={Number(i.total || 0)} /> },
              { key: 'paid', header: 'المدفوع', render: (i) => <MoneyAmount plain value={Number(i.paidAmount || 0)} /> },
              { key: 'remaining', header: 'المتبقي', render: (i) => <MoneyAmount plain value={Number(i.remainingAmount || 0)} /> },
              { key: 'status', header: 'الحالة', render: (i) => <StatusBadge status={i.status} /> },
            ]}
          />
        </div>
      </CardShell>

      <CardShell>
        <div className="card-header">
          <h3 className="card-title">المدفوعات</h3>
        </div>
        <div className="card-body">
          <DataTable
            data={customer.payments}
            keyExtractor={(p) => p.id}
            emptyMessage="لا توجد مدفوعات مسجلة"
            columns={[
              { key: 'date', header: 'التاريخ', render: (p) => formatDate(p.paymentDate) },
              { key: 'amount', header: 'المبلغ', render: (p) => <MoneyAmount plain value={Number(p.amount || 0)} /> },
              { key: 'method', header: 'طريقة الدفع', render: (p) => paymentMethodLabels[p.paymentMethod] || p.paymentMethod },
              { key: 'reference', header: 'المرجع', render: (p) => <span dir="ltr">{p.referenceNumber || '—'}</span> },
              { key: 'notes', header: 'ملاحظات', render: (p) => p.notes || '—' },
            ]}
          />
        </div>
      </CardShell>
    </div>
  );
}
