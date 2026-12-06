'use client';
import { ButtonLink } from '@/design/primitives/Button';
import StatRow from '@/design/primitives/StatRow';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Package, FlaskConical, Trash2, Pencil } from 'lucide-react';
import { formatCurrency, formatNumber } from '@/lib/utils';
import { sectionHref } from '@/lib/section-api';
import { moduleCssVars } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import { loadFormulas, type Formula } from '@/lib/formula-store';
import { StatusBadge as StatusBadge } from '@/design/primitives/Badge';
import Stable from '@/design/primitives/StableSpan';
import { MoneyAmount as MoneyAmount } from '@/design/primitives/Text';
import PageHeader from '@/components/shell/PageHeader';
import { StatCard as StatCard } from '@/design/primitives/Card';
import { getLocalizedName } from '@/lib/localization';
import { PDV_COLORS } from '@/design/pdv-palette';
import { CardShell } from '@/design/primitives/Card';

interface DbProduct {
  id: string;
  code?: string | null;
  sku?: string | null;
  name: { ar: string; en?: string };
  description?: { ar?: string } | null;
  categoryName?: { ar: string } | null;
  packageSize?: string | null;
  productionCost: string;
  wholesalePrice: string;
  retailPrice: string;
  currentQuantity: string;
  reservedQuantity: string;
  minStock: string;
  isActive: boolean;
  createdAt: string;
}

const CAT_COLORS: Record<string, { c: string; cl: string }> = {
  'العطور': { c: PDV_COLORS.amber600, cl: PDV_COLORS.amber400 },
  'عطور رجالي': { c: PDV_COLORS.slate600, cl: PDV_COLORS.slate400 },
  'عطور حريمي': { c: PDV_COLORS.pink500, cl: PDV_COLORS.pink300 },
  'المنظفات': { c: PDV_COLORS.blue600, cl: PDV_COLORS.blue400 },
  'الصابون': { c: PDV_COLORS.green600, cl: PDV_COLORS.green400 },
  'المنظفات العامة': { c: PDV_COLORS.blue600, cl: PDV_COLORS.blue400 },
  'العناية بالبشرة': { c: PDV_COLORS.cyan600, cl: PDV_COLORS.cyan400 },
  'العناية بالشعر': { c: PDV_COLORS.rose600, cl: PDV_COLORS.rose400 },
  'العناية الشخصية': { c: PDV_COLORS.indigo600, cl: PDV_COLORS.indigo400 },
  'مستحضرات التجميل': { c: PDV_COLORS.pink600, cl: PDV_COLORS.pink400 },
};
const DEFAULT = { c: PDV_COLORS.sky500, cl: PDV_COLORS.sky400 };

interface ProductRef {
  id: string;
  name: string;
  formula: Formula;
  productIndex: number;
}

export function getProducts(sectionId?: string): ProductRef[] {
  const all = loadFormulas();
  const list = sectionId ? all.filter((f) => !f.section || f.section === sectionId) : all;
  const out: ProductRef[] = [];
  list.forEach((f) => {
    (f.products || []).forEach((name, idx) => {
      out.push({ id: `${f.id}:${idx}`, name, formula: f, productIndex: idx });
    });
  });
  return out;
}

