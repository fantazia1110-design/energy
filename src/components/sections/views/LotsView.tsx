'use client';

/**
 * اللوتات والصلاحية (هجرة 023) — نفس نظام شاشات المخزن المركزي:
 * StandardTemplate + StatRow + DataTable + StatusBadge، بلا ألوان جديدة.
 * الترتيب من الـAPI FEFO: الأقرب انتهاءً أولاً، وهو ترتيب الصرف في التصنيع.
 */
import { ButtonLink } from '@/design/primitives/Button';
import { ErrorState } from '@/design/primitives/feedback/Feedback';
import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, CalendarClock, Layers, Search } from 'lucide-react';
import StandardTemplate from '@/components/templates/FormTemplates';
import DataTable from '@/design/primitives/table/DataTable';
import { StatusBadge } from '@/design/primitives/Badge';
import Select from '@/design/primitives/field/Select';
import { TextField } from '@/design/primitives/Field';
import { getLocalizedName } from '@/lib/localization';
import { formatDate, formatNumber } from '@/lib/utils';
import { sectionHref } from '@/lib/section-api';
import { moduleCssVars, type SectionId } from '@/config/sections';
import { CardShell, StatCard } from '@/design/primitives/Card';
import StatRow from '@/design/primitives/StatRow';

interface Lot {
  id: string;
  itemType: string;
  lotNumber: string | null;
  warehouseName: { ar: string; en?: string } | string | null;
  quantity: string;
  reservedQuantity: string;
  availableQuantity: string;
  unitCost: string;
  manufactureDate: string | null;
  expiryDate: string | null;
  receivedAt: string;
  sourceType: string | null;
  status: string;
  itemName: { ar: string; en?: string } | string | null;
  daysUntilExpiry: number | null;
  alertLevel: 'expired' | 'critical' | 'warning' | 'ok' | 'none';
}

interface SummaryBucket { lots: number; quantity: string }
interface LotsSummary {
  expired: SummaryBucket;
  critical: SummaryBucket;
  warning: SummaryBucket;
  noExpiry: SummaryBucket;
  warnDays: number;
}

const ITEM_LABELS: Record<string, string> = {
  raw_material: 'مادة خام',
  packaging: 'عبوات وتغليف',
  product: 'منتج تام',
};

const SOURCE_LABELS: Record<string, string> = {
  goods_receipt: 'استلام مشتريات',
  production_batch: 'دفعة تصنيع',
  manual: 'إدخال يدوي',
  return: 'مرتجع',
  opening: 'رصيد افتتاحي',
};

const ALERT_BADGE: Record<Lot['alertLevel'], { label: string; tone: 'red' | 'orange' | 'amber' | 'green' | 'neutral' }> = {
  expired: { label: 'منتهية الصلاحية', tone: 'red' },
  critical: { label: 'تنتهي قريباً جداً', tone: 'orange' },
  warning: { label: 'قربت تنتهي', tone: 'amber' },
  ok: { label: 'صالحة', tone: 'green' },
  none: { label: 'بلا تاريخ صلاحية', tone: 'neutral' },
};

const STATUS_LABELS: Record<string, string> = {
  active: 'نشط',
  depleted: 'نفد',
  quarantined: 'محجوز للفحص',
  disposed: 'تم التخلص منه',
};

function itemLabel(lot: Lot): string {
  if (!lot.itemName) return 'صنف';
  return typeof lot.itemName === 'string' ? lot.itemName : getLocalizedName(lot.itemName);
}

function daysLabel(lot: Lot): string {
  if (lot.daysUntilExpiry === null) return '—';
  if (lot.daysUntilExpiry < 0) return `منتهية من ${formatNumber(-lot.daysUntilExpiry, 0)} يوم`;
  if (lot.daysUntilExpiry === 0) return 'تنتهي اليوم';
  return `متبقي ${formatNumber(lot.daysUntilExpiry, 0)} يوم`;
}

