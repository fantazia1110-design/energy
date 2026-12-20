'use client';

import { Button, ButtonLink } from '@/design/primitives/Button';
import { ErrorState } from '@/design/primitives/feedback/Feedback';
import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Boxes, Search, ArrowUpRight, ArrowDownRight, Scale } from 'lucide-react';
import StandardTemplate from '@/components/templates/FormTemplates';
import DataTable from '@/design/primitives/table/DataTable';
import { StatusBadge as StatusBadge } from '@/design/primitives/Badge';
import Select from '@/design/primitives/field/Select';
import { TextField } from '@/design/primitives/Field';
import { getLocalizedName } from '@/lib/localization';
import { formatDate, formatNumber } from '@/lib/utils';
import { sectionHref, fetchAllListJson } from '@/lib/section-api';
import { moduleCssVars } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import { CardShell } from '@/design/primitives/Card';
import StatRow from '@/design/primitives/StatRow';
import { StatCard } from '@/design/primitives/Card';

interface Movement {
  id: string;
  itemType: string;
  itemId: string;
  movementType: string;
  quantity: string;
  quantityBefore: string;
  quantityAfter: string;
  notes?: string | null;
  referenceType?: string | null;
  referenceId?: string | null;
  createdAt: string;
  productName?: { ar: string; en?: string } | null;
  rawMaterialName?: { ar: string; en?: string } | null;
}

const movementLabels: Record<string, string> = {
  purchase: 'شراء / توريد',
  manual_add: 'إضافة يدوية',
  production_consumption: 'استهلاك تصنيع',
  sale: 'بيع',
  return: 'مرتجع',
  damaged: 'تالف',
  expired: 'منتهي الصلاحية',
  adjustment: 'تسوية',
  transfer: 'تحويل / صرف',
};

const movementStatus: Record<string, string> = {
  purchase: 'normal',
  manual_add: 'normal',
  return: 'normal',
  sale: 'confirmed',
  production_consumption: 'in_progress',
  damaged: 'critical',
  expired: 'critical',
  transfer: 'warning',
  adjustment: 'draft',
};

export default function InventoryMovementsView({ sectionId }: { sectionId?: SectionId }) {
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const [movements, setMovements] = useState<Movement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState(() => (typeof window !== 'undefined' ? (new URLSearchParams(window.location.search).get('kind') || '') : ''));

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true); setError(false); setMovements([]);
      try {
        const json = await fetchAllListJson(`/api/inventory/movements${sectionId ? `?section=${sectionId}` : ''}`);
        if (!json?.success || !Array.isArray(json.data)) throw new Error('unavailable');
        if (!cancelled) setMovements(json.data);
      } catch {
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [sectionId, attempt]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return movements.filter((movement) => {
      if (filterType && movement.itemType !== filterType) return false;
      if (!q) return true;
      const name =
        movement.itemType === 'product'
          ? getLocalizedName(movement.productName || { ar: '' })
          : getLocalizedName(movement.rawMaterialName || { ar: '' });
      return (
        name.toLowerCase().includes(q) ||
        (movement.notes || '').toLowerCase().includes(q) ||
        (movementLabels[movement.movementType] || movement.movementType)
          .toLowerCase()
          .includes(q)
      );
    });
  }, [movements, search, filterType]);

  if (loading) return <div role="status">جاري تحميل الحركات...</div>;
  if (error) return <ErrorState description="تعذر تحميل حركات المخزون." onRetry={() => setAttempt(n => n + 1)} />;

  return (
    <div data-section="inventory" style={moduleCssVars('inventory')}>
      <StandardTemplate
        icon={<Boxes />}
        title="حركات المخزون"
        subtitle="آخر 500 حركة كحد أقصى في هذا القسم؛ لا تمثل كامل السجل عند تجاوز الحد."
        actions={
          <>
            <div className="page-header-search">
              <Search size={15} />
              <TextField
                bare
                type="text"
                placeholder="بحث بالصنف أو الملاحظات..."
                value={search}
                onChange={setSearch}
              />
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <ButtonLink variant="back" href={`${base}/inventory`} >
                <ArrowRight size={18} />
                رجوع للمخزون
              </ButtonLink>
              <ButtonLink variant="primary" href={`${base}/inventory/add`} >
                إضافة حركة
              </ButtonLink>
            </div>
          </>
        }
      />

      <CardShell className="card-body mb-4">
        <div className="flex items-center gap-3 flex-wrap">
          <Search size={18} className="text-[color:var(--c-slate-400)]" />
          <div className="max-w-xs w-full">
            <Select
              placeholder="كل الأنواع"
              options={[
                { value: '', label: 'كل الأنواع' },
                { value: 'product', label: 'منتجات تامة' },
                { value: 'raw_material', label: 'مواد خام' },
              ]}
              value={filterType}
              onChange={setFilterType}
            />
          </div>
          <span className="text-sm font-bold text-[color:var(--c-slate-500)]"><span className="num-text">{formatNumber(filtered.length, 0)}</span> حركة</span>
        </div>
      </CardShell>

      <DataTable
        data={filtered}
        keyExtractor={(item) => item.id}
        isLoading={loading}
        emptyMessage="لا توجد حركات مخزون مسجلة"
        columns={[
          {
            key: 'date',
            header: 'التاريخ',
            render: (item) => formatDate(item.createdAt),
          },
          {
            key: 'name',
            header: 'الصنف',
            render: (item) => (
              <div>
                <div className="font-extrabold">
                  {item.itemType === 'product'
                    ? getLocalizedName(item.productName || { ar: 'منتج' })
                    : getLocalizedName(item.rawMaterialName || { ar: 'مادة خام' })}
                </div>
                <div className="text-xs text-[color:var(--c-slate-500)]">
                  {item.itemType === 'product' ? 'منتج تام' : 'مادة خام'}
                </div>
              </div>
            ),
          },
          {
            key: 'type',
            header: 'نوع الحركة',
            render: (item) => (
              <StatusBadge
                status={movementStatus[item.movementType] || 'draft'}
                label={movementLabels[item.movementType] || item.movementType}
              />
            ),
          },
          {
            key: 'quantity',
            header: 'الكمية',
            render: (item) => (
              <span className="font-extrabold num-text">{formatNumber(Number(item.quantity) || 0)}</span>
            ),
          },
          {
            key: 'before',
            header: 'قبل',
            render: (item) => <span className="num-text">{formatNumber(Number(item.quantityBefore) || 0)}</span>,
          },
          {
            key: 'after',
            header: 'بعد',
            render: (item) => <span className="num-text">{formatNumber(Number(item.quantityAfter) || 0)}</span>,
          },
          {
            key: 'notes',
            header: 'ملاحظات',
            render: (item) => item.notes || '—',
          },
        ]}
      />
    </div>
  );
}
