'use client';

import { ButtonLink } from '@/design/primitives/Button';
import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Package, Truck } from 'lucide-react';
import StandardTemplate from '@/components/templates/FormTemplates';
import DataTable from '@/design/primitives/table/DataTable';
import { getLocalizedName } from '@/lib/localization';
import { formatNumber } from '@/lib/utils';
import { MoneyAmount } from '@/design/primitives/Text';
import { sectionHref } from '@/lib/section-api';
import { moduleCssVars } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import { CardShell } from '@/design/primitives/Card';

interface MaterialRow {
  id: string;
  name: { ar: string; en?: string };
  code?: string | null;
  currentPrice?: string | null;
  currentQuantity?: string | null;
  minStock?: string | null;
  categoryName?: { ar: string; en?: string } | null;
}

interface SupplierInfo {
  id: string;
  name: { ar: string; en?: string };
  section?: SectionId | null;
  phone?: string | null;
}

export default function SupplierMaterialsView({
  sectionId,
  supplierId,
}: {
  sectionId?: SectionId;
  supplierId: string;
}) {
  const [supplier, setSupplier] = useState<SupplierInfo | null>(null);
  const [materials, setMaterials] = useState<MaterialRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const [supplierRes, materialsRes] = await Promise.all([
          fetch(`/api/suppliers/${supplierId}`, { cache: 'no-store' }),
          fetch(`/api/raw-materials?supplier=${supplierId}&limit=500`, { cache: 'no-store' }),
        ]);
        const [supplierJson, materialsJson] = await Promise.all([
          supplierRes.json(),
          materialsRes.json(),
        ]);
        if (cancelled) return;
        if (supplierJson?.success && supplierJson.data) {
          setSupplier(supplierJson.data);
          setError('');
        } else {
          setSupplier(null);
          setError(supplierJson?.error || 'المورد غير موجود');
        }
        setMaterials(materialsJson?.success ? materialsJson.data || [] : []);
      } catch {
        if (!cancelled) {
          setSupplier(null);
          setMaterials([]);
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
  }, [supplierId]);

  const currentSection = sectionId || supplier?.section || 'perfumes';
  const base = sectionHref(currentSection as SectionId, '');

  const totalValue = useMemo(
    () =>
      materials.reduce(
        (sum, material) =>
          sum +
          (Number(material.currentPrice) || 0) * (Number(material.currentQuantity) || 0),
        0
      ),
    [materials]
  );

  const header = (
    <StandardTemplate
      icon={<Truck />}
      title={supplier ? `مواد ${getLocalizedName(supplier.name)}` : 'مواد المورد'}
      subtitle={
        supplier ? (
          <>
            {materials.length} مادة خام — القيمة الإجمالية <MoneyAmount plain value={totalValue} />
          </>
        ) : (
          'المواد الخام المرتبطة بالمورد'
        )
      }
      actions={
        <div className="flex items-center gap-2 flex-wrap">
          <ButtonLink variant="back" href={`${base}/suppliers/${supplierId}`} >
            <ArrowRight size={18} />
            ملف المورد
          </ButtonLink>
          <ButtonLink variant="primary" href={`${base}/raw-materials/new?supplier=${supplierId}`} >
            إضافة مادة خام
          </ButtonLink>
        </div>
      }
    />
  );

  if (loading) {
    return (
      <div data-section="suppliers" style={moduleCssVars('suppliers')}>
        {header}
        <CardShell className="card-body text-center py-16 font-bold text-[color:var(--c-slate-500)]">
          جاري تحميل مواد المورد...
        </CardShell>
      </div>
    );
  }

  if (!supplier) {
    return (
      <div data-section="suppliers" style={moduleCssVars('suppliers')}>
        {header}
        <CardShell className="card-body text-center py-16">
          <p className="text-lg font-extrabold mb-2">{error || 'المورد غير موجود'}</p>
          <ButtonLink variant="primary" href={`${base}/suppliers`} className="mt-4">
            رجوع للموردين
          </ButtonLink>
        </CardShell>
      </div>
    );
  }

  return (
    <div data-section="suppliers" style={moduleCssVars('suppliers')}>
      {header}
      <DataTable
        data={materials}
        keyExtractor={(item) => item.id}
        emptyMessage="لا توجد مواد خام مرتبطة بهذا المورد"
        emptyIcon={<Package />}
        columns={[
          {
            key: 'name',
            header: 'المادة الخام',
            render: (item) => (
              <Link
                href={`${base}/raw-materials/${item.id}`}
                className="font-extrabold text-[var(--sc)] hover:underline"
              >
                {getLocalizedName(item.name)}
              </Link>
            ),
          },
          {
            key: 'code',
            header: 'الكود',
            render: (item) => <span className="font-mono">{item.code || '—'}</span>,
          },
          {
            key: 'category',
            header: 'التصنيف',
            render: (item) =>
              item.categoryName ? getLocalizedName(item.categoryName) : 'غير مصنف',
          },
          {
            key: 'price',
            header: 'سعر الوحدة',
            render: (item) => <MoneyAmount plain value={Number(item.currentPrice) || 0} />,
          },
          {
            key: 'quantity',
            header: 'الرصيد',
            render: (item) => formatNumber(Number(item.currentQuantity) || 0),
          },
          {
            key: 'value',
            header: 'القيمة',
            render: (item) => (
              <MoneyAmount plain
                value={(Number(item.currentPrice) || 0) * (Number(item.currentQuantity) || 0)}
              />
            ),
          },
        ]}
      />
    </div>
  );
}
