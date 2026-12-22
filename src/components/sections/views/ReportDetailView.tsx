'use client';

import PageHeader from '@/components/shell/PageHeader';
import { ButtonLink } from '@/design/primitives/Button';
import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BarChart3,
  Calendar,
  DollarSign,
  Download,
  Factory,
  Package,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react';
import { StatCard as StatCard } from '@/design/primitives/Card';
import { StaticReportTable } from '@/design/table/TablePresets';
import { HeaderActionButton as HeaderActionButton } from '@/design/primitives/Button';
import { MoneyAmount as MoneyAmount } from '@/design/primitives/Text';
import Stable from '@/design/primitives/StableSpan';
import { formatNumber, formatDate } from '@/lib/utils';
import { downloadJson } from '@/lib/download-file';
import { getLocalizedName } from '@/lib/localization';
import { useSectionList } from '@/lib/use-section-list';
import { sectionHref } from '@/lib/section-api';
import DateTimePicker from '@/design/primitives/field/DateTimePicker';
import { moduleCssVars, MODULE_COLORS } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import { useToast } from '@/design/primitives/feedback/Toast';
import { RDV_COLORS } from '@/design/palette/screens/reports';
import { CardShell } from '@/design/primitives/Card';

type ReportType = 'sales' | 'profit' | 'costs' | 'inventory' | 'production' | 'customers';

interface Summary {
  stats: {
    totalSales: number;
    totalCost: number;
    grossProfit: number;
    profitMargin: number;
    totalInvoices: number;
    totalCustomers: number;
    totalExpenses: number;
    cogsTotal?: number;
  };
  salesData: { month: string; sales: number; cost: number }[];
  topProducts: {
    name: { ar: string; en?: string } | null;
    quantity: number;
    revenue: number;
  }[];
  recentExpenses: {
    id: string;
    amount: string;
    description?: string | null;
    date: string;
  }[];
}

const emptySummary: Summary = {
  stats: {
    totalSales: 0,
    totalCost: 0,
    grossProfit: 0,
    profitMargin: 0,
    totalInvoices: 0,
    totalCustomers: 0,
    totalExpenses: 0,
    cogsTotal: 0,
  },
  salesData: [],
  topProducts: [],
  recentExpenses: [],
};

const reportMeta: Record<
  ReportType,
  { title: string; description: string; icon: React.ReactNode }
> = {
  sales: {
    title: 'تقرير المبيعات',
    description: 'تحليل المبيعات اليومية والشهرية والسنوية',
    icon: <TrendingUp size={26} />,
  },
  profit: {
    title: 'تقرير الأرباح',
    description: 'تحليل هوامش الربح والعوائد',
    icon: <DollarSign size={26} />,
  },
  costs: {
    title: 'تقرير التكاليف',
    description: 'تحليل تكاليف الإنتاج والمصروفات',
    icon: <TrendingDown size={26} />,
  },
  inventory: {
    title: 'تقرير المخزون',
    description: 'حالة المخزون والحركات',
    icon: <Package size={26} />,
  },
  production: {
    title: 'تقرير التصنيع',
    description: 'تحليل دفعات التصنيع والفاقد',
    icon: <Factory size={26} />,
  },
  customers: {
    title: 'تقرير العملاء',
    description: 'تحليل بيانات العملاء والمديونيات',
    icon: <Users size={26} />,
  },
};

function isReportType(value: string): value is ReportType {
  // `in` يمرّر أسماء موروثة مثل toString/constructor فينهار العرض.
  return Object.prototype.hasOwnProperty.call(reportMeta, value);
}

