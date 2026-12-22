'use client';
import StatRow from '@/design/primitives/StatRow';

import React, { useEffect, useState } from 'react';
import {
  TrendingUp,
  TrendingDown,
  BarChart3,
  Banknote,
  Package,
  Users,
  Factory,
  FileText,
  Download,
  Calendar,
  Filter,
  Wallet,
} from 'lucide-react';
import { t, getLocalizedName } from '@/lib/localization';
import { StatCard as StatCard } from '@/design/primitives/Card';
import { HeaderActionButton as HeaderActionButton } from '@/design/primitives/Button';
import { formatCurrency, formatNumber, formatDigits } from '@/lib/utils';
import { downloadJson } from '@/lib/download-file';
import { sectionHref } from '@/lib/section-api';
import { moduleCssVars, MODULE_COLORS, SECTIONS } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import SectionHeaderBar from '@/components/shell/SectionHeaderBar';
import Stable from '@/design/primitives/StableSpan';
import { MoneyAmount as MoneyAmount } from '@/design/primitives/Text';
import DateTimePicker from '@/design/primitives/field/DateTimePicker';
import { StaticReportTable } from '@/design/table/TablePresets';
import { Button } from '@/design/primitives/Button';
import { useToast } from '@/design/primitives/feedback/Toast';
import { RPV_COLORS } from '@/design/palette/screens/reports';
import { CardShell } from '@/design/primitives/Card';

interface ReportCard {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  color: string;
  href: string;
  /** لون الـ hover —usually لون القسم. */
  liftColor?: string;
}

/* لون التقارير من MODULE_COLORS (أخضر) — بيتبعت لكل كارت كـ --lift-c */
const REPORT_LIFT = MODULE_COLORS['reports'].main;

const reportCards: ReportCard[] = [
  {
    id: 'sales',
    title: 'تقرير المبيعات',
    description: 'تحليل المبيعات اليومية والشهرية والسنوية',
    icon: <TrendingUp size={24} />,
    color: 'bg-[color:var(--c-green-100)] text-[color:var(--c-green-600)]',
    href: '/reports/sales',
  },
  {
    id: 'profit',
    title: 'تقرير الأرباح',
    description: 'تحليل هوامش الربح والعوائد',
    icon: <Banknote size={24} />,
    color: 'bg-[color:var(--c-blue-100)] text-[color:var(--c-blue-600)]',
    href: '/reports/profit',
  },
  {
    id: 'costs',
    title: 'تقرير التكاليف',
    description: 'تحليل تكاليف الإنتاج والمصروفات',
    icon: <TrendingDown size={24} />,
    color: 'bg-[color:var(--c-red-100)] text-[color:var(--c-red-600)]',
    href: '/reports/costs',
  },
  {
    id: 'inventory',
    title: 'تقرير المخزون',
    description: 'حالة المخزون والحركات',
    icon: <Package size={24} />,
    color: 'bg-[color:var(--c-amber-100)] text-[color:var(--c-amber-600)]',
    href: '/reports/inventory',
  },
  {
    id: 'production',
    title: 'تقرير التصنيع',
    description: 'تحليل دفعات التصنيع والفاقد',
    icon: <Factory size={24} />,
    color: 'bg-[color:var(--c-purple-100)] text-[color:var(--c-purple-600)]',
    href: '/reports/production',
  },
  {
    id: 'customers',
    title: 'تقرير العملاء',
    description: 'تحليل بيانات العملاء والمديونيات',
    icon: <Users size={24} />,
    color: 'bg-[color:var(--c-cyan-100)] text-[color:var(--c-cyan-600)]',
    href: '/reports/customers',
  },
];

