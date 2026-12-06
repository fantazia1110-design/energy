'use client';

/**
 * نافذة تفاصيل موحّدة لكل الكيانات (مادة خام / منتج / مورد).
 *
 * الشكل هو نفسه نافذة تفاصيل العبوات حرفياً: pkg-detail + pkg-detail-media +
 * pkg-detail-info + pkg-detail-price + pkg-detail-stats + pkg-detail-list.
 * التخطيط من src/app/packaging.css، والألوان/الظلال/الانحناءات من design tokens،
 * والشارات من badge-unified.css — لا توجد هنا نسخة محلية لأي تأثير.
 *
 * تُعرض بيانات القائمة فوراً (initialData) ثم تُحدَّث من API التفاصيل.
 * كل الحقول غير المعروضة في الرأس تظهر في قائمة التفاصيل حتى لا يُفقد أي بيانات.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { LucideIcon } from 'lucide-react';
import {
  AlertTriangle, Barcode, Boxes, Building2, CalendarDays, ChevronDown, CircleAlert, CircleCheck,
  Coins, FlaskConical, Info, Layers, Mail, MapPin, Package, Pencil, Phone, Printer, Ruler, Scale,
  Smile, StickyNote, Tag, Trash2, Truck, UserRound, Wallet, X,
} from 'lucide-react';

import Modal from './Modal';
import { Button, HeaderActionButton } from '@/design/primitives/Button';
import { formatDate } from '@/lib/display-format';
import { Img } from '@/design/primitives/Image';
import { MODULE_COLORS, moduleCssVars } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import { sectionHref } from '@/lib/section-api';
import { formatNumber } from '@/lib/utils';
import { MoneyAmount } from '@/design/primitives/Text';
import { parseLocalizedNumber } from '@/lib/number-format';
import { CardShell } from '@/design/primitives/Card';

export type EntityKind = 'raw-material' | 'product' | 'supplier' | 'packaging';

/** يمرّر بيانات القائمة للمودال دون الاعتماد على توقيع واجهة الكيان. */
export function toDetailsData(value: object | null | undefined): Record<string, unknown> | undefined {
  return value ? { ...value } : undefined;
}

const META: Record<EntityKind, {
  title: string;
  short: string;
  route: string;
  module: string;
  icon: LucideIcon;
  emoji: string;
}> = {
  'raw-material': {
    title: 'تفاصيل المادة الخام', short: 'مادة خام', route: 'raw-materials', module: 'raw-materials', icon: FlaskConical, emoji: '🧪',
  },
  product: {
    title: 'تفاصيل المنتج', short: 'منتج', route: 'products', module: 'products', icon: Package, emoji: '📦',
  },
  supplier: {
    title: 'تفاصيل المورد', short: 'مورد', route: 'suppliers', module: 'suppliers', icon: Truck, emoji: '🏭',
  },
  packaging: {
    title: 'تفاصيل العبوة', short: 'عبوة', route: 'packaging', module: 'packaging', icon: Package, emoji: '📦',
  },
};

