'use client';
import { ButtonLink } from '@/design/primitives/Button';
import { ErrorState } from '@/design/primitives/feedback/Feedback';
import PageHeader from '@/components/shell/PageHeader';
import { useRouter } from 'next/navigation';
import StatRow from '@/design/primitives/StatRow';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, History, Layers, Package, Search, TrendingUp } from 'lucide-react';
import { FinancialTable } from '@/design/table/TablePresets';
import { StatCard as StatCard } from '@/design/primitives/Card';
import { MoneyAmount as MoneyAmount } from '@/design/primitives/Text';
import { TextField } from '@/design/primitives/Field';
import Stable from '@/design/primitives/StableSpan';
import { UnitBadge as UnitBadge } from '@/design/primitives/UnitBadge';
import { RMCode } from '@/design/primitives/Table';
import { getLocalizedName } from '@/lib/localization';
import { formatNumber } from '@/lib/utils';
import { useRawMaterialList } from '@/lib/use-raw-material-list';
import { Button } from '@/design/primitives/Button';
import { sectionHref } from '@/lib/section-api';
import { moduleCssVars } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import { mapApiMaterial, type RawMaterial } from '@/lib/raw-materials-sample';
import { RMPL_COLORS } from '@/design/palette/screens/raw-materials';
import { FormCard } from '@/design/primitives/Card';

export default function RawMaterialPricesListView({ sectionId }: { sectionId?: SectionId }) {
  const router = useRouter();
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const { data: fetched, loading, error, refresh } = useRawMaterialList(sectionId);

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

  if (error) return <ErrorState description="تعذّر تحميل قائمة الخامات كاملة أو نقصت بياناتها أو تجاوزت 5000 خامة." onRetry={refresh} />;

  return (
    <div data-section="raw-materials" style={moduleCssVars('raw-materials')}>
      <PageHeader
        title="أسعار المواد الخام"
        subtitle="الأسعار الحالية للخامات المحمّلة — اضغط على المادة لفتح سجل أسعارها"
        icon={<History />}
        search={{ value:search, onChange:setSearch, placeholder:'ابحث بالاسم أو الكود...' }}
      />

      {!loading && <StatRow><StatCard label="عدد المواد المعروضة" value={<Stable>{formatNumber(materials.length, 0)}</Stable>} icon={<Package size={22} />} /></StatRow>}
      <p>الأسعار لكل وحدة مخزون مسجلة؛ لا تُقارن أسعار الوحدات المختلفة مباشرة.</p>

      <FormCard title="قائمة الأسعار" subtitle="اختر مادة لعرض سجل أسعارها" icon={History}>
          <FinancialTable
            data={materials}
            onRowClick={(m) => router.push(`${base}/raw-materials/${m.id}/prices`)}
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

            ]}
          />
      </FormCard>
    </div>
  );
}