export default function LotsView({ sectionId }: { sectionId?: SectionId }) {
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const [lots, setLots] = useState<Lot[]>([]);
  const [summary, setSummary] = useState<LotsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterAlert, setFilterAlert] = useState('');
  const [scope, setScope] = useState('active');

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true); setError(false);
      try {
        const params = new URLSearchParams({ limit: '500' });
        if (sectionId) params.set('section', sectionId);
        if (scope === 'all') params.set('includeDepleted', '1');
        if (scope === 'expired') params.set('expiredOnly', '1');
        const json = await fetch(`/api/inventory/lots?${params}`).then((r) => r.json().catch(() => null));
        if (!json?.success || !Array.isArray(json.data)) throw new Error('unavailable');
        if (!cancelled) { setLots(json.data); setSummary(json.summary ?? null); }
      } catch {
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => { cancelled = true; };
  }, [sectionId, scope, attempt]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return lots.filter((lot) => {
      if (filterType && lot.itemType !== filterType) return false;
      if (filterAlert && lot.alertLevel !== filterAlert) return false;
      if (!q) return true;
      return (
        itemLabel(lot).toLowerCase().includes(q) ||
        (lot.lotNumber || '').toLowerCase().includes(q) ||
        (typeof lot.warehouseName === 'string' ? lot.warehouseName : lot.warehouseName ? getLocalizedName(lot.warehouseName) : '').toLowerCase().includes(q)
      );
    });
  }, [lots, search, filterType, filterAlert]);

  if ((loading && lots.length === 0) || error) {
    return (
      <div data-section="inventory" style={moduleCssVars('inventory')}>
        <StandardTemplate
          icon={<Layers />}
          title="اللوتات والصلاحية"
          subtitle="دفعات الاستلام والتصنيع مرتبة بالأقرب انتهاءً أولاً — نفس ترتيب الصرف في التصنيع"
        />
        {error
          ? <ErrorState description="تعذر تحميل اللوتات والصلاحية." onRetry={() => setAttempt((n) => n + 1)} />
          : <div role="status">جاري تحميل اللوتات...</div>}
      </div>
    );
  }

  return (
    <div data-section="inventory" style={moduleCssVars('inventory')}>
      <StandardTemplate
        icon={<Layers />}
        title="اللوتات والصلاحية"
        subtitle="دفعات الاستلام والتصنيع مرتبة بالأقرب انتهاءً أولاً — نفس ترتيب الصرف في التصنيع"
        actions={
          <>
            <div className="page-header-search">
              <Search size={15} />
              <TextField bare type="text" placeholder="بحث بالصنف أو رقم اللوت أو المستودع..." value={search} onChange={setSearch} />
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <ButtonLink variant="back" href={`${base}/inventory`}>
                <ArrowRight size={18} />
                رجوع للمخزون
              </ButtonLink>
            </div>
          </>
        }
      />

      {summary && (
        <StatRow>
          <StatCard label="لوتات منتهية الصلاحية" value={formatNumber(summary.expired.lots, 0)} subtitle={`كمية ${formatNumber(Number(summary.expired.quantity) || 0)}`} icon={<CalendarClock size={20} />} index={0} />
          <StatCard label="تنتهي قريباً جداً" value={formatNumber(summary.critical.lots, 0)} subtitle={`كمية ${formatNumber(Number(summary.critical.quantity) || 0)}`} icon={<CalendarClock size={20} />} index={1} />
          <StatCard label={`قربت تنتهي خلال ${formatNumber(summary.warnDays, 0)} يوم`} value={formatNumber(summary.warning.lots, 0)} subtitle={`كمية ${formatNumber(Number(summary.warning.quantity) || 0)}`} icon={<CalendarClock size={20} />} index={2} />
          <StatCard label="بلا تاريخ صلاحية" value={formatNumber(summary.noExpiry.lots, 0)} subtitle={`كمية ${formatNumber(Number(summary.noExpiry.quantity) || 0)}`} icon={<Layers size={20} />} index={3} />
        </StatRow>
      )}

      <CardShell className="card-body mb-4">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="min-w-[var(--p-px-150)] flex-1">
            <Select
              placeholder="كل الأنواع"
              options={[
                { value: '', label: 'كل الأنواع' },
                { value: 'raw_material', label: 'مواد خام' },
                { value: 'packaging', label: 'عبوات وتغليف' },
                { value: 'product', label: 'منتجات تامة' },
              ]}
              value={filterType}
              onChange={setFilterType}
            />
          </div>
          <div className="min-w-[var(--p-px-150)] flex-1">
            <Select
              placeholder="كل حالات الصلاحية"
              options={[
                { value: '', label: 'كل حالات الصلاحية' },
                { value: 'expired', label: 'منتهية الصلاحية' },
                { value: 'critical', label: 'تنتهي قريباً جداً' },
                { value: 'warning', label: 'قربت تنتهي' },
                { value: 'ok', label: 'صالحة' },
                { value: 'none', label: 'بلا تاريخ صلاحية' },
              ]}
              value={filterAlert}
              onChange={setFilterAlert}
            />
          </div>
          <div className="min-w-[var(--p-px-150)] flex-1">
            <Select
              placeholder="اللوتات النشطة"
              options={[
                { value: 'active', label: 'اللوتات النشطة' },
                { value: 'expired', label: 'المنتهية فقط' },
                { value: 'all', label: 'الكل شامل النافدة' },
              ]}
              value={scope}
              onChange={setScope}
            />
          </div>
          <span className="text-sm font-bold text-[color:var(--c-slate-500)]"><span className="num-text">{formatNumber(filtered.length, 0)}</span> لوت</span>
        </div>
      </CardShell>

      <DataTable
        data={filtered}
        keyExtractor={(item) => item.id}
        isLoading={loading}
        emptyMessage="لا توجد لوتات مسجلة — اللوت يتسجل من رقم التشغيلة وتاريخ الانتهاء في استلام المشتريات، ومن رقم الدفعة في التصنيع"
        columns={[
          {
            key: 'lotNumber',
            header: 'رقم اللوت',
            render: (item) => <span className="font-extrabold" dir="ltr">{item.lotNumber || '—'}</span>,
          },
          {
            key: 'name',
            header: 'الصنف',
            render: (item) => (
              <div>
                <div className="font-extrabold">{itemLabel(item)}</div>
                <div className="text-xs text-[color:var(--c-slate-500)]">{ITEM_LABELS[item.itemType] || item.itemType}</div>
              </div>
            ),
          },
          {
            key: 'warehouse',
            header: 'المستودع',
            render: (item) => (item.warehouseName ? (typeof item.warehouseName === 'string' ? item.warehouseName : getLocalizedName(item.warehouseName)) : '—'),
          },
          {
            key: 'quantity',
            header: 'الكمية',
            render: (item) => <span className="font-extrabold num-text">{formatNumber(Number(item.quantity) || 0)}</span>,
          },
          {
            key: 'reserved',
            header: 'المحجوز',
            render: (item) => <span className="num-text">{formatNumber(Number(item.reservedQuantity) || 0)}</span>,
          },
          {
            key: 'available',
            header: 'المتاح',
            render: (item) => <span className="font-extrabold num-text">{formatNumber(Number(item.availableQuantity) || 0)}</span>,
          },
          {
            key: 'manufacture',
            header: 'تاريخ التصنيع',
            render: (item) => (item.manufactureDate ? formatDate(item.manufactureDate) : '—'),
          },
          {
            key: 'expiry',
            header: 'تاريخ الانتهاء',
            render: (item) => (
              <div>
                <div>{item.expiryDate ? formatDate(item.expiryDate) : '—'}</div>
                <div className="text-xs text-[color:var(--c-slate-500)]">{daysLabel(item)}</div>
              </div>
            ),
          },
          {
            key: 'alert',
            header: 'حالة الصلاحية',
            render: (item) => (
              <StatusBadge label={ALERT_BADGE[item.alertLevel].label} tone={ALERT_BADGE[item.alertLevel].tone} />
            ),
          },
          {
            key: 'status',
            header: 'حالة اللوت',
            render: (item) => STATUS_LABELS[item.status] || item.status,
          },
          {
            key: 'unitCost',
            header: 'تكلفة الوحدة',
            render: (item) => <span className="num-text">{formatNumber(Number(item.unitCost) || 0)}</span>,
          },
          {
            key: 'source',
            header: 'المصدر',
            render: (item) => (item.sourceType ? SOURCE_LABELS[item.sourceType] || item.sourceType : '—'),
          },
          {
            key: 'receivedAt',
            header: 'تاريخ الدخول',
            render: (item) => formatDate(item.receivedAt),
          },
        ]}
      />
    </div>
  );
}