const LABELS: Record<string, string> = {
  id: 'الكود', code: 'الكود', sku: 'SKU', barcode: 'الباركود', name: 'الاسم',
  nameAr: 'الاسم (عربي)', nameEn: 'الاسم (إنجليزي)', scientificName: 'الاسم العلمي',
  inciName: 'اسم INCI', categoryName: 'التصنيف', category: 'التصنيف', categoryColor: 'لون التصنيف',
  productType: 'نوع المنتج', supplierType: 'نوع المورد', unitSymbol: 'الوحدة',
  unitName: 'اسم الوحدة', unitType: 'نوع الوحدة', function: 'الوظيفة', functionText: 'الوظيفة',
  contactPerson: 'جهة الاتصال', phone: 'الهاتف', email: 'البريد الإلكتروني', address: 'العنوان',
  currentPrice: 'السعر الحالي', purchasePrice: 'سعر الشراء', productionCost: 'تكلفة الإنتاج',
  wholesalePrice: 'سعر الجملة', retailPrice: 'سعر التجزئة', price: 'السعر',
  balance: 'المستحقات', totalMaterialsValue: 'قيمة المواد', materialsCount: 'عدد الأصناف',
  currentQuantity: 'الكمية الحالية', reservedQuantity: 'الكمية المحجوزة',
  minStock: 'الحد الأدنى', maxStock: 'الحد الأقصى', packageSize: 'حجم العبوة',
  packageUnit: 'وحدة العبوة', formulaName: 'التركيبة', formulaCode: 'كود التركيبة',
  section: 'القسم', isActive: 'الحالة', createdAt: 'تاريخ الإضافة', updatedAt: 'آخر تعديل',
  storageConditions: 'ظروف التخزين', safetyInstructions: 'تعليمات السلامة',
  warnings: 'تحذيرات', description: 'الوصف', usages: 'الاستخدامات', notes: 'ملاحظات',
  supplierName: 'المورد', emoji: 'الرمز', formula: 'التركيبة',
  type: 'النوع', capacity: 'السعة', capacityUnitSymbol: 'وحدة السعة', capacityUnitId: 'معرّف وحدة السعة', material: 'المادة',
  dimensions: 'الأبعاد', isPrintable: 'قابل للطباعة', printStatus: 'حالة الطباعة',
  isSterile: 'معقّم', artworkFile: 'ملف الفن',
  organizationId: 'معرّف المؤسسة',
  categoryId: 'معرّف التصنيف', supplierId: 'معرّف المورد', unitId: 'معرّف الوحدة',
  unitPackageId: 'معرّف وحدة العبوة', packageUnitId: 'معرّف وحدة العبوة',
  packagingId: 'معرّف العبوة', formulaId: 'معرّف التركيبة', value: 'القيمة',
  effectiveDate: 'التاريخ', quantity: 'الكمية', percentage: 'النسبة',
};

type Tone = 'ok' | 'low' | 'out';
type DetailRow = { key: string; label: string; value: React.ReactNode; raw: unknown };
type DetailStat = { key: string; label: string; value: React.ReactNode; tone?: Tone; feature?: boolean };

/** أيقونة ثابتة لكل حقل — الشكل لغة بصرية واحدة في كل النوافذ. */
const STAT_ICONS: Record<string, LucideIcon> = {
  balance: Wallet, materialsCount: Boxes, totalMaterialsValue: Wallet,
  currentQuantity: Package, reservedQuantity: Package, minStock: CircleAlert, maxStock: Package,
};
/** لما أكتر من حقل يتشاركوا نفس التسمية، نفضّل الحقل المقروء على الحقل التقني. */
const CANONICAL_KEYS = new Set(['categoryName', 'formulaName', 'supplierName', 'unitName']);

/** منع التكرار: مفتاح واحد لكل تسمية عربية في كل النوافذ. */
function dedupeByLabel(rows: DetailRow[]): DetailRow[] {
  const byLabel = new Map<string, DetailRow>();
  for (const row of rows) {
    const prev = byLabel.get(row.label);
    if (!prev || (CANONICAL_KEYS.has(row.key) && !CANONICAL_KEYS.has(prev.key))) byLabel.set(row.label, row);
  }
  return [...byLabel.values()];
}

const FIELD_ICONS: Record<string, LucideIcon> = {
  /* الهوية والرموز */
  id: Barcode, code: Barcode, sku: Barcode, barcode: Barcode, name: Tag, emoji: Smile,
  /* الحالة والنوع */
  isActive: CircleCheck, productType: Boxes, supplierType: Truck,
  /* التواصل */
  phone: Phone, mobile: Phone, contactPerson: UserRound, email: Mail, address: MapPin,
  notes: StickyNote, description: StickyNote, organizationId: Building2,
  /* التصنيف والتواريخ */
  section: Layers, category: Layers, categoryName: Layers, createdAt: CalendarDays, updatedAt: CalendarDays,
  /* المواصفات */
  packageSize: Ruler, packageUnitId: Scale, packageUnit: Scale, unitId: Scale, unitSymbol: Scale,
  formula: FlaskConical, formulaName: FlaskConical, formulaId: FlaskConical,
  supplierName: Building2, supplierId: Building2, packagingId: Package, categoryId: Layers,
  /* مواصفات العبوة */
  type: Tag, capacity: Scale, capacityUnitSymbol: Scale, material: Layers,
  dimensions: Ruler, isPrintable: Printer, printStatus: Printer,
  /* القيم والمؤشرات */
  balance: Wallet, totalMaterialsValue: Coins, materialsCount: Boxes,
};