export default function ProductDetailView({ sectionId, id }: { sectionId?: SectionId; id: string }) {
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const [product, setProduct] = useState<ProductRef | undefined>(undefined);
  const [formula, setFormula] = useState<Formula | undefined>(undefined);
  const [dbProduct, setDbProduct] = useState<DbProduct | null>(null);
  const [dbLoading, setDbLoading] = useState(true);

  useEffect(() => {
    Promise.resolve().then(() => {
      const found = getProducts(sectionId).find((p) => p.id === id);
      setProduct(found);
      setFormula(found?.formula);
    });
  }, [sectionId, id]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch(`/api/products/${id}`, { cache: 'no-store' });
        const json = await res.json();
        if (!cancelled && json?.success && json.data) setDbProduct(json.data);
      } catch {
        /* fallback للمنتجات المشتقة من التركيبات */
      } finally {
        if (!cancelled) setDbLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (dbLoading) {
    return (
      <div data-section="products" style={moduleCssVars('products')} className="flex items-center justify-center py-20 font-bold text-[color:var(--c-slate-500)]">
        جاري تحميل المنتج...
      </div>
    );
  }

  if (dbProduct) {
    return (
      <div data-section="products" style={moduleCssVars('products')}>
        <PageHeader
          icon={<Package />}
          title={getLocalizedName(dbProduct.name)}
          subtitle={`كود: ${dbProduct.code || '—'} — SKU: ${dbProduct.sku || '—'}`}
          actions={
            <div className="flex gap-2">
              <ButtonLink variant="primary" href={`${base}/products/${dbProduct.id}/edit`} >
                <Pencil size={16} /> تعديل
              </ButtonLink>
              <ButtonLink variant="back" href={`${base}/products`} >
                <ArrowRight size={18} /> رجوع
              </ButtonLink>
            </div>
          }
        />

        <StatRow>
          <StatCard label="سعر التجزئة" value={<Stable><MoneyAmount plain value={Number(dbProduct.retailPrice || 0)} /></Stable>} icon={<Package size={22} />} color={PDV_COLORS.cyan600} colorLight={PDV_COLORS.cyan400} />
          <StatCard label="سعر الجملة" value={<Stable><MoneyAmount plain value={Number(dbProduct.wholesalePrice || 0)} /></Stable>} icon={<Package size={22} />} color={PDV_COLORS.blue600} colorLight={PDV_COLORS.blue400} />
          <StatCard label="تكلفة الإنتاج" value={<Stable><MoneyAmount plain value={Number(dbProduct.productionCost || 0)} /></Stable>} icon={<Package size={22} />} color={PDV_COLORS.amber600} colorLight={PDV_COLORS.amber400} />
          <StatCard label="الكمية الحالية" value={<Stable>{formatNumber(Number(dbProduct.currentQuantity || 0))}</Stable>} icon={<Package size={22} />} color={PDV_COLORS.green600} colorLight={PDV_COLORS.green400} />
        </StatRow>

        <CardShell>
          <div className="card-header"><h3 className="card-title">بيانات المنتج</h3></div>
          <div className="card-body grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div><p className="text-[color:var(--c-slate-500)]">التصنيف</p><p className="font-extrabold">{dbProduct.categoryName ? getLocalizedName(dbProduct.categoryName) : 'غير مصنف'}</p></div>
            <div><p className="text-[color:var(--c-slate-500)]">حجم العبوة</p><p className="font-extrabold">{dbProduct.packageSize || '—'}</p></div>
            <div><p className="text-[color:var(--c-slate-500)]">حد الطلب</p><p className="font-extrabold num-text">{formatNumber(Number(dbProduct.minStock || 0))}</p></div>
            <div><p className="text-[color:var(--c-slate-500)]">المحجوز</p><p className="font-extrabold num-text">{formatNumber(Number(dbProduct.reservedQuantity || 0))}</p></div>
            <div><p className="text-[color:var(--c-slate-500)]">الحالة</p><StatusBadge status={dbProduct.isActive ? 'active' : 'inactive'} /></div>
            <div><p className="text-[color:var(--c-slate-500)]">الوصف</p><p className="font-extrabold">{dbProduct.description?.ar || '—'}</p></div>
          </div>
        </CardShell>
      </div>
    );
  }

  if (!product || !formula) {
    return (
      <div className="empty-state py-20">
        <div className="empty-state-icon">
          <Package />
        </div>
        <p className="empty-state-title">المنتج غير موجود</p>
        <ButtonLink variant="outline" href={`${base}/products`} className="mt-4"><ArrowRight size={18} /> رجوع للمنتجات</ButtonLink>
      </div>
    );
  }

  const col = CAT_COLORS[formula.category] || DEFAULT;
  const sc = col.c;
  const rawCost = formula.ingredients.reduce((s, i) => s + (i.cost || 0), 0);

  return (
    <div data-section="products" style={moduleCssVars('products')}>
      <ButtonLink variant="ghost" size="sm" href={`${base}/products`} className="mb-4">
        <ArrowRight size={16} /> رجوع للمنتجات
      </ButtonLink>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bravo-hero-card relative dsr-control overflow-hidden text-[color:var(--sys-surface)] pdv-auto-24"  style={{ ['--pdv-dyn-1' as string]: `linear-gradient(135deg, ${sc}, ${col.cl})` }}>
            <div className="flex items-center gap-5">
              <div className="w-20 h-20 dsr-control bg-[color:color-mix(in_srgb,var(--sys-surface)_20%,transparent)] backdrop-blur flex items-center justify-center text-5xl border-2 border-[color:color-mix(in_srgb,var(--sys-surface)_30%,transparent)]">
                {formula.emoji}
              </div>
              <div>
                <p className="bravo-badge bg-[color:color-mix(in_srgb,var(--sys-surface)_20%,transparent)] inline-block mb-1">{formula.category}</p>
                <h1 className="text-2xl font-extrabold">{product.name}</h1>
                <p className="text-[color:color-mix(in_srgb,var(--sys-surface)_90%,transparent)] text-sm">التركيبة: {formula.name}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <CardShell className="card-body">
              <p className="text-xs text-[color:var(--c-slate-500)]">التركيبة المرتبطة</p>
              <Link href={`${base}/formulas/${formula.id}`} className="text-lg font-extrabold pdv-auto-25" >
                {formula.name}
              </Link>
            </CardShell>
            <CardShell className="card-body">
              <p className="text-xs text-[color:var(--c-slate-500)]">حجم الطلبية</p>
              <p className="text-2xl font-extrabold text-[color:var(--c-slate-800)]"><Stable>{formatNumber(formula.baseBatchSize)}</Stable> {formula.batchUnit}</p>
            </CardShell>
            <CardShell className="card-body">
              <p className="text-xs text-[color:var(--c-slate-500)]">تكلفة الخامات</p>
              <p className="text-2xl font-extrabold text-[color:var(--c-green-700)]"><Stable><MoneyAmount plain value={rawCost} /></Stable></p>
            </CardShell>
          </div>

          {/* مكونات المنتج */}
          <CardShell>
            <div className="card-header flex items-center gap-2">
              <FlaskConical size={18} /> مكونات المنتج
              <StatusBadge label={`${formula.ingredients.length} مكون`} tone="blue" />
            </div>
            <div className="card-body">
              <div className="flex flex-wrap gap-2">
                {formula.ingredients.map((ing, i) => (
                  <StatusBadge key={i} label={`${formatNumber(ing.percentage, 1)}% ${ing.materialName}`} tone="neutral" />
                ))}
              </div>
            </div>
          </CardShell>

          {/* طريقة العمل */}
          {formula.steps.length > 0 && (
            <CardShell>
              <div className="card-header"><h3 className="font-semibold">طريقة العمل</h3></div>
              <div className="card-body space-y-2">
                {formula.steps.map((s) => (
                  <div key={s.id} className="flex gap-3 border border-[var(--border)] dsr-control p-3">
                    <span className="w-7 h-7 dsr-pill text-[color:var(--sys-surface)] flex items-center justify-center text-sm font-bold flex-shrink-0 pdv-auto-26" >{s.stepNumber}</span>
                    <div>
                      <p className="font-medium text-sm">{s.title}</p>
                      {s.description && <p className="text-xs text-[color:var(--c-slate-500)]">{s.description}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </CardShell>
          )}
        </div>

        {/* ملخص تكلفة المنتج */}
        <div className="space-y-6">
          <CardShell className="bg-gradient-to-br from-[color:var(--sys-info-soft)] to-[color:var(--sys-info-soft)] border-[color:var(--c-sky-200)]">
            <div className="card-body">
              <h3 className="font-semibold text-[color:var(--c-sky-800)] mb-2">مرتبط بالتركيبة</h3>
              <p className="text-sm text-[color:var(--c-slate-600)] mb-3">تحدّث مكونات أو خطوات المنتج من الصفحة التالية:</p>
              <ButtonLink variant="primary" size="sm" href={`${base}/formulas/${formula.id}/edit`} className="w-full">
                <Pencil size={15} /> تعديل التركيبة
              </ButtonLink>
            </div>
          </CardShell>
        </div>
      </div>
    </div>
  );
}
