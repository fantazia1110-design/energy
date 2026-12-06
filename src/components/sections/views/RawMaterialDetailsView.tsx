'use client';
import { ButtonLink } from '@/design/primitives/Button';
import StatRow from '@/design/primitives/StatRow';

import React, { useCallback, useEffect, useState } from 'react';
import { DetailPageTemplate } from '@/components/templates/PageArchetypes';
import RawMaterialForm from './RawMaterialForm/view';
import { RMStatusPill } from '@/design/primitives/Badge';
import { DataTable } from '@/design/primitives/Table';
import { Button } from '@/design/primitives/Button';
import { useParams, useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Building2,
  Calendar,
  CheckCircle,
  Edit,
  FileText,
  History,
  Package,
  Pencil,
  ShieldAlert,
  Tag,
  Trash2,
  Weight,
  X,
  XCircle,
} from 'lucide-react';
import { getLocalizedName } from '@/lib/localization';
import { formatCurrency, formatNumber, formatDigits, formatDateTime } from '@/lib/utils';
import { sectionHref } from '@/lib/section-api';
import { moduleCssVars } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import { CurrencyBadge as CurrencyBadge } from '@/design/primitives/Badge';
import Modal from '@/design/primitives/overlay/Modal';
import { StatCard as StatCard } from '@/design/primitives/Card';
import { HeaderActionButton as HeaderActionButton } from '@/design/primitives/Button';
import FieldIcon from '@/design/primitives/field/FieldIcon';
import { FormCard } from '@/design/primitives/Card';
import type { LucideIcon } from 'lucide-react';
import { UnitBadge as UnitBadge } from '@/design/primitives/UnitBadge';
import Stable from '@/design/primitives/StableSpan';
import { MoneyAmount as MoneyAmount } from '@/design/primitives/Text';
import { CardShell } from '@/design/primitives/Card';
import { Field } from '@/design/primitives/field/Field';

interface MaterialDetail {
  id: string;
  code: string;
  name: { ar: string; en?: string } | string;
  scientificName: string;
  inciName: string;
  categoryName: string;
  categoryColor?: string | null;
  supplierName: string;
  unitSymbol: string;
  unitType?: string | null;
  functionText: string;
  description: string;
  usages: string;
  currentPrice: string;
  currentQuantity: string;
  reservedQuantity: string;
  minStock: string;
  storageConditions: string;
  safetyInstructions: string;
  warnings: string;
  isActive: boolean;
  priceHistory: PriceRow[];
  relatedFormulas: FormulaRow[];
}

interface PriceRow {
  price: string;
  effectiveDate: string;
  supplierName: string;
  notes: string;
}

interface FormulaRow {
  formulaName: string;
  formulaCode: string;
  percentage: string;
  quantity: string;
}

function normText(v: unknown): string {
  if (!v) return '';
  if (typeof v === 'string') return v;
  if (typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return (typeof o.ar === 'string' ? o.ar : typeof o.en === 'string' ? o.en : '') || '';
  }
  return String(v);
}

const CATEGORY_HEX: Record<string, { c: string; cl: string }> = {
  'مواد فعالة سطحياً': { c: 'var(--pr-blue-700)', cl: 'var(--sp-blue-400)' },
  'مرطبات': { c: 'var(--sp-teal-600)', cl: 'var(--sp-teal-400)' },
  'مواد حافظة': { c: 'var(--sp-red-700)', cl: 'var(--pc-red-400)' },
  'منظمات pH': { c: 'var(--pc-blue-600)', cl: 'var(--rmf-blue-500)' },
  'مكثفات': { c: 'var(--fd-violet-800)', cl: 'var(--sp-violet-400)' },
};

function categoryHex(name: string): { c: string; cl: string } {
  const key = Object.keys(CATEGORY_HEX).find((k) => name.includes(k));
  return (key && CATEGORY_HEX[key]) || { c: 'var(--pc-slate-600)', cl: 'var(--pc-slate-400)' };
}

function toPriceRow(v: unknown): PriceRow {
  const m = v as Record<string, unknown>;
  return {
    price: String(m.price ?? ''),
    effectiveDate: String(m.effectiveDate ?? ''),
    supplierName: normText(m.supplierName),
    notes: normText(m.notes),
  };
}