function iconFor(key: string): LucideIcon {
  return FIELD_ICONS[key] || STAT_ICONS[key] || Info;
}

const MONEY = /price|cost|balance|value|amount/i;
const IMAGE_KEYS = /^(image|images)$/i;
/** ما يظهر في الرأس أو البطاقات لا يُكرَّر في قائمة التفاصيل. */
const HEADER_FIELDS = new Set(['name', 'nameAr', 'nameEn', 'code', 'sku', 'emoji', 'categoryName', 'category', 'productType', 'supplierType', 'unitType', 'function', 'functionText', 'isActive']);
const STAT_FIELDS = new Set(['currentQuantity', 'reservedQuantity', 'minStock', 'maxStock', 'materialsCount', 'totalMaterialsValue']);
const PRICE_FIELDS = ['purchasePrice', 'productionCost', 'wholesalePrice', 'retailPrice'] as const;
const NOTE_FIELDS = new Set(['description', 'notes']);
const ID_FIELDS = /^(id|[a-z]+Id)$/i;
/** نصوص رقمية يجب ألا تُعامل كأرقام (تحافظ على الأصفار البادئة والفواصل). */
const TEXT_ID_FIELDS = /^(phone|mobile|code|sku|barcode|accountNumber|taxNumber|nationalId)$/i;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}(T|$)/;
const ENUM_LABELS: Record<string, string> = {
  manufactured: 'مصنّع', purchased: 'مشتري', raw_materials: 'مواد خام', products: 'منتجات',
  detergents: 'منظفات', cosmetics: 'تجميل', perfumes: 'عطور', active: 'نشط', inactive: 'غير نشط',
  weight: 'وزن', volume: 'حجم', unit: 'وحدة',
  bag: 'كيس (bag)', pouch: 'كيس (pouch)', bottle: 'زجاجة (bottle)', box: 'علبة (box)',
  pending: 'قيد الانتظار', printed: 'مطبوع',
};
const LIST_SECTIONS: { key: string; title: string }[] = [
  { key: 'priceHistory', title: 'سجل الأسعار' },
  { key: 'relatedFormulas', title: 'التركيبات المرتبطة' },
  { key: 'documents', title: 'المستندات' },
  { key: 'substitutes', title: 'البدائل' },
];

/** تقسيم البيانات إلى مجموعات — كل مجموعة بعنوانها وشكلها داخل «السجل». */
const DETAIL_GROUPS: { title: string; keys: string[] }[] = [
  { title: 'البيانات الأساسية', keys: ['id', 'code', 'name', 'emoji', 'type', 'supplierType', 'productType', 'organizationId', 'isActive'] },
  { title: 'البيانات المالية', keys: [...PRICE_FIELDS, 'price', 'currentPrice', 'purchasePrice'] },
  {
    title: 'مواصفات العبوة',
    keys: ['capacity', 'capacityUnitSymbol', 'material', 'dimensions', 'barcode', 'isPrintable', 'printStatus'],
  },
  { title: 'بيانات التواصل', keys: ['contactPerson', 'phone', 'mobile', 'email', 'address', 'notes', 'description'] },
  { title: 'التصنيف والتواريخ', keys: ['section', 'categoryName', 'category', 'createdAt', 'updatedAt'] },
  {
    title: 'القيم والمؤشرات',
    keys: ['balance', 'materialsCount', 'totalMaterialsValue', 'currentQuantity', 'reservedQuantity', 'minStock', 'maxStock'],
  },
];

/** نفس تقسيم المجموعات جوّه «عرض كل البيانات» بدل قائمة مسطّحة طويلة. */
const EXTRA_GROUPS: { title: string; keys: string[] }[] = DETAIL_GROUPS;

/** حقول كانت تُعرض في القائمة المخفية فقط — بقت ظاهرة داخل مجموعة مرتّبة زي باقي البيانات. */
const VISIBLE_EXTRA_KEYS = new Set([
  'id', 'code', 'name', 'emoji', 'supplierType', 'productType', 'organizationId', 'isActive',
  'contactPerson', 'phone', 'mobile', 'email', 'address', 'notes', 'description',
  'section', 'categoryName', 'category', 'createdAt', 'updatedAt',
  'type', 'capacity', 'material', 'dimensions', 'barcode', 'isPrintable', 'printStatus',
  'balance', 'materialsCount', 'totalMaterialsValue', 'currentQuantity', 'reservedQuantity', 'minStock', 'maxStock',
]);

