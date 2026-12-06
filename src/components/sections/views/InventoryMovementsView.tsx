'use client';

import { ButtonLink } from '@/design/primitives/Button';
import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Boxes, Search, ArrowUpRight, ArrowDownRight, Scale } from 'lucide-react';
import StandardTemplate from '@/components/templates/FormTemplates';
import DataTable from '@/design/primitives/table/DataTable';
import { StatusBadge as StatusBadge } from '@/design/primitives/Badge';
import Select from '@/design/primitives/field/Select';
import { TextField } from '@/design/primitives/Field';
import { getLocalizedName } from '@/lib/localization';
import { formatDate, formatNumber } from '@/lib/utils';
import { sectionHref } from '@/lib/section-api';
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
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('');

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/inventory/movements?limit=500', { cache: 'no-store' });
        const json = await res.json();
        if (!cancelled) setMovements(json?.success ? json.data || [] : []);
      } catch {
        if (!cancelled) setMovements([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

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

  const inboundTypes = ['purchase', 'manual_add', 'return'];
  const inboundTotal = movements.filter((m) => inboundTypes.includes(m.movementType)).reduce((s, m) => s + (Number(m.quantity) || 0), 0);
  const outboundTotal = movements.filter((m) => !inboundTypes.includes(m.movementType)).reduce((s, m) => s + (Number(m.quantity) || 0), 0);

  return (
    <div data-section="inventory" style={moduleCssVars('inventory')}>
      <StandardTemplate
        icon={<Boxes />}
        title="حركات المخزون"
        subtitle="سجل كل الإضافات والخصومات على المنتجات والمواد الخام"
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

      <StatRow>
        <StatCard label="عدد الحركات" value={formatNumber(movements.length, 0)} icon={<Boxes size={20} />} color="var(--sp-blue-600)" colorLight="var(--sp-blue-400)" index={0} />
        <StatCard label="إجمالي الوارد" value={formatNumber(inboundTotal, 2)} icon={<ArrowUpRight size={20} />} color="var(--sp-green-600)" colorLight="var(--sp-green-400)" index={1} />
        <StatCard label="إجمالي الصادر" value={formatNumber(outboundTotal, 2)} icon={<ArrowDownRight size={20} />} color="var(--sp-red-600)" colorLight="var(--sp-red-400)" index={2} />
        <StatCard label="صافي التغير" value={formatNumber(inboundTotal - outboundTotal, 2)} icon={<Scale size={20} />} color="var(--sp-violet-600)" colorLight="var(--sp-violet-400)" index={3} />
      </StatRow>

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