function toFormulaRow(v: unknown): FormulaRow {
  const m = v as Record<string, unknown>;
  return {
    formulaName: normText(m.formulaName),
    formulaCode: String(m.formulaCode ?? ''),
    percentage: String(m.percentage ?? ''),
    quantity: String(m.quantity ?? ''),
  };
}

function toDetail(input: unknown): MaterialDetail | null {
  if (!input) return null;
  const m = input as Record<string, unknown>;
  const priceHistory = Array.isArray(m.priceHistory)
    ? (m.priceHistory as unknown[]).map(toPriceRow)
    : [];
  const relatedFormulas = Array.isArray(m.relatedFormulas)
    ? (m.relatedFormulas as unknown[]).map(toFormulaRow)
    : [];
  return {
    id: String(m.id),
    code: String(m.code ?? ''),
    name: (m.name as MaterialDetail['name']) ?? { ar: '' },
    scientificName: normText(m.scientificName),
    inciName: normText(m.inciName),
    categoryName: normText(m.categoryName),
    categoryColor: typeof m.categoryColor === 'string' ? m.categoryColor : undefined,
    supplierName: normText(m.supplierName),
    unitSymbol: typeof m.unitSymbol === 'string' ? m.unitSymbol : '',
    unitType: typeof m.unitType === 'string' ? m.unitType : null,
    functionText: normText(m.function),
    description: normText(m.description),
    usages: normText(m.usages),
    currentPrice: String(m.currentPrice ?? '0'),
    currentQuantity: String(m.currentQuantity ?? '0'),
    reservedQuantity: String(m.reservedQuantity ?? '0'),
    minStock: String(m.minStock ?? '0'),
    storageConditions: normText(m.storageConditions),
    safetyInstructions: normText(m.safetyInstructions),
    warnings: normText(m.warnings),
    isActive: typeof m.isActive === 'boolean' ? m.isActive : true,
    priceHistory,
    relatedFormulas,
  };
}

function DetailField({
  label,
  value,
  icon,
}: {
  label: string;
  value: string | React.ReactNode;
  icon?: React.ReactNode;
  /** التوافق مع الاستخدام السابق — التعديل كله بقى في فورم البيانات الأساسية */
  editing?: boolean;
  type?: 'text' | 'number' | 'textarea';
  onChange?: (v: string) => void;
}) {
  return (
    <Field
          label={<>
            {icon ? <FieldIcon>{icon}</FieldIcon> : null}
        <span className="truncate">{label}</span>
          </>}
        >
          <p className="font-extrabold text-[var(--text-primary)] flex items-center gap-2 flex-wrap">
                  {typeof value === 'string' && value.trim()
                    ? value
                    : value === '' || value == null
                      ? '—'
                      : value}
                </p>
        </Field>
  );
}

/** غلاف رقيق حول FormCard المركزي — نفس رأس بطاقة الفورم الموحد بلا نسخة محلية. */
function SectionCard({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: LucideIcon;
  children: React.ReactNode;
}) {
  return (
    <FormCard title={title} icon={Icon} className="mb-6">
      {children}
    </FormCard>
  );
}