export default function ReportDetailView({
  sectionId,
  type,
}: {
  sectionId?: SectionId;
  type: string;
}) {
  const validType = isReportType(type) ? type : null;
  const meta = validType ? reportMeta[validType] : null;
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const toast = useToast();

  const [dateRange, setDateRange] = useState(() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const local = (date: Date) =>
      new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    return { from: local(start), to: local(now) };
  });
  const [summary, setSummary] = useState<Summary>(emptySummary);
  const [summaryError, setSummaryError] = useState(false);

  const exportReport = () => {
    const payload = {
      report: validType,
      section: sectionId ?? null,
      from: dateRange.from,
      to: dateRange.to,
      summary,
    };
    downloadJson(payload, `report-${validType ?? 'custom'}-${sectionId ?? 'all'}-${dateRange.from}-${dateRange.to}.json`);
    toast.success('تصدير التقرير', 'تم تصدير بيانات التقرير إلى ملف JSON.');
  };

  useEffect(() => {
    if (!validType) return;
    if (dateRange.from > dateRange.to) return;
    let cancelled = false;
    const params = new URLSearchParams({ from: dateRange.from, to: dateRange.to });
    if (sectionId) params.set('section', sectionId);
    fetch(`/api/reports/summary?${params.toString()}`, { cache: 'no-store' })
      .then((res) => res.json())
      .then((json) => {
        if (cancelled) return;
        if (json?.success && json.data) {
          setSummary(json.data);
          setSummaryError(false);
        } else {
          setSummaryError(true);
        }
      })
      .catch(() => {
        if (!cancelled) setSummaryError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [dateRange, sectionId, validType]);

  const { data: products, error: productsError } = useSectionList<Record<string, unknown>>(
    validType === 'inventory' ? '/api/products' : '',
    sectionId
  );
  const { data: batches, error: batchesError } = useSectionList<Record<string, unknown>>(
    validType === 'production' ? '/api/production-batches' : '',
    sectionId
  );
  const { data: debts, error: debtsError } = useSectionList<Record<string, unknown>>(
    validType === 'customers' ? '/api/debts' : '',
    sectionId
  );

  const inventoryTotals = useMemo(() => {
    // حقول /api/products الفعلية: currentQuantity و avgCost/productionCost.
    const stockOf = (product: Record<string, unknown>) => Number(product.currentQuantity ?? 0) || 0;
    const costOf = (product: Record<string, unknown>) =>
      Number(product.avgCost ?? 0) || Number(product.productionCost ?? 0) || Number(product.purchasePrice ?? 0) || 0;
    const stock = products.reduce((sum, product) => sum + stockOf(product), 0);
    const value = products.reduce((sum, product) => sum + stockOf(product) * costOf(product), 0);
    return { stock, value, stockOf, costOf };
  }, [products]);

  const productionTotals = useMemo(() => {
    // /api/production-batches يعيد plannedQuantity/actualQuantity لا quantity.
    const quantity = batches.reduce(
      (sum, batch) => sum + (Number(batch.actualQuantity ?? 0) || Number(batch.plannedQuantity ?? 0) || 0),
      0
    );
    const cost = batches.reduce((sum, batch) => sum + Number(batch.totalCost ?? 0), 0);
    return { quantity, cost };
  }, [batches]);

  const debtsTotal = useMemo(
    () => debts.reduce((sum, debt) => sum + Number(debt.totalDebt ?? 0), 0),
    [debts]
  );

  const chartMax = useMemo(() => {
    const values = summary.salesData.flatMap((month) => [month.sales, month.cost]);
    return Math.max(...values, 1);
  }, [summary.salesData]);

  if (!validType) {
    return (
      <div data-section="reports" style={moduleCssVars('reports')}>
        <CardShell>
          <div className="card-body text-center py-12">
            <h1 className="text-xl font-bold mb-2">تقرير غير معروف</h1>
            <p className="text-[var(--text-secondary)] mb-4">
              التقرير المطلوب غير موجود.
            </p>
            <ButtonLink variant="primary" href={`${base}/reports`} >
              العودة للتقارير
            </ButtonLink>
          </div>
        </CardShell>
      </div>
    );
  }

  type StatCardData = {
    label: string;
    value: React.ReactNode;
    icon: React.ReactNode;
    color: string;
    colorLight: string;
    subtitle?: string;
  };
  const statCards: StatCardData[] = (() => {
    if (validType === 'inventory') {
      return [
        {
          label: 'عدد المنتجات',
          value: formatNumber(products.length),
          icon: <Package size={20} />,
          color: RDV_COLORS.amber600,
          colorLight: RDV_COLORS.amber400,
        },
        {
          label: 'إجمالي الكمية',
          value: formatNumber(inventoryTotals.stock),
          icon: <BarChart3 size={20} />,
          color: RDV_COLORS.blue600,
          colorLight: RDV_COLORS.blue400,
        },
        {
          label: 'قيمة المخزون',
          value: <MoneyAmount plain value={inventoryTotals.value} />,
          icon: <DollarSign size={20} />,
          color: RDV_COLORS.green600,
          colorLight: RDV_COLORS.green400,
        },
      ];
    }
    if (validType === 'production') {
      return [
        {
          label: 'عدد الدفعات',
          value: formatNumber(batches.length),
          icon: <Factory size={20} />,
          color: RDV_COLORS.violet600,
          colorLight: RDV_COLORS.violet400,
        },
        {
          label: 'إجمالي الكمية',
          value: formatNumber(productionTotals.quantity),
          icon: <Package size={20} />,
          color: RDV_COLORS.blue600,
          colorLight: RDV_COLORS.blue400,
        },
        {
          label: 'تكلفة التصنيع',
          value: <MoneyAmount plain value={productionTotals.cost} />,
          icon: <DollarSign size={20} />,
          color: RDV_COLORS.amber600,
          colorLight: RDV_COLORS.amber400,
        },
      ];
    }
    if (validType === 'customers') {
      return [
        {
          label: 'إجمالي العملاء',
          value: formatNumber(summary.stats.totalCustomers),
          icon: <Users size={20} />,
          color: RDV_COLORS.cyan600,
          colorLight: RDV_COLORS.cyan400,
        },
        {
          label: 'عملاء عليهم ديون',
          value: formatNumber(debts.length),
          icon: <Users size={20} />,
          color: RDV_COLORS.amber600,
          colorLight: RDV_COLORS.amber400,
        },
        {
          label: 'إجمالي المديونيات',
          value: <MoneyAmount plain value={debtsTotal} />,
          icon: <DollarSign size={20} />,
          color: RDV_COLORS.red600,
          colorLight: RDV_COLORS.red400,
        },
      ];
    }
    return [
      {
        label: 'إجمالي المبيعات',
        value: <MoneyAmount plain value={summary.stats.totalSales} />,
        icon: <TrendingUp size={20} />,
        color: RDV_COLORS.green600,
        colorLight: RDV_COLORS.green400,
      },
      {
        label: 'إجمالي التكاليف',
        // المصروفات + تكلفة البضاعة المباعة، حتى يطابق: مبيعات − تكاليف = صافي الربح.
        value: <MoneyAmount plain value={summary.stats.totalCost + (summary.stats.cogsTotal ?? 0)} />,
        icon: <TrendingDown size={20} />,
        color: RDV_COLORS.red600,
        colorLight: RDV_COLORS.red400,
        subtitle: `مصروفات ${formatNumber(summary.stats.totalExpenses)} · تكلفة بضاعة ${formatNumber(summary.stats.cogsTotal ?? 0)}`,
      },
      {
        label: 'صافي الربح',
        value: <MoneyAmount plain value={summary.stats.grossProfit} />,
        icon: <DollarSign size={20} />,
        color: RDV_COLORS.blue600,
        colorLight: RDV_COLORS.blue400,
        subtitle: 'هامش الربح: ' + formatNumber(summary.stats.profitMargin) + '%',
      },
      {
        label: 'عدد الفواتير',
        value: formatNumber(summary.stats.totalInvoices),
        icon: <BarChart3 size={20} />,
        color: RDV_COLORS.violet600,
        colorLight: RDV_COLORS.violet400,
      },
    ];
  })();

  return (
    <div data-section="reports" style={moduleCssVars('reports')}>
      <PageHeader title={meta?.title || 'التقرير'} subtitle={meta?.description} icon={meta?.icon || <BarChart3/>} actions={<>
          <ButtonLink variant="secondary"
            href={`${base}/reports`}
            className="inline-flex items-center gap-2"
          >
            <ArrowRight size={18} />
            كل التقارير
          </ButtonLink>
          <HeaderActionButton
            label="تصدير"
            icon={<Download size={18} />}
            color={MODULE_COLORS['reports'].main}
            colorLight={MODULE_COLORS['reports'].light}
            index={0}
            onClick={exportReport}
          />
      </>}/>

      <CardShell className="mb-6">
        <div className="card-body">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <Calendar size={20} className="text-[var(--text-muted)]" />
              <span className="text-sm font-medium">الفترة:</span>
            </div>
            <DateTimePicker
              className="w-full flex-1 sm:w-44 sm:flex-none"
              ariaLabel="الفترة من تاريخ"
              value={dateRange.from}
              onChange={(v) => setDateRange({ ...dateRange, from: v })}
            />
            <span className="text-[var(--text-muted)]">إلى</span>
            <DateTimePicker
              className="w-full flex-1 sm:w-44 sm:flex-none"
              ariaLabel="الفترة إلى تاريخ"
              value={dateRange.to}
              onChange={(v) => setDateRange({ ...dateRange, to: v })}
            />
          </div>
        </div>
      </CardShell>

      {(summaryError || dateRange.from > dateRange.to || (validType === 'inventory' && productsError) || (validType === 'production' && batchesError) || (validType === 'customers' && debtsError)) && (
        <CardShell className="mb-6">
          <div className="card-body text-center">
            <p className="text-sm font-medium">
              {dateRange.from > dateRange.to
                ? 'تاريخ البداية بعد تاريخ النهاية — صحّح الفترة لعرض التقرير.'
                : 'تعذّر تحميل بيانات التقرير — الأرقام المعروضة قد لا تكون محدثة.'}
            </p>
          </div>
        </CardShell>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {statCards.map((card, index) => (
          <StatCard
            key={card.label}
            label={card.label}
            value={card.value}
            icon={card.icon}
           
           
            subtitle={card.subtitle}
            index={index}
          />
        ))}
      </div>

      {(validType === 'sales' || validType === 'profit' || validType === 'costs') && (
        <CardShell className="mb-6">
          <div className="card-header">
            <h3 className="font-semibold">المبيعات والتكاليف الشهرية</h3>
          </div>
          <div className="card-body">
            <div className="space-y-4">
              {summary.salesData.map((month) => (
                <div key={month.month}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium">{month.month}</span>
                    <span className="text-sm text-[var(--text-muted)]">
                      <Stable>
                        <MoneyAmount plain value={month.sales} />
                      </Stable>
                    </span>
                  </div>
                  <div className="flex gap-1">
                    <div
                      className="h-2 bg-[color:var(--c-green-500)] rounded rdv-auto-1"
                      
                     style={{ ['--rdv-dyn-1' as string]: `${Math.min(100, Math.max(0, (month.sales / chartMax) * 100))}%` }} />
                    <div
                      className="h-2 bg-[color:var(--c-red-300)] rounded rdv-auto-2"
                      
                     style={{ ['--rdv-dyn-2' as string]: `${Math.min(100, Math.max(0, (month.cost / chartMax) * 100))}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </CardShell>
      )}

      {(validType === 'sales' || validType === 'profit') && (
        <CardShell>
          <div className="card-header">
            <h3 className="font-semibold">المنتجات الأكثر مبيعاً</h3>
          </div>
          <div className="card-body">
            <StaticReportTable
              tableClassName="data-table w-full"
              data={summary.topProducts}
              keyExtractor={(_, index) => String(index)}
              emptyMode="headers-only"
              emptyRowText="لا توجد مبيعات في هذه الفترة"
              columns={[
                { key: 'name', header: 'المنتج', className: 'font-medium', render: (product) => getLocalizedName(product.name) },
                { key: 'quantity', header: 'الكمية', render: (product) => <Stable>{formatNumber(product.quantity)}</Stable> },
                { key: 'revenue', header: 'الإيرادات', className: 'text-[color:var(--c-green-600)] font-medium', render: (product) => <MoneyAmount plain value={product.revenue} /> },
              ]}
            />
          </div>
        </CardShell>
      )}

      {validType === 'costs' && (
        <CardShell>
          <div className="card-header">
            <h3 className="font-semibold">أحدث المصروفات</h3>
          </div>
          <div className="card-body">
            <StaticReportTable
              tableClassName="data-table w-full"
              data={summary.recentExpenses}
              keyExtractor={(expense) => String(expense.id)}
              emptyMode="headers-only"
              emptyRowText="لا توجد مصروفات في هذه الفترة"
              columns={[
                { key: 'desc', header: 'البيان', render: (expense) => expense.description || 'مصروف' },
                { key: 'date', header: 'التاريخ', render: (expense) => formatDate(expense.date) },
                { key: 'amount', header: 'المبلغ', className: 'text-[color:var(--c-red-600)] font-medium', render: (expense) => <MoneyAmount plain value={Number(expense.amount)} /> },
              ]}
            />
          </div>
        </CardShell>
      )}

      {validType === 'inventory' && (
        <CardShell>
          <div className="card-header">
            <h3 className="font-semibold">حالة المخزون</h3>
          </div>
          <div className="card-body">
            <StaticReportTable
              tableClassName="data-table w-full"
              data={products}
              keyExtractor={(product) => String(product.id)}
              emptyMode="headers-only"
              emptyRowText="لا توجد منتجات"
              columns={[
                { key: 'name', header: 'المنتج', className: 'font-medium', render: (product) => getLocalizedName(product.name as { ar: string; en?: string } | null) },
                { key: 'stock', header: 'الكمية', render: (product) => <Stable>{formatNumber(inventoryTotals.stockOf(product))}</Stable> },
                { key: 'cost', header: 'سعر التكلفة', render: (product) => <MoneyAmount plain value={inventoryTotals.costOf(product)} /> },
                { key: 'sell', header: 'سعر البيع', render: (product) => <MoneyAmount plain value={Number(product.retailPrice ?? 0) || Number(product.wholesalePrice ?? 0)} /> },
                { key: 'val', header: 'قيمة المخزون', className: 'text-[color:var(--c-green-600)] font-medium', render: (product) => <MoneyAmount plain value={inventoryTotals.stockOf(product) * inventoryTotals.costOf(product)} /> },
              ]}
            />
          </div>
        </CardShell>
      )}

      {validType === 'production' && (
        <CardShell>
          <div className="card-header">
            <h3 className="font-semibold">دفعات التصنيع</h3>
          </div>
          <div className="card-body">
            <StaticReportTable
              tableClassName="data-table w-full"
              data={batches}
              keyExtractor={(batch) => String(batch.id)}
              emptyMode="headers-only"
              emptyRowText="لا توجد دفعات تصنيع"
              columns={[
                { key: 'num', header: 'رقم الدفعة', className: 'font-mono font-bold', render: (batch) => String(batch.batchNumber ?? '-') },
                { key: 'qty', header: 'الكمية', render: (batch) => <Stable>{formatNumber(Number(batch.actualQuantity ?? 0) || Number(batch.plannedQuantity ?? 0))}</Stable> },
                { key: 'status', header: 'الحالة', render: (batch) => String(batch.status ?? '-') },
                { key: 'cost', header: 'التكلفة', render: (batch) => <MoneyAmount plain value={Number(batch.totalCost ?? 0)} /> },
              ]}
            />
          </div>
        </CardShell>
      )}

      {validType === 'customers' && (
        <CardShell>
          <div className="card-header">
            <h3 className="font-semibold">مديونيات العملاء</h3>
          </div>
          <div className="card-body">
            <StaticReportTable
              tableClassName="data-table w-full"
              data={debts}
              keyExtractor={(debt) => String(debt.id)}
              emptyMode="headers-only"
              emptyRowText="لا توجد مديونيات"
              columns={[
                { key: 'cust', header: 'العميل', className: 'font-medium', render: (debt) => String(debt.customer ?? '-') },
                { key: 'phone', header: 'الهاتف', render: (debt) => String(debt.phone ?? '-') },
                { key: 'cnt', header: 'عدد الفواتير', render: (debt) => <Stable>{formatNumber(Number(debt.invoicesCount ?? 0), 0)}</Stable> },
                { key: 'debt', header: 'المديونية', className: 'text-[color:var(--c-red-600)] font-medium', render: (debt) => <MoneyAmount plain value={Number(debt.totalDebt ?? 0)} /> },
              ]}
            />
          </div>
        </CardShell>
      )}
    </div>
  );
}