function labelOf(key: string) {
  const normalized = key.replace(/\s+/g, '');
  return LABELS[key] || LABELS[normalized] || normalized.replace(/([a-z])([A-Z])/g, '$1 $2');
}

function textOf(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'object' && !Array.isArray(value)) {
    const o = value as Record<string, unknown>;
    if ('ar' in o || 'en' in o) return String(o.ar ?? o.en ?? '');
    /* الأبعاد بتردّ من الـ API ككائن { text } — نعرض النص نفسه من غير بادئة المفتاح. */
    if ('text' in o) return String(o.text ?? '');
    return Object.entries(o).map(([k, v]) => `${labelOf(k)}: ${String(v ?? '')}`).join(' · ');
  }
  return String(value);
}

function pick(data: Record<string, unknown> | null, ...keys: string[]): unknown {
  for (const key of keys) {
    const value = data?.[key];
    if (value !== undefined && value !== null && value !== '') return value;
  }
  return undefined;
}

function asNumber(value: unknown): number {
  const n = parseLocalizedNumber(textOf(value) || 0);
  return Number.isFinite(n) ? n : 0;
}

function stockTone(qty: number, min: number): Tone {
  if (qty <= 0) return 'out';
  return min > 0 && qty < min ? 'low' : 'ok';
}

function hasValue(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === 'string') return value.trim().length > 0;
  if (typeof value === 'object') return Object.keys(value as object).length > 0;
  return true;
}

function formatEnum(text: string): string {
  return ENUM_LABELS[text.toLowerCase()] || text.replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2');
}

function displayValue(key: string, value: unknown): React.ReactNode {
  const text = textOf(value);
  if (!text) return '—';
  if (typeof value === 'boolean') return key === 'isActive' ? (value ? 'نشط' : 'غير نشط') : (value ? 'نعم' : 'لا');
  if (ISO_DATE.test(text)) {
    const parsed = new Date(text);
    return Number.isNaN(parsed.getTime()) ? text : formatDate(parsed);
  }
  if (MONEY.test(key)) return <MoneyAmount value={asNumber(value)} />;
  if (/^-?\d+(?:[.,]\d+)?$/.test(text) && !ID_FIELDS.test(key) && !TEXT_ID_FIELDS.test(key)) {
    return formatNumber(asNumber(value), /Count|Quantity|Stock|Size|Capacity/i.test(key) ? 0 : 2);
  }
  return formatEnum(text);
}

function rowValue(row: Record<string, unknown>): string {
  return Object.entries(row)
    .slice(0, 4)
    .map(([key, value]) => `${labelOf(key)}: ${textOf(value)}`)
    .join(' · ');
}

/** يقرأ الصور من مصفوفة أو من نص JSON (شكل القائمة) أو من كائن URL. */
function imageSources(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(imageSources);
  if (value && typeof value === 'object') {
    const o = value as Record<string, unknown>;
    return imageSources(o.url ?? o.src ?? o.path ?? o.image ?? '');
  }
  if (typeof value !== 'string') return [];
  const src = value.trim();
  if (!src) return [];
  if ((src.startsWith('[') && src.endsWith(']')) || (src.startsWith('{') && src.endsWith('}'))) {
    try {
      return imageSources(JSON.parse(src));
    } catch {
      return [src];
    }
  }
  return [src];
}

