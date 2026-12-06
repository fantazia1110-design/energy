'use client';
import StatRow from '@/design/primitives/StatRow';

import {
  Award, Banknote, BarChart3, Beaker, Boxes, Factory, FileBarChart2, FlaskConical,
  Package, RefreshCw, TrendingUp, Truck, Users, Wallet,
} from 'lucide-react';
import { FormCard, StatCard } from '@/design/primitives/Card';
import { Button } from '@/design/primitives/Button';
import { CountText, MoneyAmount, PercentText } from '@/design/primitives/Text';
import { SectionLink } from './SectionPage.parts';
import type { SectionInsights } from '@/lib/use-section-insights';

interface SectionDashboardInsightsProps {
  sectionId: string;
  sectionName: string;
  color: string;
  colorLight: string;
  insights: SectionInsights | null;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  inventoryHref: string;
  counts?: { products: number; formulas: number; rawMaterials: number; suppliers: number };
}

/** لوحة التحليلات الموحّدة: مؤشرات + رسم بياني + تقارير، من واجهات البرنامج الحقيقية.
 *  لا توجد ألوان أو ظلال أو مقاسات محلية — كل شيء من المصادر المركزية للتصميم. */
export default function SectionDashboardInsights({
  sectionId,
  sectionName,
  color,
  colorLight,
  insights,
  loading,
  error,
  onRetry,
  inventoryHref,
  counts = { products: 0, formulas: 0, rawMaterials: 0, suppliers: 0 },
}: SectionDashboardInsightsProps) {
  const month = new Intl.DateTimeFormat('ar-EG', { month: 'long' }).format(new Date());
  const ready = !!insights && !loading;
  const sales = insights?.sales;
  const purchases = insights?.purchases;

  const headline = [
    { title: 'صافي المبيعات', value: sales ? <MoneyAmount plain value={sales.net} /> : '…', subtitle: <><CountText value={sales?.invoices ?? 0} /> فاتورة خلال {month}</>, icon: <TrendingUp size={20} />, color, colorLight },
    { title: 'الربح الإجمالي', value: sales ? <MoneyAmount plain value={sales.profit} /> : '…', subtitle: 'بعد المصروفات والتكلفة', icon: <Banknote size={20} />, color: 'var(--sp-violet-600)', colorLight: 'var(--sp-violet-400)' },
    { title: 'هامش الربح', value: sales ? <PercentText value={sales.margin} /> : '…', subtitle: 'من صافي المبيعات', icon: <BarChart3 size={20} />, color: 'var(--sp-cyan-600)', colorLight: 'var(--sp-cyan-400)' },
    { title: 'المشتريات المستلمة', value: purchases ? <MoneyAmount plain value={purchases.received} /> : '…', subtitle: <>المدفوع {purchases ? <MoneyAmount plain value={purchases.paid} /> : '—'}</>, icon: <Truck size={20} />, color: 'var(--sp-amber-600)', colorLight: 'var(--sp-amber-400)' },
  ];

  const operations = [
    { label: 'إجمالي المصروفات', value: <MoneyAmount plain value={insights?.expenses ?? 0} />, hint: 'مصروفات القسم', icon: <Wallet size={20} />, color: 'var(--sp-amber-600)', colorLight: 'var(--sp-amber-400)' },
    { label: 'الديون المستحقة', value: <MoneyAmount plain value={insights?.debts.total ?? 0} />, hint: <><CountText value={insights?.debts.overdue ?? 0} /> متأخرة من <CountText value={insights?.debts.customers ?? 0} /> عميل</>, icon: <Users size={20} />, color: 'var(--sp-red-600)', colorLight: 'var(--sp-red-400)' },
    { label: 'أرصدة الموردين', value: <MoneyAmount plain value={purchases?.balances ?? 0} />, hint: <><CountText value={purchases?.suppliers ?? 0} /> مورد • <CountText value={purchases?.orders ?? 0} /> أمر شراء</>, icon: <Truck size={20} />, color: 'var(--sp-blue-600)', colorLight: 'var(--sp-blue-400)' },
    { label: 'قيمة المخزون', value: <MoneyAmount plain value={insights?.inventory.value ?? 0} />, hint: <><CountText value={insights?.inventory.items ?? 0} /> صنف بالتكلفة</>, icon: <Boxes size={20} />, color: 'var(--sp-violet-600)', colorLight: 'var(--sp-violet-400)' },
  ];

  const inventoryStats = [
    { title: 'المنتجات', value: counts.products, subtitle: 'منتج نهائي', icon: <Package size={20} />, color, colorLight },
    { title: 'التركيبات', value: counts.formulas, subtitle: 'تركيبة', icon: <Beaker size={20} />, color: 'var(--sp-violet-600)', colorLight: 'var(--sp-violet-400)' },
    { title: 'المواد الخام', value: counts.rawMaterials, subtitle: 'مادة', icon: <FlaskConical size={20} />, color: 'var(--sp-cyan-600)', colorLight: 'var(--sp-cyan-400)' },
    { title: 'الموردون', value: counts.suppliers, subtitle: 'مورد', icon: <Truck size={20} />, color: 'var(--sp-amber-600)', colorLight: 'var(--sp-amber-400)' },
  ];

  /** مستوى العمود 1..10 — بلا أنماط inline، القيم من بيانات حقيقية. */
  const levelOf = (value: number, max: number) => Math.max(1, Math.min(10, Math.round((value / Math.max(1, max)) * 10)));
  const monthly = sales?.monthly ?? [];
  const chartMax = Math.max(1, ...monthly.flatMap((m) => [m.sales, m.cost]));
  const topProducts = sales?.topProducts ?? [];
  const productMax = Math.max(1, ...topProducts.map((p) => p.revenue));

  const base = `/${sectionId}`;
  const reportLinks = [
    { label: 'تقرير المبيعات', href: `${base}/reports/sales` },
    { label: 'تقرير المشتريات', href: `${base}/purchases/report` },
    { label: 'تقرير المخزون', href: `${base}/reports/inventory` },
    { label: 'تقرير العملاء', href: `${base}/reports/customers` },
  ];

  return (
    <div className="bravo-analytics">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {headline.map((card, index) => (
          <StatCard key={card.title} title={card.title} value={card.value} subtitle={card.subtitle} icon={card.icon} delay={index + 1} color={card.color} colorLight={card.colorLight} />
        ))}
      </div>

      <div className="bravo-analytics-grid">
        <FormCard
          title="أداء المبيعات"
          subtitle={`آخر ${monthly.length || 6} أشهر — ${sectionName}`}
          icon={BarChart3}
          accent={color}
        >
          <div className="bravo-analytics-legend" aria-hidden="true">
            <span className="is-sales"><i />المبيعات</span>
            <span className="is-cost"><i />التكلفة</span>
          </div>
          {ready && monthly.length > 0 ? (
            <div className="bravo-analytics-chart" role="img" aria-label={`مبيعات وتكلفة آخر ${monthly.length} أشهر`}>
              {monthly.map((row) => (
                <div className="bravo-analytics-bar-group" key={row.month}>
                  <div className="bravo-analytics-bars" aria-hidden="true">
                    <span className="bravo-analytics-bar" data-level={levelOf(row.sales, chartMax)} />
                    <span className="bravo-analytics-bar is-cost" data-level={levelOf(row.cost, chartMax)} />
                  </div>
                  <span className="bravo-analytics-month">{row.month}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="bravo-analytics-empty">{loading ? 'جاري تحميل أداء المبيعات…' : 'لا توجد بيانات مبيعات كافية لرسم الأداء.'}</p>
          )}
          <p className="bravo-analytics-note">خلال {month}: <b><CountText value={sales?.invoices ?? 0} /> فاتورة</b> • <b><CountText value={sales?.units ?? 0} /> وحدة مباعة</b></p>
        </FormCard>

        <FormCard
          title="الأكثر مبيعاً"
          subtitle={month}
          icon={Award}
          accent="var(--sp-emerald-500)"
          actions={<SectionLink label="كل التقارير" color="var(--sp-emerald-500)" href={`${base}/reports`} />}
        >
          {ready && topProducts.length > 0 ? (
            <ol className="bravo-analytics-rank">
              {topProducts.map((product) => (
                <li key={product.name}>
                  <span className="bravo-analytics-rank-name">{product.name}</span>
                  <span className="bravo-analytics-rank-value"><MoneyAmount plain value={product.revenue} /></span>
                  <span className="bravo-analytics-rank-track" aria-hidden="true">
                    <span className="bravo-analytics-rank-fill" data-level={levelOf(product.revenue, productMax)} />
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="bravo-analytics-empty">{loading ? 'جاري تحميل المنتجات…' : `لا توجد مبيعات مسجلة خلال ${month}.`}</p>
          )}
        </FormCard>
      </div>

      <FormCard
        className="animate-slide-up"
        title="التقارير والمؤشرات الحسابية"
        subtitle={`أرقام حية من ${sectionName} — ${month}`}
        icon={FileBarChart2}
        accent="var(--sp-emerald-500)"
      >
        {error && !insights ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold text-[var(--text-secondary)] m-0">تعذّر حساب المؤشرات. تحقق من تشغيل قاعدة البيانات ثم أعد المحاولة.</p>
            <Button variant="secondary" size="sm" onClick={onRetry} icon={<RefreshCw size={16} />}>إعادة المحاولة</Button>
          </div>
        ) : (
          <>
            <StatRow>
              {operations.map((metric, index) => (
                <StatCard
                  key={metric.label}
                  title={metric.label}
                  value={ready ? metric.value : '—'}
                  subtitle={metric.hint}
                  icon={metric.icon}
                  delay={index + 5}
                  color={metric.color}
                  colorLight={metric.colorLight}
                />
              ))}
            </StatRow>
            <nav aria-label="روابط التقارير" className="bravo-analytics-links">
              {reportLinks.map((link) => (
                <SectionLink key={link.label} label={link.label} color="var(--sp-emerald-500)" href={link.href} />
              ))}
            </nav>
          </>
        )}
      </FormCard>

      <FormCard
        title={`المخزون - ${sectionName}`}
        subtitle="نظرة سريعة على الأصناف والأرصدة"
        icon={Boxes}
        accent="var(--sp-orange-600)"
        actions={<SectionLink label="إدارة المخزون" color="var(--sp-orange-600)" href={inventoryHref} />}
      >
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {inventoryStats.map((stat, index) => (
            <StatCard
              key={stat.title}
              title={stat.title}
              value={<CountText value={stat.value} />}
              subtitle={stat.subtitle}
              icon={stat.icon}
              delay={index + 9}
              color={stat.color}
              colorLight={stat.colorLight}
            />
          ))}
        </div>
      </FormCard>
    </div>
  );
}