export default function RawMaterialDetailsView({ sectionId }: { sectionId?: SectionId }) {
  const params = useParams();
  const id = Array.isArray(params.id) ? params.id[0] : ((params.id as string) ?? '');
  const router = useRouter();
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const listHref = `${base}/raw-materials`;

  const [material, setMaterial] = useState<MaterialDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleteModal, setDeleteModal] = useState(false);
  const [showStats, setShowStats] = useState(true);
  const [editMode, setEditMode] = useState(false);

  const loadMaterial = useCallback(async (): Promise<MaterialDetail | null> => {
    try {
      const res = await fetch(`/api/raw-materials/${id}`);
      const json = await res.json();
      if (json?.success && json.data) return toDetail(json.data);
    } catch {
      /* تجاهل */
    }
    return null;
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) setLoading(true);
    });
    void loadMaterial().then((data) => {
      if (!cancelled) {
        setMaterial(data);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [loadMaterial]);

  const startEdit = () => setEditMode(true);
  const cancelEdit = () => setEditMode(false);
  const refreshAndClose = async () => {
    const data = await loadMaterial();
    if (data) setMaterial(data);
    cancelEdit();
  };

  const handleDelete = async () => {
    try {
      await fetch(`/api/raw-materials/${id}`, { method: 'DELETE' });
    } catch {
      /* تجاهل */
    }
    setDeleteModal(false);
    router.push(listHref);
  };

  if (loading) {
    return (
      <div data-section="raw-materials" style={moduleCssVars('raw-materials')} className="flex items-center justify-center py-20 text-[var(--text-muted)] font-bold">
        جاري التحميل...
      </div>
    );
  }

  if (!material) {
    return (
      <div data-section="raw-materials" style={moduleCssVars('raw-materials')}>
        <CardShell>
          <div className="card-body text-center py-16">
            <XCircle size={48} className="mx-auto mb-4 rmd-auto-2"   />
            <h2 className="text-xl font-extrabold mb-2">المادة الخام غير موجودة</h2>
            <ButtonLink variant="primary" href={listHref} className="mt-4">
              <ArrowRight size={18} />
              العودة للقائمة
            </ButtonLink>
          </div>
        </CardShell>
      </div>
    );
  }

  if (editMode) {
    return (
      <RawMaterialForm
        sectionId={sectionId}
        id={id}
        embedded
        onSaved={refreshAndClose}
      />
    );
  }

  const current = parseFloat(material.currentQuantity || '0');
  const reserved = parseFloat(material.reservedQuantity || '0');
  const available = current - reserved;
  const min = parseFloat(material.minStock || '0');
  const status =
    available <= 0 ? 'نفذ المخزون' : available <= min ? 'مخزون منخفض' : 'متوفر';
  const statusColor =
    status === 'متوفر' ? 'var(--pc-green-600)' : status === 'مخزون منخفض' ? 'var(--pc-amber-600)' : 'var(--pc-red-600)';
  const statusColorLight =
    status === 'متوفر' ? 'var(--pc-green-400)' : status === 'مخزون منخفض' ? 'var(--pc-amber-400)' : 'var(--pc-red-400)';
  const statusIcon =
    status === 'متوفر' ? <CheckCircle size={20} /> : status === 'مخزون منخفض' ? <AlertTriangle size={20} /> : <XCircle size={20} />;

  const view = material;
  const nameObj = typeof view.name === 'object' ? view.name : { ar: String(view.name), en: '' };

  return (
    <div data-section="raw-materials" className="form-tinted" style={moduleCssVars('raw-materials')}>
      {/* شريط رجوع + أزرار */}
      <DetailPageTemplate
        icon={<Package />}
        title={getLocalizedName(view.name)}
        subtitle={view.scientificName || view.description || view.functionText || status}
        actions={
          <>
            <ButtonLink variant="back" href={listHref} >
              <ArrowRight size={18} />
              رجوع للقائمة
            </ButtonLink>
            <div className="rmd-auto-3">
              <Button variant="outline" bare onClick={startEdit}>
                <Pencil size={18} />
                تعديل سريع
              </Button>
              <ButtonLink variant="outline" href={`${listHref}/${id}/edit`} >
                <Edit size={18} />
                تعديل
              </ButtonLink>
              <ButtonLink variant="outline" href={`${listHref}/${id}/prices`} >
                <History size={18} />
                سجل الأسعار
              </ButtonLink>
              <Button variant="danger" bare onClick={() => setDeleteModal(true)}>
                <Trash2 size={18} />
                حذف
              </Button>
              <HeaderActionButton label="الإحصائيات" icon={<BarChart3 size={18} />} color={'var(--rmf-blue-500)'} colorLight={'var(--sp-blue-400)'} index={5} onClick={() => setShowStats(!showStats)} />
            </div>
          </>
        }
      />

      {/* الهيدر — زي هيدر المورد */}
      <div
 className="bravo-hero-card group relative dsr-control overflow-hidden mb-6 flex items-center rmd-auto-4"
 style={{ ['--rmd-dyn-2' as string]: view.isActive ? 'linear-gradient(135deg, var(--rmd-blue-700), var(--rmd-blue-500))' : 'linear-gradient(135deg, var(--rmd-red-600), var(--rmd-red-800))' }}>
        <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100 rmd-auto-5"   />
        <div className="group-hover:scale-125 group-hover:rotate-12 rmd-auto-6"  />
        <div className="group-hover:scale-110 rmd-auto-7"  />
        <div className="relative z-10 w-full flex flex-wrap items-center gap-5 text-[color:var(--sys-surface)]">
          <div className="flex-1 min-w-[var(--p-px-200)]">
            <div className="flex items-center gap-2 mb-2 flex-wrap">
              <span
                className="bravo-badge"
                style={{ ['--bu-c' as string]: 'var(--sc, var(--rmd-blue-600))' }}
              >{formatDigits(view.code) || '—'}</span>
              {view.categoryName ? (
                <span
                  className="bravo-badge"
                  style={{ ['--bu-c' as string]: view.categoryColor || categoryHex(view.categoryName).c }}
                >{view.categoryName}</span>
              ) : null}
              {view.unitSymbol ? (
                <UnitBadge symbol={view.unitSymbol} unitType={view.unitType} size="sm" />
              ) : null}
              <span
                className="bravo-badge"
                style={{ ['--bu-c' as string]: view.isActive ? 'var(--rmd-green-600)' : 'var(--rmd-red-600)' }}
              >
                {view.isActive ? '✓' : '✕'} {view.isActive ? 'نشط' : 'غير نشط'}
              </span>
            </div>
            <h2 className="inline-block text-2xl md:text-4xl font-extrabold drop-shadow transition-all duration-300 origin-right hover:-translate-y-1 hover:scale-[1.04] rmd-title-hover-shadow">{getLocalizedName(view.name)}</h2>
            {view.scientificName ? (
              <p className="block text-[color:color-mix(in_srgb,var(--sys-surface)_90%,transparent)] text-sm md:text-base font-bold mt-1 tracking-wide transition-all duration-300 group-hover:text-[color:var(--sys-surface)] group-hover:-translate-y-0.5 rmd-sub-hover-shadow hover:text-[color:var(--sys-surface)]">{view.scientificName}</p>
            ) : null}
            {(view.description || view.functionText) ? (
              <p className="block text-[color:color-mix(in_srgb,var(--sys-surface)_95%,transparent)] text-base md:text-lg font-semibold mt-2 leading-relaxed drop-shadow transition-all duration-300 hover:-translate-y-0.5 hover:text-[color:var(--sys-surface)] rmd-desc-hover-shadow group-hover:scale-[1.01] origin-right">{view.description || view.functionText}</p>
            ) : null}
          </div>
        </div>
      </div>

      {/* بطاقات سريعة */}
      {showStats && (
        <StatRow>
          <StatCard label="الحالة" value={status} color={statusColor} colorLight={statusColorLight} icon={statusIcon} />
          <StatCard
            label="الكمية المتاحة"
            value={formatNumber(available)}
            subtitle={view.unitSymbol ? <UnitBadge symbol={view.unitSymbol} unitType={view.unitType} size="sm" /> : undefined}
            color="var(--rmf-blue-500)"
            colorLight="var(--sp-blue-400)"
            icon={<Weight size={24} />}
          />
          <StatCard
            label="السعر الحالي"
            value={formatNumber(view.currentPrice)}
            subtitle={<CurrencyBadge variant="text" size="sm" />}
            color="var(--sp-teal-600)"
            colorLight="var(--sp-teal-400)"
            icon={<Tag size={24} />}
          />
          <StatCard
            label="المورد"
            value={view.supplierName || '—'}
            color="var(--fl-amber-700)"
            colorLight="var(--sp-amber-500)"
            icon={<Building2 size={24} />}
          />
        </StatRow>
      )}

      {/* البيانات الأساسية */}
      <SectionCard title="البيانات الأساسية" icon={Package}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <DetailField
            label="الكود"
            value={formatDigits(view.code)}
            icon={<Tag size={14} />}
            />
          <DetailField
            label="التصنيف"
            value={view.categoryName}
            icon={<Package size={14} />}
            />
          <DetailField
            label="الاسم بالعربية"
            value={nameObj.ar}
            />
          <DetailField
            label="المورد"
            value={view.supplierName}
            icon={<Building2 size={14} />}
            />
          <DetailField
            label="الاسم بالإنجليزية"
            value={nameObj.en || ''}
            />
          <DetailField
            label="وحدة القياس"
            value={view.unitSymbol}
            icon={<Weight size={14} />}
            />
          <DetailField
            label="الاسم العلمي"
            value={view.scientificName}
            />
          <DetailField
            label="اسم INCI"
            value={view.inciName}
            />
        </div>
      </SectionCard>

      {/* المخزون والسعر */}
      <SectionCard title="المخزون والسعر" icon={Weight}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <DetailField
            label="السعر الحالي"
            value={view.currentPrice}
            icon={<Tag size={14} />}
            type="number"
            />
          <DetailField
            label="الكمية الحالية"
            value={view.currentQuantity}
            icon={<Weight size={14} />}
            type="number"
            />
          <DetailField
            label="الكمية المحجوزة"
            value={view.reservedQuantity}
            type="number"
            />
          <DetailField
            label="الحد الأدنى"
            value={view.minStock}
            type="number"
            />
          <DetailField
            label="الكمية المتاحة"
            value={view.unitSymbol ? (
              <>
                <span lang="en" dir="ltr">{formatNumber(available, 0)}</span>
                <UnitBadge symbol={view.unitSymbol} unitType={view.unitType} size="xs" />
              </>
            ) : (
              formatNumber(available, 0)
            )}
            editing={false}
            />
        </div>
      </SectionCard>

      {/* الوظيفة والوصف */}
      <SectionCard title="الوظيفة والوصف والاستخدامات" icon={FileText}>
        <div className="space-y-5">
          <DetailField
            label="الوظيفة"
            value={view.functionText}
            />
          <DetailField
            label="الوصف"
            value={view.description}
            type="textarea"
            />
          <DetailField
            label="الاستخدامات"
            value={view.usages}
            type="textarea"
            />
        </div>
      </SectionCard>

      {/* السلامة والتخزين */}
      <SectionCard title="السلامة والتخزين" icon={ShieldAlert}>
        <div className="space-y-5">
          <DetailField
            label="شروط التخزين"
            value={view.storageConditions}
            icon={<FileText size={14} />}
            type="textarea"
            />
          <DetailField
            label="تعليمات السلامة"
            value={view.safetyInstructions}
            icon={<ShieldAlert size={14} />}
            type="textarea"
            />
          <DetailField
            label="التحذيرات"
            value={view.warnings}
            icon={<AlertTriangle size={14} />}
            type="textarea"
            />
        </div>
      </SectionCard>

      {/* سجل الأسعار */}
      <SectionCard title="سجل الأسعار" icon={History}>
        {material.priceHistory.length ? (
          <div className="flex flex-col gap-3">
            {material.priceHistory.map((p, i) => {
              const isNewest = i === 0;
              return (
                <div
                  key={i}
 className="price-entry rmd-auto-11"
 style={{ ['--rmd-dyn-5' as string]: `var(--px-2) solid ${isNewest ? 'var(--sc, var(--rmd-blue-500))' : 'var(--rmd-slate-300)'}`, ['--rmd-dyn-6' as string]: isNewest ? 'color-mix(in srgb, var(--sc-light, var(--rmd-blue-50)) 55%, var(--rmd-white))' : 'var(--rmd-white)', ['--rmd-dyn-7' as string]: isNewest ? '0 var(--px-8) var(--px-22) -8px var(--sc, var(--rmd-blue-500))' : '0 var(--px-4) var(--px-12) -6px var(--rmd-slate-900-12)' }}>
                  {isNewest && (
                    <span
 className="rmd-auto-12" style={{ ['--rmd-dyn-8' as string]: 'max-content' }}>
                      <RMStatusPill bg="var(--sc, var(--rmf-blue-500))" border="color-mix(in srgb, var(--sc, var(--rmf-blue-500)) 72%, var(--tbv-black))">
                        أحدث سعر
                      </RMStatusPill>
                    </span>
                  )}
                  <div
 className="price-entry-icon rmd-auto-13"
 style={{ ['--rmd-dyn-9' as string]: 'var(--sc, var(--rmd-blue-500))', ['--rmd-dyn-10' as string]: 'var(--px-2) solid var(--sc, var(--rmd-blue-500))' }}>
                    <Tag size={24} />
                  </div>
                  <div className="rmd-auto-14">
                    <div className="rmd-auto-15">
                      <span  lang="en" dir="ltr" className="rmd-auto-16">
                        <Stable><MoneyAmount plain value={p.price} /></Stable>
                      </span>
                      <span
 className="rmd-auto-17" style={{ ['--rmd-dyn-8' as string]: 'max-content' }}>
                        <RMStatusPill bg="var(--pc-blue-600)" border="var(--pr-blue-700)">
                          سعر الوحدة
                        </RMStatusPill>
                      </span>
                    </div>
                    <div className="rmd-auto-18">
                      <span className="rmd-auto-19">
                        <Calendar size={15} className="rmd-auto-20" style={{ ['--rmd-dyn-9' as string]: 'var(--sc, var(--rmd-blue-500))' }} />
                        {p.effectiveDate ? formatDateTime(p.effectiveDate) : '—'}
                      </span>
                      <span className="rmd-auto-19">
                        <Building2 size={15} className="rmd-auto-20" style={{ ['--rmd-dyn-9' as string]: 'var(--sc, var(--rmd-blue-500))' }} />
                        {p.supplierName || 'غير محدد'}
                      </span>
                    </div>
                    {p.notes && (
                      <p className="rmd-auto-21">
                        <FileText size={14} className="rmd-auto-22" style={{ ['--rmd-dyn-9' as string]: 'var(--sc, var(--rmd-blue-500))' }} />
                        {p.notes}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-base font-black text-[var(--text-primary)]">لا يوجد سجل أسعار لهذه المادة.</p>
        )}
      </SectionCard>

      {/* التركيبات المرتبطة */}
      <SectionCard title="التركيبات المرتبطة" icon={Package}>
        {material.relatedFormulas.length ? (
          <DataTable
            variant="plain"
            tableBaseClassName="data-table"
            data={material.relatedFormulas}
            keyExtractor={(_, i) => String(i)}
            columns={[
              { key: 'formulaName', header: 'التركيبة', className: 'font-bold', render: (f) => f.formulaName || '—' },
              { key: 'formulaCode', header: 'الكود', render: (f) => f.formulaCode || '—' },
              { key: 'percentage', header: 'النسبة', render: (f) => (f.percentage ? `${formatNumber(f.percentage)}%` : '—') },
              { key: 'quantity', header: 'الكمية', render: (f) => (f.quantity ? formatNumber(f.quantity) : '—') },
            ]}
          />
        ) : (
          <p className="text-base font-black text-[var(--text-primary)]">لا توجد تركيبات مرتبطة بهذه المادة.</p>
        )}
      </SectionCard>

      {/* مودال تأكيد الحذف */}
      <Modal
        isOpen={deleteModal}
        onClose={() => setDeleteModal(false)}
        title="تأكيد الحذف"
  subtitle="هذا الإجراء لا يمكن التراجع عنه"
        icon={Trash2}
 className="form-tinted"
        footer={
          <>
            <HeaderActionButton
              label="حذف"
              icon={<Trash2 size={20} />}
              color="var(--rmf-blue-500)"
              colorLight="var(--pc-blue-100)"
              index={0}
              onClick={handleDelete}
            />
            <HeaderActionButton
              label="إلغاء"
              icon={<X size={20} />}
              color="var(--pc-red-600)"
              colorLight="var(--sp-red-100)"
              index={1}
              onClick={() => setDeleteModal(false)}
            />
          </>
        }
      >
        <p>
          هل أنت متأكد من حذف المادة الخام{' '}
          <strong>{getLocalizedName(material.name)}</strong>؟
        </p>
        <p className="text-sm text-[var(--text-muted)] mt-2">
          لا يمكن التراجع عن هذا الإجراء.
        </p>
      </Modal>
    </div>
  );
}