interface ReportSummary {
  stats: {
    totalSales: number;
    totalCost: number;
    grossProfit: number;
    profitMargin: number;
    totalInvoices: number;
    totalCustomers: number;
    totalExpenses: number;
    totalUnitsSold: number;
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

const emptySummary: ReportSummary = {
  stats: {
    totalSales: 0,
    totalCost: 0,
    grossProfit: 0,
    profitMargin: 0,
    totalInvoices: 0,
    totalCustomers: 0,
    totalExpenses: 0,
    totalUnitsSold: 0,
    cogsTotal: 0,
  },
  salesData: [],
  topProducts: [],
  recentExpenses: [],
};

/** صفحة التقارير - تعمل داخل نطاق أي قسم */
export default function ReportsView({ sectionId }: { sectionId?: SectionId }) {
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const toast = useToast();
  const [dateRange, setDateRange] = useState(() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const local = (date: Date) =>
      new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    return { from: local(start), to: local(now) };
  });
  const [draftDateRange, setDraftDateRange] = useState(dateRange);
  const [showStats, setShowStats] = useState(false);
  const [summary, setSummary] = useState<ReportSummary>(emptySummary);
  const [summaryError, setSummaryError] = useState(false);

  const applyDateRange = () => {
    if (draftDateRange.from > draftDateRange.to) {
      toast.error('فترة غير صالحة', 'تاريخ البداية بعد تاريخ النهاية.');
      return;
    }
    setDateRange({ ...draftDateRange });
    toast.success('تطبيق الفترة', `تم تحديث التقارير من ${draftDateRange.from} إلى ${draftDateRange.to}`);
  };

  const exportReports = () => {
    const payload = {
      section: sectionId ?? null,
      from: dateRange.from,
      to: dateRange.to,
      summary,
    };
    downloadJson(payload, `reports-${sectionId ?? 'all'}-${dateRange.from}-${dateRange.to}.json`);
    toast.success('تصدير التقارير', 'تم تصدير ملخص التقارير إلى ملف JSON.');
  };

  useEffect(() => {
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
  }, [dateRange, sectionId]);

  const periodStats = summary.stats;
  const salesData = summary.salesData;
  const topProducts = summary.topProducts;
  const chartMax = Math.max(0, ...salesData.flatMap((m) => [m.sales, m.cost]));

  return (
    <div data-section="reports" style={moduleCssVars('reports')}>
      {/* الترويسة الموحّدة — نفس ترويسات باقي الأقسام، ورابط لوحة التحكم بيترسم تلقائياً */}
      <SectionHeaderBar
        title={t('reports.title')}
        subtitle={sectionId ? `تقارير وتحليلات ${SECTIONS[sectionId].name}` : 'تقارير وتحليلات شاملة للنظام'}
        icon={TrendingUp}
        color={sectionId ? SECTIONS[sectionId].color : MODULE_COLORS['reports'].main}
        colorLight={sectionId ? SECTIONS[sectionId].colorLight : MODULE_COLORS['reports'].light}
        hideSearch
        hideFilter
        hideSelect
        hideImportExport
        hideStats
        search={{ value: '', onChange: () => {} }}
        filtersOpen={false}
        onToggleFilters={() => {}}
        extraActions={
          <>
            <HeaderActionButton label="تصدير التقارير" icon={<Download size={18} />} color={MODULE_COLORS['reports'].main} colorLight={MODULE_COLORS['reports'].light} index={1} onClick={exportReports} />
            <HeaderActionButton label="الإحصائيات" icon={<BarChart3 size={18} />} color={showStats ? RPV_COLORS.red500 : MODULE_COLORS['reports'].main} colorLight={showStats ? RPV_COLORS.red400 : MODULE_COLORS['reports'].light} index={2} onClick={() => setShowStats(!showStats)} />
          </>
        }
      />

      {/* فلترة التاريخ */}
      <CardShell className="mb-6">
        <div className="card-body">
          <div className="reports-date-filter reports-date-row flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <Calendar size={20} className="text-[var(--text-muted)]" />
              <span className="text-sm font-medium">الفترة:</span>
            </div>
            <DateTimePicker
              className="w-full flex-1 sm:w-44 sm:flex-none"
              ariaLabel="الفترة من تاريخ"
              value={draftDateRange.from}
              onChange={(v) => setDraftDateRange({ ...draftDateRange, from: v })}
            />
            <span className="text-[var(--text-muted)]">إلى</span>
            <DateTimePicker
              className="w-full flex-1 sm:w-44 sm:flex-none"
              ariaLabel="الفترة إلى تاريخ"
              value={draftDateRange.to}
              onChange={(v) => setDraftDateRange({ ...draftDateRange, to: v })}
            />
            <Button variant="primary" bare type="button" onClick={applyDateRange}>
              <Filter size={18} />
              تطبيق
            </Button>
          </div>
        </div>
      </CardShell>

      {summaryError && (
        <CardShell className="mb-6">
          <div className="card-body text-center">
            <p className="text-sm font-medium">تعذّر تحميل ملخص التقارير — الأرقام المعروضة قد لا تكون محدثة.</p>
          </div>
        </CardShell>
      )}

      {/* إحصائيات الفترة */}
      {showStats && (
        <StatRow>
              {[
                { label: 'إجمالي المبيعات', value: <MoneyAmount plain value={periodStats.totalSales} />, icon: <TrendingUp size={20} /> },
                { label: 'إجمالي التكاليف', value: <MoneyAmount plain value={periodStats.totalCost + (periodStats.cogsTotal ?? 0)} />, icon: <TrendingDown size={20} />, subtitle: `مصروفات ${formatNumber(periodStats.totalExpenses)} · تكلفة بضاعة ${formatNumber(periodStats.cogsTotal ?? 0)}` },
                { label: 'صافي الربح', value: <MoneyAmount plain value={periodStats.grossProfit} />, icon: <Banknote size={20} />, subtitle: 'هامش الربح: ' + formatNumber(periodStats.profitMargin) + '%' },
                { label: 'عدد الفواتير', value: formatNumber(periodStats.totalInvoices), icon: <FileText size={20} /> },
              ].map((s, i) => (
                <StatCard key={s.label} label={s.label} value={s.value} icon={s.icon} subtitle={s.subtitle} index={i} />
              ))}
        </StatRow>
      )}

      {/* بطاقات التقارير */}
      <h2 className="text-lg font-semibold mb-4">التقارير المتاحة</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8 report-card-grid">
        {reportCards.map((report) => (
          <a
            key={report.id}
            href={`${base}${report.href}`}
            className="lift-card card"
            style={{ ['--lift-c' as string]: report.liftColor ?? REPORT_LIFT }}
          >
            <div className="card-body">
              <div className="flex items-start gap-4">
                <div className={`w-12 h-12 dsr-chip ${report.color} flex items-center justify-center shrink-0 transition-transform duration-[var(--ds-t-0p3)]`}>
                  {report.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold mb-1">{report.title}</h3>
                  <p className="text-sm text-[var(--text-secondary)]">
                    {report.description}
                  </p>
                </div>
              </div>
            </div>
          </a>
        ))}
      </div>

      {/* الرسوم البيانية */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* رسم بياني المبيعات */}
        <CardShell>
          <div className="card-header">
            <h3 className="font-semibold">المبيعات والتكاليف الشهرية</h3>
          </div>
          <div className="card-body">
            <div className="space-y-4">
              {salesData.map((month) => (
                <div key={month.month}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium">{month.month}</span>
                    <span className="text-sm text-[var(--text-muted)]">
                      <Stable><MoneyAmount plain value={month.sales} /></Stable>
                    </span>
                  </div>
                  <div className="flex gap-1">
                    <div
                      className="h-2 bg-[color:var(--c-green-500)] rounded rpv-auto-1"
                      
                     style={{ ['--rpv-dyn-1' as string]: `${chartMax ? Math.min(100, Math.max(0, (month.sales / chartMax) * 100)) : 0}%` }} />
                    <div
                      className="h-2 bg-[color:var(--c-red-300)] rounded rpv-auto-2"
                      
                     style={{ ['--rpv-dyn-2' as string]: `${chartMax ? Math.min(100, Math.max(0, (month.cost / chartMax) * 100)) : 0}%` }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-6 mt-4 pt-4 border-t border-[var(--border)]">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-[color:var(--c-green-500)] rounded" />
                <span className="text-sm">المبيعات</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-[color:var(--c-red-300)] rounded" />
                <span className="text-sm">التكاليف</span>
              </div>
            </div>
          </div>
        </CardShell>

        {/* أكثر المنتجات مبيعاً */}
        <CardShell>
          <div className="card-header">
            <h3 className="font-semibold">أكثر المنتجات مبيعاً</h3>
          </div>
          <div className="card-body p-0">
            <StaticReportTable
              tableClassName="table"
              emptyMode="headers-only"
              emptyRowText="لا توجد مبيعات في هذه الفترة"
              data={topProducts}
              keyExtractor={(_, i) => String(i)}
              columns={[
                { key: 'name', header: 'المنتج', className: 'font-medium', render: (p) => getLocalizedName(p.name) },
                { key: 'quantity', header: 'الكمية', render: (p) => <Stable className="num-text">{formatNumber(p.quantity)}</Stable> },
                { key: 'revenue', header: 'الإيرادات', className: 'text-[color:var(--c-green-600)] font-medium', render: (p) => <Stable><MoneyAmount plain value={p.revenue} /></Stable> },
              ]}
            />
          </div>
        </CardShell>
      </div>

      {/* إحصائيات إضافية */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <CardShell className="card-body text-center">
          <FileText className="mx-auto text-[color:var(--c-blue-600)] mb-2" size={32} />
          <p className="text-2xl font-bold"><Stable className="num-text">{formatNumber(periodStats.totalInvoices)}</Stable></p>
          <p className="text-sm text-[var(--text-secondary)]">فاتورة</p>
        </CardShell>
        <CardShell className="card-body text-center">
          <Users className="mx-auto text-[color:var(--c-green-600)] mb-2" size={32} />
          <p className="text-2xl font-bold"><Stable className="num-text">{formatNumber(periodStats.totalCustomers)}</Stable></p>
          <p className="text-sm text-[var(--text-secondary)]">عميل نشط</p>
        </CardShell>
        <CardShell className="card-body text-center">
          <Package className="mx-auto text-[color:var(--c-purple-600)] mb-2" size={32} />
          <p className="text-2xl font-bold"><Stable className="num-text">{formatNumber(periodStats.totalUnitsSold)}</Stable></p>
          <p className="text-sm text-[var(--text-secondary)]">وحدة مباعة</p>
        </CardShell>
        <CardShell className="card-body text-center">
          <Wallet className="mx-auto text-[color:var(--c-amber-600)] mb-2" size={32} />
          <p className="text-2xl font-bold"><Stable><MoneyAmount plain value={periodStats.totalExpenses} /></Stable></p>
          <p className="text-sm text-[var(--text-secondary)]">إجمالي المصروفات</p>
        </CardShell>
      </div>
    </div>
  );
}