export default function EntityDetailsModal({
  open,
  onClose,
  kind,
  id,
  sectionId,
  initialData,
  editLabel,
  onEdit,
  onDelete,
}: {
  open: boolean;
  onClose: () => void;
  kind: EntityKind;
  id: string | null;
  sectionId?: SectionId;
  /** بيانات العنصر من القائمة — تظهر فوراً وتُحدَّث من API عند توفره */
  initialData?: Record<string, unknown>;
  /** أقسام ما عندها صفحة تعديل مستقلة (زي العبوات) تمرّر دالة التعديل مكانها. */
  editLabel?: string;
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  const meta = META[kind];
  const color = MODULE_COLORS[meta.module];
  const router = useRouter();
  const [loaded, setLoaded] = useState<{ id: string; data: Record<string, unknown> } | null>(null);
  const [failedId, setFailedId] = useState<string | null>(null);
  const [imgIndex, setImgIndex] = useState(0);
  const [brokenImages, setBrokenImages] = useState<string[]>([]);

  useEffect(() => {
    if (!open || !id) return;
    /* الأصناف المشتقة من التركيبات معرّفاتها زي `frm-003:0` (مش UUID) — بيانات القائمة تكفي،
       والطلب كان بيخلّي الـ API يرمي خطأ ويوقف السيرفر. */
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
    if (!isUuid) return;
    let cancelled = false;
    fetch(`/api/${meta.route}/${encodeURIComponent(id)}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (cancelled) return;
        const payload = json?.success && json?.data ? json.data : json?.data ?? json;
        if (payload && typeof payload === 'object') setLoaded({ id, data: payload as Record<string, unknown> });
        else setFailedId(id);
      })
      .catch(() => { if (!cancelled) setFailedId(id); });
    return () => { cancelled = true; };
  }, [open, id, meta.route]);

  const data = useMemo(() => {
    if (!open) return null;
    /* API التفاصيل يقدّم القيم المحدّثة، وبيانات القائمة تكمل الحقول اللي لا يُرجعها
       (مثل القسم وتاريخ الإضافة) بدل ما تضيع بعد التحميل. */
    const base = initialData ?? {};
    const apiData: Record<string, unknown> | null = loaded?.id === id ? loaded.data : null;
    /* الـ API بيرجع emoji: null للغالبية — ما يلغيش رمز الكارت اللي اتبعت في initialData. */
    const emoji = textOf(pick(apiData, 'emoji')) || textOf(pick(base, 'emoji'));
    const merged: Record<string, unknown> = { ...base, ...(apiData ?? {}), ...(emoji ? { emoji } : {}) };
    return Object.keys(merged).length ? merged : null;
  }, [open, id, loaded, initialData]);

  const loading = open && !!id && !data && failedId !== id;

  const images = useMemo(() => {
    const sources = [...imageSources(data?.images), ...imageSources(data?.image)];
    return sources.filter((src, i) => !!src && sources.indexOf(src) === i);
  }, [data]);

  /* أي صورة مكسورة تُستبعد عشان يظهر الرمز البديل بدل مكان فاضي أو أيقونة متكسّرة. */
  const visibleImages = images.filter((src) => !brokenImages.includes(src));
  const markBroken = (src: string) => setBrokenImages((prev) => prev.includes(src) ? prev : [...prev, src]);

  const heading = textOf(pick(data, 'name', 'nameAr', 'nameEn')) || meta.title;
  /* نفس رمز الكارت اللي برة: الإيموجي المحفوظ، ولو مش موجود رمز حقل مُخصّص لكل نوع. */
  const fallbackEmoji = textOf(pick(data, 'emoji')) || meta.emoji;
  const code = textOf(pick(data, 'code', 'sku'));
  const category = textOf(pick(data, 'categoryName', 'category'));
  const typeText = textOf(pick(data, 'productType', 'supplierType', 'unitType', 'functionText', 'function', 'type'));
  const isSupplier = kind === 'supplier';
  const qty = asNumber(pick(data, 'currentQuantity', 'quantity'));
  const min = asNumber(pick(data, 'minStock'));
  const reserved = asNumber(pick(data, 'reservedQuantity'));
  const max = asNumber(pick(data, 'maxStock'));
  const tone: Tone = isSupplier
    ? (pick(data, 'isActive') === false ? 'out' : 'ok')
    : stockTone(qty, min);
  const statusLabel = isSupplier
    ? (pick(data, 'isActive') === false ? 'غير نشط' : 'نشط')
    : tone === 'out' ? 'نفد' : tone === 'low' ? 'منخفض' : 'متوفر';
  const shortage = !isSupplier && min > qty ? min - qty : 0;

  const priceKey = isSupplier ? 'balance' : (pick(data, 'currentPrice') !== undefined
    ? 'currentPrice'
    : (pick(data, 'retailPrice') !== undefined ? 'retailPrice' : 'price'));
  const priceRaw = pick(data, priceKey);
  const price = asNumber(priceRaw);
  const hasPrice = priceRaw !== undefined && priceRaw !== null && priceRaw !== '';

  const stats: DetailStat[] = isSupplier
    ? [
        { key: 'materialsCount', label: 'الأصناف', value: formatNumber(asNumber(pick(data, 'materialsCount')), 0) },
        { key: 'isActive', label: 'الحالة', value: statusLabel, tone },
        { key: 'totalMaterialsValue', label: 'قيمة المواد', value: <MoneyAmount value={asNumber(pick(data, 'totalMaterialsValue'))} /> },
      ]
    : [
        { key: 'currentQuantity', label: 'المتوفر', value: formatNumber(qty, 0), tone },
        { key: 'reservedQuantity', label: 'المحجوز', value: formatNumber(reserved, 0) },
        { key: 'minStock', label: 'الحد الأدنى', value: min > 0 ? formatNumber(min, 0) : '—' },
        { key: 'maxStock', label: 'الحد الأقصى', value: max > 0 ? formatNumber(max, 0) : '—' },
      ];

  const allRows: DetailRow[] = useMemo(() => {
    if (!data) return [];
    /* المعرّف الداخلي (UUID أو `frm-003:0`) ما ينعرضش — بديله الكود/SKU مرة واحدة فقط. */
    const identity = textOf(pick(data, 'code', 'sku')) || textOf(pick(data, 'id'));
    /* وحدة السعة بتت concatenat مع السعة في صف واحد — ما تتكررش كصف مستقل. */
    const capacityUnit = textOf(pick(data, 'capacityUnitSymbol'));
    const base = Object.entries(data)
      .filter(([key]) => !IMAGE_KEYS.test(key) && !/^(id|code|sku)$/i.test(key.replace(/\s+/g, ''))
        && !(key === 'capacityUnitSymbol' && capacityUnit))
      .map(([rawKey, value]) => {
        /* بعض الـ API بيرجع مفاتيح فيها مسافات (مثل «organization Id») — نوحدها
           عشان التسمية والأيقونة والفلترة تشتغل زي باقي الحقول. */
        const key = rawKey.replace(/\s+/g, '');
        const shown = displayValue(key, value);
        const valueText = key === 'capacity' && capacityUnit && shown !== '—' ? `${shown} ${capacityUnit}` : shown;
        return { key, label: labelOf(key), value: valueText, raw: value };
      });
    if (identity) base.unshift({ key: 'id', label: 'الكود', value: identity, raw: identity });
    const nested = LIST_SECTIONS.flatMap((section) => {
      const list = data[section.key];
      if (!Array.isArray(list)) return [];
      return list.map((item, i) => ({
        key: `${section.key}-${i}`,
        label: `${section.title} ${i + 1}`,
        value: item && typeof item === 'object' ? rowValue(item as Record<string, unknown>) : textOf(item),
        raw: item,
      }));
    });
    return dedupeByLabel([...base, ...nested]);
  }, [data]);

  /* القائمة الرئيسية: حقائق فقط، بدون معرّفات فنية أو حقول فارغة أو مكرّرة. */
  const rows = useMemo(
    () => allRows.filter((row) =>
      !HEADER_FIELDS.has(row.key) &&
      !STAT_FIELDS.has(row.key) &&
      row.key !== priceKey &&
      !PRICE_FIELDS.includes(row.key as typeof PRICE_FIELDS[number]) &&
      !NOTE_FIELDS.has(row.key) &&
      !ID_FIELDS.test(row.key) &&
      hasValue(row.raw)),
    [allRows, priceKey],
  );
  /* تفصيل الأسعار في مربعات منفصلة بدل سطور نصية طويلة. */
  const priceStats = useMemo(
    () => PRICE_FIELDS
      .filter((key) => key !== priceKey && hasValue(data?.[key]))
      .map((key) => ({ key, label: labelOf(key), value: <MoneyAmount value={asNumber(data?.[key])} /> })),
    [data, priceKey],
  );

  const notes = textOf(pick(data, 'notes', 'description'));
  const activeImage = visibleImages[imgIndex] || visibleImages[0];
  const activeImgIndex = visibleImages[imgIndex] ? imgIndex : 0;

  const base = sectionId ? sectionHref(sectionId, '') : '';
  const editHref = id ? `${base}/${meta.route}/${encodeURIComponent(id)}/edit` : '#';
  const Icon = meta.icon;

  /* التصميم الجديد: مؤشرات كبيرة متساوية في الأعلى، ثم «سجل» مقسّم لأقسام. */
  const metrics: DetailStat[] = [
    ...(hasPrice ? [{
      key: priceKey,
      label: isSupplier ? 'المستحقات' : 'سعر الوحدة',
      value: <MoneyAmount value={price} />,
      tone,
      feature: true,
    }] : []),
    ...stats,
  ];

  const detailTiles: DetailStat[] = [
    ...priceStats,
    ...allRows
      /* مؤشرات الكمية والسعر الرئيسي ظاهرة في البطاقات فوق — ما تتكررش كصفوف. */
      .filter((row) => (rows.includes(row) || VISIBLE_EXTRA_KEYS.has(row.key))
        && !STAT_FIELDS.has(row.key) && row.key !== priceKey)
      .map((row) => ({ key: row.key, label: row.label, value: row.value })),
  ];
  /* «عرض كل البيانات» يعرض بس اللي ما اتعرضش فوق — من غير أي تكرار. */
  const visibleKeys = new Set(detailTiles.map((tile) => tile.key));
  const visibleLabels = new Set(detailTiles.map((tile) => tile.label));
  const extraRows = allRows.filter((row) =>
    !visibleKeys.has(row.key) && !visibleLabels.has(row.label)
    && row.key !== priceKey && !STAT_FIELDS.has(row.key));

  const groups = DETAIL_GROUPS
    .map((group) => ({
      title: group.title,
      tiles: detailTiles.filter((tile) => group.keys.includes(tile.key)),
    }))
    .concat([{
      title: 'بيانات أخرى',
      tiles: detailTiles.filter((tile) => !DETAIL_GROUPS.some((g) => g.keys.includes(tile.key))),
    }])
    .filter((group) => group.tiles.length > 0);

  const extraGroups = EXTRA_GROUPS
    .map((group) => ({ title: group.title, rows: extraRows.filter((row) => group.keys.includes(row.key)) }))
    .filter((group) => group.rows.length > 0);
  const leftoverExtra = extraRows.filter((row) => !EXTRA_GROUPS.some((group) => group.keys.includes(row.key)));
  if (leftoverExtra.length) extraGroups.push({ title: 'بيانات أخرى', rows: leftoverExtra });

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      title={meta.title}
      subtitle={code ? `${heading} · ${code}` : heading}
      icon={meta.icon}
      size="full"
      headerVariant="card"
      className="form-tinted"
      accent={{ main: color.main, light: color.light, soft: color.soft }}
      footer={
        <>
          {id && (
            <HeaderActionButton
              label={editLabel ?? 'تعديل'}
              icon={<Pencil size={20} />}
              color={color.main}
              colorLight={color.light}
              index={0}
              onClick={() => { onClose(); if (onEdit) onEdit(); else router.push(editHref); }}
            />
          )}
          {onDelete && (
            <HeaderActionButton
              label="حذف"
              icon={<Trash2 size={20} />}
              color="var(--ds-tone-out)"
              colorLight="var(--ds-surface-soft)"
              index={1}
              onClick={onDelete}
            />
          )}
          <HeaderActionButton
            label="إغلاق"
            icon={<X size={20} />}
            color="var(--ds-ink-muted)"
            colorLight="var(--ds-surface-soft)"
            index={onDelete ? 2 : 1}
            onClick={onClose}
          />
        </>
      }
    >
      <div data-section={meta.module} style={moduleCssVars(meta.module)}>
        {loading ? (
          <CardShell><div className="card-body">جاري تحميل البيانات...</div></CardShell>
        ) : !data ? (
          <CardShell><div className="card-body">تعذّر تحميل البيانات.</div></CardShell>
        ) : (
          <div className="pkg-detail pkg-detail--entity" data-kind={kind}>
            <div>
              <div className="pkg-detail-media">
                {activeImage ? (
                  <Img src={activeImage} alt={heading} onError={() => markBroken(activeImage)} />
                ) : (
                  <span className="pkg-media-ph" aria-hidden="true">
                    <span className="pkg-media-ph-emoji">{fallbackEmoji}</span>
                  </span>
                )}
              </div>
              {visibleImages.length > 1 && (
                <div className="flex gap-2 mt-2 justify-center flex-wrap">
                  {visibleImages.map((src, i) => (
                    <Button
                      bare
                      key={`${src}-${i}`}
                      type="button"
                      onClick={() => setImgIndex(i)}
                      className={`pkg-detail-thumb${i === activeImgIndex ? ' is-active' : ''}`}
                      ariaLabel={`صورة ${i + 1}`}
                    >
                      <Img src={src} alt="" className="si-pkgv-14" onError={() => markBroken(src)} />
                    </Button>
                  ))}
                </div>
              )}
            </div>

            <div className="pkg-detail-info">
              <div>
                <h3 className="pkg-detail-name">{heading}</h3>
                <div className="pkg-detail-chips mt-2">
                  <span className="pkg-status" data-tone={tone}>{statusLabel}</span>
                  <span className="pkg-type"><Icon size={12} />{typeText ? formatEnum(typeText) : meta.short}</span>
                  {code ? <span className="pkg-code">{code}</span> : null}
                  {category ? <span className="pkg-cat">{category}</span> : null}
                </div>
              </div>

              <div className="pkg-detail-kpis" aria-label="مؤشرات العنصر">
                {metrics.map((tile) => {
                  const MetricIcon = iconFor(tile.key);
                  return (
                    <div className={`pkg-detail-kpi${tile.feature ? ' is-featured' : ''}`} key={tile.key} data-tone={tile.tone}>
                      <span className="pkg-detail-kpi-icon" aria-hidden="true"><MetricIcon size={18} strokeWidth={2.2} /></span>
                      <span className="pkg-detail-kpi-text">
                        <span className="pkg-detail-kpi-label">{tile.label}</span>
                        <b className="pkg-detail-kpi-value">{tile.value || '—'}</b>
                      </span>
                      <span className="pkg-detail-kpi-edge" aria-hidden="true" />
                    </div>
                  );
                })}
              </div>

              {groups.map((group) => (
                <section className="pkg-detail-sheet" key={group.title}>
                  <h4 className="pkg-detail-sheet-title"><span>{group.title}</span><i aria-hidden="true" /></h4>
                  <div className="pkg-detail-sheet-body">
                    {group.tiles.map((tile) => {
                      const RowIcon = iconFor(tile.key);
                      return (
                        <div className="pkg-detail-sheet-row" key={tile.key}>
                          <span className="pkg-detail-sheet-icon"><RowIcon size={15} /></span>
                          <span className="pkg-detail-sheet-label">{tile.label}</span>
                          <b className="pkg-detail-sheet-value">
                            {tile.value}
                          </b>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))}

              {shortage > 0 && (
                <div className="pkg-detail-shortage">
                  <AlertTriangle size={16} />
                  ينقص {formatNumber(shortage, 2)} وحدة للوصول للحد الأدنى
                </div>
              )}

              {extraRows.length > 0 && (
                <details className="pkg-detail-extra">
                  <summary>
                    <span className="pkg-type">
                      <ChevronDown size={14} className="pkg-detail-extra-arrow" />
                      عرض كل البيانات
                    </span>
                  </summary>
                  <div className="pkg-detail-list">
                    {extraGroups.map((group) => (
                      <div className="pkg-detail-extra-group" key={group.title}>
                        <h5 className="pkg-detail-sheet-title"><span>{group.title}</span><i aria-hidden="true" /></h5>
                        {group.rows.map((row) => {
                          const ExtraIcon = iconFor(row.key);
                          return (
                            <div className="pkg-detail-sheet-row" key={row.key}>
                              <span className="pkg-detail-sheet-icon"><ExtraIcon size={15} /></span>
                              <span className="pkg-detail-sheet-label">{row.label}</span>
                              <b className="pkg-detail-sheet-value">
                                {row.value}
                              </b>
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </details>
              )}

              {/* الملاحظات ليها صف في «بيانات التواصل» — ما تتكررش هنا كمان. */}
              {notes && !visibleKeys.has('notes') && !visibleKeys.has('description') && (
                <div className="pkg-detail-notes">{notes}</div>
              )}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
