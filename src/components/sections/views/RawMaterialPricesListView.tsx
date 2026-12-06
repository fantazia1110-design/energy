'use client';
import { ButtonLink } from '@/design/primitives/Button';
import StatRow from '@/design/primitives/StatRow';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, History, Layers, Package, Search, TrendingUp } from 'lucide-react';
import { FinancialTable } from '@/components/templates/TablePresets';
import { StatCard as StatCard } from '@/design/primitives/Card';
import { MoneyAmount as MoneyAmount } from '@/design/primitives/Text';
import { TextField } from '@/design/primitives/Field';
import Stable from '@/design/primitives/StableSpan';
import { UnitBadge as UnitBadge } from '@/design/primitives/UnitBadge';
import { RMCode } from '@/design/primitives/Table';
import { getLocalizedName } from '@/lib/localization';
import { formatNumber } from '@/lib/utils';
import { useSectionList } from '@/lib/use-section-list';
import { sectionHref } from '@/lib/section-api';
import { moduleCssVars } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import { mapApiMaterial, type RawMaterial } from '@/lib/raw-materials-sample';
import { RMPL_COLORS } from '@/design/rmpl-palette';
import { CardShell } from '@/design/primitives/Card';

export default function RawMaterialPricesListView({ sectionId }: { sectionId?: SectionId }) {
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const { data: fetched, loading } = useSectionList<Record<string, unknown>>(
    '/api/raw-materials',
    sectionId
  );

  const [search, setSearch] = useState('');

  const materials = useMemo<RawMaterial[]>(() => {
    const rows = fetched.map(mapApiMaterial);
    const q = search.trim().toLowerCase();
    const filtered = q
      ? rows.filter((m) => {
          const name = getLocalizedName(m.name as { ar: string; en?: string }).toLowerCase();
          return name.includes(q) || (m.code || '').toLowerCase().includes(q);
        })
      : rows;
    return [...filtered].sort(
      (a, b) => parseFloat(b.currentPrice || '0') - parseFloat(a.currentPrice || '0')
    );
  }, [fetched, search]);

  const stats = useMemo(() => {
    const prices = materials.map((m) => parseFloat(m.currentPrice || '0')).filter((n) => n > 0);
    const total = prices.reduce((s, n) => s + n, 0);
    return {
      count: materials.length,
      average: prices.length ? total / prices.length : 0,
      highest: prices.length ? Math.max(...prices) : 0,
      lowest: prices.length ? Math.min(...prices) : 0,
    };
  }, [materials]);

  return (
    <div data-section="raw-materials" style={moduleCssVars('raw-materials')}>
      <div className="page-header">
        <div className="flex items-center gap-4">
          <ButtonLink variant="back" href={`${base}/raw-materials`} >
            <ArrowRight size={18} />
            رجوع للمواد
          </ButtonLink>
          <div>
            <h1 className="page-title">أسعار المواد الخام</h1>
            <p className="page-subtitle">سجل الأسعار الحالية وتاريخ تحديث كل مادة</p>
          </div>
        </div>
      </div>

      <StatRow>
        <StatCard
          label="عدد المواد"
          value={<Stable>{formatNumber(stats.count, 0)}</Stable>}
          icon={<Package size={22} />}
          color={RMPL_COLORS.blue600}
          colorLight={RMPL_COLORS.blue400}
        />
        <StatCard
          label="متوسط السعر"
          value={<Stable><MoneyAmount plain value={stats.average} /></Stable>}
          icon={<TrendingUp size={22} />}
          color={RMPL_COLORS.cyan600}
          colorLight={RMPL_COLORS.cyan400}
        />
        <StatCard
          label="أعلى سعر"
          value={<Stable><MoneyAmount plain value={stats.highest} /></Stable>}
          icon={<Layers size={22} />}
          color={RMPL_COLORS.violet600}
          colorLight={RMPL_COLORS.violet400}
        />
        <StatCard
          label="أقل سعر"
          value={<Stable><MoneyAmount plain value={stats.lowest} /></Stable>}
          icon={<History size={22} />}
          color={RMPL_COLORS.blue600}
          colorLight={RMPL_COLORS.blue400}
        />
      </StatRow>

      <CardShell>
        <div className="card-header flex flex-wrap items-center justify-between gap-3">
          <h3 className="card-title flex items-center gap-2">
            <History size={18} />
            قائمة الأسعار
          </h3>
          <div className="relative">
            <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-[color:var(--c-slate-400)]" />
            <TextField
              bare
              className="pr-9"
              placeholder="ابحث بالاسم أو الكود..."
              value={search}
              onChange={setSearch}
            />
          </div>
        </div>
        <div className="card-body">
          <FinancialTable
            data={materials}
            keyExtractor={(m) => m.id}
            isLoading={loading && fetched.length === 0}
            emptyMessage="لا توجد مواد خام مسجلة"
            columns={[
              {
                key: 'code',
                header: 'الكود',
                render: (m) => <RMCode>{m.code || '—'}</RMCode>,
              },
              {
                key: 'name',
                header: 'المادة',
                render: (m) => (
                  <Link
                    href={`${base}/raw-materials/${m.id}/prices`}
                    className="font-bold hover:underline rmpl-auto-1"
                    
                   style={{ ['--rmpl-dyn-1' as string]: 'var(--rpl-blue-700)' }}>
                    {getLocalizedName(m.name as { ar: string; en?: string })}
                  </Link>
                ),
              },
              {
                key: 'supplier',
                header: 'المورد',
                render: (m) =>
                  m.supplierName ? getLocalizedName(m.supplierName as { ar: string }) : '—',
              },
              {
                key: 'price',
                header: 'السعر الحالي',
                render: (m) => (
                  <span className="flex items-center gap-2 font-extrabold">
                    <MoneyAmount plain value={parseFloat(m.currentPrice || '0')} />
                    <UnitBadge symbol={m.unitSymbol} size="xs" />
                  </span>
                ),
              },
              {
                key: 'actions',
                header: '',
                className: 'rm-col-actions',
                render: (m) => (
                  <ButtonLink variant="outline" size="sm"
                    href={`${base}/raw-materials/${m.id}/prices`}
                    
                  >
                    <History size={15} />
                    السجل
                  </ButtonLink>
                ),
              },
            ]}
          />
        </div>
      </CardShell>
    </div>
  );
}
