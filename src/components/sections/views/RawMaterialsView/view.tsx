'use client';
import { detailSurface } from '@/lib/detail-surface';
import { ErrorState } from '@/design/primitives/feedback/Feedback';
import { ButtonLink } from '@/design/primitives/Button';
import DeleteConfirm from '@/design/primitives/overlay/DeleteConfirm';

import { InventoryPageTemplate } from '@/components/templates/DomainTemplates';
import { StatusBadge as StatusBadge } from '@/design/primitives/Badge';
import { RMStatusPill } from '@/design/primitives/Badge';
import { currencySymbol, toApiNumber } from '@/lib/display-format';
import Select from '@/design/primitives/field/Select';
import { StatCard as StatCard } from '@/design/primitives/Card';
import { useToast } from '@/design/primitives/feedback/Toast';
import { getLocalizedName, t } from '@/lib/localization';
import { formatCurrency, formatNumber, formatDigits } from '@/lib/utils';
import { downloadBlob } from '@/lib/download-file';
import { useRawMaterialList } from '@/lib/use-raw-material-list';
import { CurrencyBadge as CurrencyBadge } from '@/design/primitives/Badge';
import { RawMaterial, mapApiMaterial } from '@/lib/raw-materials-sample';
import { UnitBadge as UnitBadge } from '@/design/primitives/UnitBadge';
import { Button } from '@/design/primitives/Button';
import { TABLE_PAGE_SIZE } from '@/design/primitives/Pagination';
import { BlockRenderer } from '@/design/blocks';
import ViewModeToggle from '@/design/primitives/ViewModeToggle';
import { TablePagination } from '@/design/primitives/Pagination';
import { TR } from '@/design/primitives/Table';
import { sectionHref } from '@/lib/section-api';
import { moduleCssVars, MODULE_COLORS } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import {
  AlertTriangle,
  BarChart3,
  Edit,
  Eye,
  Filter,
  Hash,
  FlaskConical,
  History,
  Search,
  Trash2,
  X,
  XCircle
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import Stable from '@/design/primitives/StableSpan';
import { useSettings } from '@/components/providers/SettingsProvider';
import { SECTION_STATS, StatIcon } from '@/config/section-stats';
import { Checkbox } from '@/design/primitives/Field';
import EntityDetailsModal, { toDetailsData } from '@/design/primitives/overlay/EntityDetailsModal';
import {
  compareMaterialCodes,
  formatSmartAmount,
  pickMaterialName,
} from './utils';
import { RMV_COLORS } from '@/design/palette/screens/raw-materials';
import { cssFontName } from '@/lib/font-stack';
import { usePolicyViewMode } from '@/design/control/usePolicyViewMode';
import { Img } from '@/design/primitives/Image';
import { recordOfflineThresholdConflicts } from '@/lib/offline-thresholds';
import { FilterRow } from '@/design/primitives/FilterBar';

/* أدوات الأسماء/التنسيق → RawMaterialsView.utils.ts */

/* StatusBadge المحلية حُذفت — نستخدم المكوّن الموحّد من @/design/primitives/Badge */

const RAW_CATEGORY_COLORS: Record<string, { c: string; cl: string }> = {
  'مواد فعالة سطحياً': { c: RMV_COLORS.blue700, cl: RMV_COLORS.blue400 },
  'مرطبات': { c: RMV_COLORS.teal600, cl: RMV_COLORS.teal400 },
  'مواد حافظة': { c: RMV_COLORS.red700, cl: RMV_COLORS.red400 },
  'منظمات pH': { c: RMV_COLORS.blue600, cl: RMV_COLORS.blue500 },
  'مكثفات': { c: RMV_COLORS.violet800, cl: RMV_COLORS.violet400 },
  'default': { c: RMV_COLORS.slate600, cl: RMV_COLORS.slate400 },
};



function CategoryBadge({ name, color }: { name: string | undefined; color?: string | null }) {
  if (!name) return null;

  const categoryKey = Object.keys(RAW_CATEGORY_COLORS).find(key => name.includes(key)) || 'default';
  const mapColors = RAW_CATEGORY_COLORS[categoryKey];
  const base = color || mapColors.c;
  const border = `color-mix(in srgb, ${base} 72%, ${RMV_COLORS.black})`;

  /* نفس شارة الحالة الموحّدة بالحرف (شكل/حواف/توهّج/وقف) —
     اللون الوحيد المتغيّر هو لون التصنيف. */
  return (
    <RMStatusPill bg={base} border={border}>
      {name}
    </RMStatusPill>
  );
}

function TableRowWithHover({ children, status, onClick }: { children: React.ReactNode; status: string; onClick?: () => void }) {
  return <TR data-status={status} className="rm-row rmv-auto-1" {...(onClick ? detailSurface(onClick) : {})} >{children}</TR>;
}

function cleanExcelText(s: unknown): string | undefined {
  if (s === null || s === undefined) return undefined;
  const out = String(s)
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return out ? out : undefined;
}

function formatCellForWidth(val: unknown, numFmt?: string): string {
  if (typeof val !== 'number') {
    if (val === null || val === undefined) return '';
    return String(val);
  }
  const fmt = numFmt || '';
  const m = fmt.match(/#,##0\.00\s*"([^"]*)"/);
  const lit = m ? m[1] : '';
  const body = toApiNumber(val, 2);
  return lit ? `${body} ${lit}` : body;
}

function autofitColumns(ws: { getRow: (n: number) => { eachCell: (cb: (cell: any, col: number) => void, opts?: { includeEmpty?: boolean }) => void }; eachRow: (cb: (row: any) => void, opts?: { includeEmpty?: boolean }) => void; getColumn: (col: number) => { width?: number } }, minWidth = 8, maxWidth = 60) {
  if (typeof document === 'undefined') return;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const measure = (str: string, bold: boolean) => {
    ctx.font = `${bold ? 'bold ' : ''}var(--p-px-11) ${cssFontName('--font-en')}`;
    return Math.ceil(ctx.measureText(str).width / 6.4 + 3.5);
  };
  const colWidths: Record<number, number> = {};
  const consider = (col: number, str: string) => {
    if (!str) return;
    const w = measure(str, true);
    if (!colWidths[col] || w > colWidths[col]) colWidths[col] = w;
  };
  ws.getRow(1).eachCell((cell: any) => {
    consider(Number(cell.col) || 0, String(cell.value ?? ''));
  });
  ws.eachRow((row: any) => {
    row.eachCell({ includeEmpty: true }, (cell: any) => {
      consider(Number(cell.col) || 0, formatCellForWidth(cell.value, cell.numFmt));
    });
  });
  Object.keys(colWidths).forEach((key) => {
    const col = Number(key);
    ws.getColumn(col).width = Math.min(Math.max(colWidths[col], minWidth), maxWidth);
  });
}

/**
 * صفحة المواد الخام - تعمل داخل نطاق أي قسم
 * عند توفر sectionId تجلب البيانات الخاصة بذلك القسم من قاعدة البيانات
 */
export default function RawMaterialsView({ sectionId }: { sectionId?: SectionId }) {
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const toast = useToast();
  // أسماء المواد الظاهرة — يُختار من قسم «أسماء المواد الخام» في الإعدادات
  const { materialNameFields } = useSettings();
  const { data: fetchedMaterials, loading, error, refresh } = useRawMaterialList(sectionId);

  const baseMaterials = useMemo<RawMaterial[]>(() => {
    return fetchedMaterials.map(mapApiMaterial);
  }, [fetchedMaterials]);
  const materials = baseMaterials;

  /* تعارض حدود المخزون دون إنترنت (permissions_workflow.flagOfflineThresholdConflicts):
     لو الجهاز فاصل، أي صنف عند/تحت الحد بيتسجل «محتاج مراجعة» ويظهر في سجل التدقيق.
     لو الإعداد مقفول أو الجهاز متصل، الدالة ترجع 0 ولا تكتب حاجة. */
  useEffect(() => {
    recordOfflineThresholdConflicts(
      materials.map((m) => ({
        id: m.id,
        name: getLocalizedName(m.name) || m.code || m.id,
        stock: parseFloat(m.currentQuantity) - parseFloat(m.reservedQuantity || '0'),
        min: parseFloat(m.minStock),
        kind: 'raw' as const,
      })),
    );
  }, [materials]);

  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [classification, setClassification] = useState('');
  const [supplier, setSupplier] = useState('');
  const [stockStatus, setStockStatus] = useState('');
  const [sortBy, setSortBy] = useState(sectionId === 'detergents' ? 'category-code' : 'name-asc');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = TABLE_PAGE_SIZE;
  /* مبدّل تنسيق الجدول (rm-design-switcher): كانت مراجعه مستخدمة بدون تعريف
     فكانت بتوقف التحقق/البناء — أضفنا حالة الاختيار الأساسية فقط. */
  const [tableDesign, setTableDesign] = useState('1');
  const chooseDesign = (n: string) => setTableDesign(n);
  const [deleteModal, setDeleteModal] = useState<{ open: boolean; material?: RawMaterial }>({
    open: false,
  });
  // تحديد متعدد وحذف جماعي
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkDeleteModal, setBulkDeleteModal] = useState(false);
  /* شكل العرض: كروت (شبكة) أو جدول — نفس شكل كارت المنتجات بصورة بمقاس ثابت */
  /* الافتراضي من التحكم المركزي (table_grid.defaultViewMode)، واختيار المستخدم يتفوّق عليه. */
  const policyViewMode = usePolicyViewMode('grid');
  const [viewOverride, setViewOverride] = useState<'grid' | 'table' | null>(null);
  const viewMode = viewOverride ?? policyViewMode;
  const setViewMode = setViewOverride;

  // حالة المخزون
  const getStatus = (item: RawMaterial) => {
    const current = parseFloat(item.currentQuantity);
    const reserved = parseFloat(item.reservedQuantity);
    const available = current - reserved;
    const min = parseFloat(item.minStock);
    if (available <= 0) return 'نفذ المخزون';
    if (available <= min) return 'مخزون منخفض';
    return 'متوفر';
  };

  // خيارات فلتر التصنيف مع لون كل تصنيف (مشتقة من بيانات المواد الفعلية)
  const categoryFilterOptions = useMemo(() => {
    const map = new Map<string, { color: string; firstCode: string }>();
    for (const m of materials) {
      const name = getLocalizedName(m.categoryName);
      if (!name) continue;
      const fallbackKey = Object.keys(RAW_CATEGORY_COLORS).find((k) => name.includes(k)) || 'default';
      const existing = map.get(name);
      if (!existing) {
        map.set(name, {
          color: m.categoryColor || RAW_CATEGORY_COLORS[fallbackKey].c,
          firstCode: m.code,
        });
      } else if (compareMaterialCodes(m.code, existing.firstCode) < 0) {
        existing.firstCode = m.code;
      }
    }
    const opts = Array.from(map.entries())
      .map(([name, value]) => ({ value: name, label: name, firstCode: value.firstCode }))
      .sort((a, b) => compareMaterialCodes(a.firstCode, b.firstCode));
    return [{ value: '', label: 'الكل' }, ...opts];
  }, [materials]);

  const categoryFirstCode = useMemo(() => {
    const firstCode = new Map<string, string>();
    for (const material of materials) {
      const categoryName = getLocalizedName(material.categoryName);
      if (!categoryName) continue;
      const current = firstCode.get(categoryName);
      if (!current || compareMaterialCodes(material.code, current) < 0) {
        firstCode.set(categoryName, material.code);
      }
    }
    return firstCode;
  }, [materials]);

  // فلترة المواد حسب البحث والفلاتر
  const filteredMaterials = materials.filter((material) => {
    const query = searchQuery.toLowerCase();
    const nameObj = typeof material.name === 'object' ? material.name : null;
    const arName = nameObj ? (nameObj.ar || '') : String(material.name || '');
    const enName = nameObj ? (nameObj.en || '') : '';
    const matchesSearch =
      !searchQuery ||
      arName.toLowerCase().includes(query) ||
      enName.toLowerCase().includes(query) ||
      material.code.toLowerCase().includes(query) ||
      material.scientificName?.toLowerCase().includes(query) ||
      material.inciName?.toLowerCase().includes(query);
    const matchesCategory =
      !classification || getLocalizedName(material.categoryName) === classification;
    const matchesSupplier =
      !supplier || getLocalizedName(material.supplierName) === supplier;
    const matchesStatus = !stockStatus || getStatus(material) === stockStatus;
    return matchesSearch && matchesCategory && matchesSupplier && matchesStatus;
  }).sort((a, b) => {
    const nameA = getLocalizedName(a.name).toLowerCase();
    const nameB = getLocalizedName(b.name).toLowerCase();
    switch (sortBy) {
      case 'name-desc': return nameB.localeCompare(nameA);
      case 'code': return compareMaterialCodes(a.code || '', b.code || '');
      case 'category-code': {
        const categoryA = getLocalizedName(a.categoryName);
        const categoryB = getLocalizedName(b.categoryName);
        const categoryOrder = compareMaterialCodes(
          categoryFirstCode.get(categoryA) || a.code || '',
          categoryFirstCode.get(categoryB) || b.code || ''
        );
        return categoryOrder || compareMaterialCodes(a.code || '', b.code || '');
      }
      case 'category': return getLocalizedName(a.categoryName).localeCompare(getLocalizedName(b.categoryName)) || nameA.localeCompare(nameB);
      case 'supplier': return getLocalizedName(a.supplierName).localeCompare(getLocalizedName(b.supplierName)) || nameA.localeCompare(nameB);
      case 'price-asc': return parseFloat(a.currentPrice) - parseFloat(b.currentPrice);
      case 'price-desc': return parseFloat(b.currentPrice) - parseFloat(a.currentPrice);
      case 'stock-asc': return parseFloat(a.currentQuantity) - parseFloat(b.currentQuantity);
      case 'stock-desc': return parseFloat(b.currentQuantity) - parseFloat(a.currentQuantity);
      default: return nameA.localeCompare(nameB);
    }
  });
  const totalPages = Math.max(1, Math.ceil(filteredMaterials.length / pageSize));
  const visiblePage = Math.min(currentPage, totalPages);
  const pagedMaterials = filteredMaterials.slice((visiblePage - 1) * pageSize, visiblePage * pageSize);

  // تصدير المواد الحالية (المفلترة) إلى Excel منسّق بنفس ألوان الجدول وترتيبه
  const handleExport = async () => {
    const { Workbook } = await import('exceljs');
    const wb = new Workbook();
    const ws = wb.addWorksheet('المواد الخام', { views: [{ rightToLeft: true }] });

    ws.columns = [
      { key: 'code', width: 12 },
      { key: 'name', width: 38 },
      { key: 'category', width: 20 },
      { key: 'price', width: 20 },
      { key: 'total', width: 18 },
      { key: 'available', width: 17 },
      { key: 'reserved', width: 17 },
      { key: 'status', width: 16 },
    ];

    const header = ws.addRow(['الكود', 'اسم المادة', 'التصنيف', 'السعر', 'الكمية الإجمالية', 'المتاح', 'المحجوز', 'الحالة']);
    header.height = 26;
    header.eachCell((cell) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF3B82F6' } };
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 12 };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
      cell.border = { bottom: { style: 'thin', color: { argb: 'FF312E81' } } };
    });

    const statusStyle: Record<string, { bg: string; text: string }> = {
      'متوفر': { bg: 'FFBBF7D0', text: 'FF166534' },
      'مخزون منخفض': { bg: 'FFFDE68A', text: 'FF92400E' },
      'نفذ المخزون': { bg: 'FFFECACA', text: 'FF991B1B' },
    };

    filteredMaterials.forEach((m) => {
      const current = parseFloat(m.currentQuantity);
      const reserved = parseFloat(m.reservedQuantity);
      const available = current - reserved;
      const status = available <= 0 ? 'نفذ المخزون' : available <= parseFloat(m.minStock) ? 'مخزون منخفض' : 'متوفر';
      const unit = m.unitSymbol;
      const catName = getLocalizedName(m.categoryName) || '';
      const catKey = Object.keys(RAW_CATEGORY_COLORS).find(key => catName.includes(key)) || 'default';
      const catColor = RAW_CATEGORY_COLORS[catKey];
      const catHex = m.categoryColor || catColor.c;

      const row = ws.addRow({
        code: m.code,
        name: cleanExcelText(getLocalizedName(m.name) + (m.scientificName ? ` — ${m.scientificName}` : '')),
        category: cleanExcelText(catName),
        price: parseFloat(m.currentPrice),
        total: current,
        available,
        reserved,
        status,
      });
      row.height = 30;
      row.eachCell((cell) => {
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        };
        if (!cell.font?.bold) cell.font = { size: 11, bold: true, color: { argb: 'FF1E293B' } };
      });

      const codeCell = row.getCell('code');
      codeCell.font = { size: 11, bold: true, color: { argb: 'FF475569' } };

      const nameCell = row.getCell('name');
      nameCell.font = { size: 11, bold: true, color: { argb: 'FF1E293B' } };

      const catCell = row.getCell('category');
      catCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + catHex.replace('#', '') } };
      catCell.font = { size: 11, bold: true, color: { argb: 'FFFFFFFF' } };

      row.getCell('price').numFmt = `#,##0.00 "${currencySymbol()} / ${unit}"`;
      row.getCell('price').font = { size: 11, bold: true, color: { argb: 'FF312E81' } };

      row.getCell('total').numFmt = `#,##0.00 "${currencySymbol()} / ${unit}"`;

      const availCell = row.getCell('available');
      availCell.numFmt = `#,##0.00 "${currencySymbol()} / ${unit}"`;
      availCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDCFCE7' } };
      availCell.font = { size: 11, bold: true, color: { argb: 'FF15803D' } };

      const resCell = row.getCell('reserved');
      resCell.numFmt = `#,##0.00 "${currencySymbol()} / ${unit}"`;
      if (reserved > 0) {
        resCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
        resCell.font = { size: 11, bold: true, color: { argb: 'FFB45309' } };
      }

      const stCell = row.getCell('status');
      const st = statusStyle[status];
      stCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: st.bg } };
      stCell.font = { size: 11, bold: true, color: { argb: st.text } };
    });

    autofitColumns(ws);
    ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: 8 } };

    // ورقة النسخة الاحتياطية الكاملة — تُستخدم للاسترداد بكل التفاصيل (التصنيفات)
    const bk = wb.addWorksheet('نسخة احتياطية كاملة', { views: [{ rightToLeft: true }] });
    bk.columns = [
      { header: 'الكود', key: 'code', width: 12 },
      { header: 'الاسم (عربي)', key: 'nameAr', width: 30 },
      { header: 'الاسم بالإنجليزية', key: 'nameEn', width: 24 },
      { header: 'الاسم العلمي', key: 'scientificName', width: 26 },
      { header: 'INCI', key: 'inciName', width: 18 },
      { header: 'التصنيف', key: 'category', width: 18 },
      { header: 'المورد', key: 'supplier', width: 24 },
      { header: 'وحدة القياس', key: 'unit', width: 12 },
      { header: 'السعر', key: 'price', width: 14 },
      { header: 'الكمية الحالية', key: 'quantity', width: 15 },
      { header: 'الكمية المحجوزة', key: 'reserved', width: 16 },
      { header: 'الحد الأدنى', key: 'minStock', width: 13 },
    ];
    bk.getRow(1).eachCell((cell) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
    });
    filteredMaterials.forEach((m, i) => {
      const row = bk.addRow({
        code: cleanExcelText(m.code),
        nameAr: cleanExcelText(getLocalizedName(m.name)),
        nameEn: cleanExcelText(m.name?.en),
        scientificName: cleanExcelText(m.scientificName),
        inciName: cleanExcelText(m.inciName),
        category: cleanExcelText(getLocalizedName(m.categoryName)),
        supplier: cleanExcelText(getLocalizedName(m.supplierName)),
        unit: cleanExcelText(m.unitSymbol),
        price: parseFloat(m.currentPrice) || 0,
        quantity: parseFloat(m.currentQuantity) || 0,
        reserved: parseFloat(m.reservedQuantity) || 0,
        minStock: parseFloat(m.minStock) || 0,
      });
      row.eachCell((cell) => {
        cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
        cell.font = { size: 11, bold: true, color: { argb: 'FF1E293B' } };
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        };
        if (i % 2 === 1) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
        }
      });
      row.getCell('code').font = { size: 11, bold: true, color: { argb: 'FF475569' } };
      row.getCell('nameAr').alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      row.getCell('nameAr').font = { size: 11, bold: true, color: { argb: 'FF0F172A' } };
    });

    autofitColumns(bk);

    const buffer = await wb.xlsx.writeBuffer();
    downloadBlob([buffer], 'raw-materials.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  };

  const unavailableImport = () => toast.warning('استيراد الخامات غير متاح', 'أوقفناه مؤقتًا حتى تُراجع مطابقة الأقسام وسلامة الاستيراد والاسترجاع؛ لم تتغير أي بيانات.');

const columns = [
    {
      key: 'code',
      className: 'rm-col-code',
      header: 'الكود',
        render: (item: RawMaterial) => (
          <span className="font-mono rm-code rmv-auto-2" >{formatDigits(item.code)}</span>
      ),
    },
    {
      key: 'name',
      header: 'اسم المادة',
      className: 'rm-col-name',
render: (item: RawMaterial) => {
        /* اسم واحد فقط لكل مادة — وهو اللي مختاره الإعدادات.
           اسم واحد = من غير شارة نوع، والاسم متوسّط في الخلية. */
        const entry = pickMaterialName(item, materialNameFields);
        /* اللغة من حروف الاسم نفسه مش من اسم الحقل — بيانات فيه أسماء إنجليزية/فرنسية
           مخزّنة تحت الحقل العربي، ولازم تاخد خط النص الإنجليزي/الفرنسي. */
        const isArabicName = /[\u0600-\u06FF]/.test(entry?.main ?? '');
        return (
          <div className="rm-name-cell rm-name-cell--single">
            {entry ? (
              <div className="rm-name-row">
                <span className="rm-name-main" title={entry.full}>
                  {/* اتجاه النص جوّا الاسم بس — عشان الاسم يتجمّع جنب شارته */}
                  <span lang={isArabicName ? 'ar' : 'en'} dir={isArabicName ? 'rtl' : 'ltr'}>
                    {entry.main}
                  </span>
                  {entry.extra && <span className="rm-name-extra">{entry.extra}</span>}
                </span>
              </div>
            ) : (
              /* لا اسم مطابق — علامة بدل خلية فاضية */
              <span className="rm-name-none">—</span>
            )}
          </div>
        );
      },
    },
    {
      key: 'category',
      className: 'rm-col-category',
      header: 'التصنيف',
      render: (item: RawMaterial) => (
        <CategoryBadge name={getLocalizedName(item.categoryName)} color={item.categoryColor} />
      ),
    },
    {
      key: 'currentPrice',
      className: 'rm-col-price',
      header: 'السعر',
      render: (item: RawMaterial) => (
        <div className="rm-measure-cell">
          <div className="rm-measure-value">
            {/* لو الرقم صحيح من غير كسور مش بنعرض ,000 — وتنسيق الآلاف بيفضل زي ما هو */}
            <span className="rm-measure-number" lang="en" dir="ltr"><Stable>{formatSmartAmount(parseFloat(item.currentPrice))}</Stable></span>
          </div>
          {/* العملة على الناحية التانية — جنب وحدة القياس بمسافة */}
          <div className="rm-measure-tags">
            <UnitBadge symbol={item.unitSymbol} unitType={item.unitType} size="xs" />
            <CurrencyBadge variant="text" size="xs" />
          </div>
        </div>
      ),
    },
    {
      key: 'quantity',
      className: 'rm-col-qty',
      header: 'الكمية',
      render: (item: RawMaterial) => {
        const current = parseFloat(item.currentQuantity);

        return (
          <div className="rm-measure-cell">
            <div className="rm-measure-value">
              <span className="rm-measure-number" lang="en" dir="ltr"><Stable>{formatSmartAmount(current)}</Stable></span>
            </div>
            {/* نفس بنية عمود السعر: الرقم فوق والشارات تحت — عشان العمودين يتطابقوا */}
            <div className="rm-measure-tags">
              <UnitBadge symbol={item.unitSymbol} unitType={item.unitType} size="xs" />
            </div>
          </div>
        );
      },
    },
    {
      key: 'status',
      className: 'rm-col-status',
      header: 'الحالة',
      render: (item: RawMaterial) => {
        const current = parseFloat(item.currentQuantity);
        const reserved = parseFloat(item.reservedQuantity);
        const available = current - reserved;
        const min = parseFloat(item.minStock);

        if (available <= 0) return <StatusBadge status="نفذ المخزون" />;
        if (available <= min) return <StatusBadge status="مخزون منخفض" />;
        return <StatusBadge status="متوفر" />;
      },
    },
    {
      key: 'actions',
      header: 'الإجراءات',
      className: 'rm-col-actions',
      render: (item: RawMaterial) => (
<div className="rm-actions-cell" onClick={(e) => e.stopPropagation()}>
          <ButtonLink variant="row"
            href={`${base}/raw-materials/${item.id}/edit`}
            className="rmv-auto-3"
            
            title="تعديل"
           style={{ ['--btn-c' as string]: 'var(--rmv-amber-600)' }}>
            <Edit size={15} />
            <span>تعديل</span>
          </ButtonLink>
          <ButtonLink variant="row"
            href={`${base}/raw-materials/${item.id}/prices`}
            className="rmv-auto-4"
            
            title="سجل الأسعار"
           style={{ ['--btn-c' as string]: 'var(--rmv-violet-600)' }}>
            <History size={15} />
            <span>الأسعار</span>
          </ButtonLink>
          <Button variant="row"
            bare
            onClick={() => setDeleteModal({ open: true, material: item })}
            className="rmv-auto-5"
            
            title="حذف"
           style={{ ['--btn-c' as string]: 'var(--rmv-red-600)' }}>
            <Trash2 size={15} />
            <span>حذف</span>
          </Button>
        </div>
      ),
    },
  ];

  // ألوان الهيدر = لون وحدة المواد الخام الفرعية (أزرق ثابت في كل الأقسام)
  const sectionColor = MODULE_COLORS['raw-materials'].main;
  const sectionColorLight = MODULE_COLORS['raw-materials'].light;
 
  // دوال التحديد المتعدد
  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };
  const selectAll = () => {
    setSelectedIds((prev) =>
      prev.length === filteredMaterials.length
        ? []
        : filteredMaterials.map((m) => m.id)
    );
  };

  // تعديل الأعمدة لإزالة العرض المباشر للحالة وتمريرها للصف
  const tableColumns = columns.map(col => {
    if (col.key === 'status') {
      return { ...col, render: (item: RawMaterial) => <StatusBadge status={getStatus(item)} /> };
    }
    return col;
  });

  // عمود التحديد المتعدد (checkbox) في أول الجدول — يظهر فقط في وضع التحديد
  const selectColumn = {
    key: 'select',
    header: (
      <Checkbox
        bare
        checked={selectedIds.length > 0 && selectedIds.length === filteredMaterials.length}
        onChange={selectAll}
        title="تحديد الكل"
      />
    ),
    render: (item: RawMaterial) => (
      <Checkbox
        bare
        checked={selectedIds.includes(item.id)}
        onChange={() => { if (selectionMode) toggleSelect(item.id); }}
        onClick={(e) => e.stopPropagation()}
        title="تحديد"
      />
    ),
    className: 'w-12 text-center',
  };
  if (selectionMode) {
    (tableColumns as unknown[]).unshift(selectColumn);
  }

  const stats = {
    total: materials.length,
    sufficient: materials.filter(m => {
      const available = parseFloat(m.currentQuantity) - parseFloat(m.reservedQuantity);
      return available > parseFloat(m.minStock);
    }).length,
    low: materials.filter(m => {
      const available = parseFloat(m.currentQuantity) - parseFloat(m.reservedQuantity);
      return available <= parseFloat(m.minStock) && available > 0;
    }).length,
    outOfStock: materials.filter(m => {
      const available = parseFloat(m.currentQuantity) - parseFloat(m.reservedQuantity);
      return available <= 0;
    }).length,
  };

  const ST = SECTION_STATS['raw-materials'];
  const statCards = [
    { ...ST[0], value: stats.total, icon: <StatIcon def={ST[0]} /> },
    { ...ST[1], value: stats.sufficient, icon: <StatIcon def={ST[1]} /> },
    { ...ST[2], value: stats.low, icon: <StatIcon def={ST[2]} /> },
    { ...ST[3], value: stats.outOfStock, icon: <StatIcon def={ST[3]} /> },
  ];

  const handleDelete = async () => {
    if (!deleteModal.material) return;
    const id = deleteModal.material.id;
    const name = getLocalizedName(deleteModal.material.name);

    try {
      const res = await fetch(`/api/raw-materials/${encodeURIComponent(id)}`, { method: 'DELETE' });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) { toast.error('فشل الحذف', json?.error || 'تعذر حذف المادة.'); return; }
      toast.success('تم الحذف', `تم حذف المادة «${name}» بنجاح.`);
      refresh();
    } catch { toast.error('خطأ في الاتصال', 'تعذر الاتصال بالسيرفر أثناء الحذف.'); }
    setDeleteModal({ open: false });
  };

  const selectedMaterials = selectedIds
    .map((id) => materials.find((m) => m.id === id))
    .filter((m): m is RawMaterial => !!m);

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    const ids = [...selectedIds];
    setBulkDeleteModal(false);

    let deleted = 0, failed = 0;
    for (const id of ids) {
      try {
        const res = await fetch(`/api/raw-materials/${encodeURIComponent(id)}`, { method: 'DELETE' });
        const json = await res.json().catch(() => null);
        if (res.ok && json?.success) deleted++; else failed++;
      } catch { failed++; }
    }
    if (deleted) toast.success('تم الحذف', `تم حذف ${deleted} مادة بنجاح.`);
    if (failed) toast.error('بعض العناصر لم تُحذف', `تعذر حذف ${failed} عنصر.`);
    refresh();
    setSelectedIds([]);
  };

  if (error) return <ErrorState description="تعذّر تحميل الخامات. حاول مرة أخرى." onRetry={refresh} />;

  return (
    <div data-section="raw-materials" style={moduleCssVars('raw-materials')}>
      <InventoryPageTemplate
        title={t('raw_materials.title')}
        subtitle="إدارة المواد الخام والمكونات"
        icon={FlaskConical}
        color={sectionColor}
        colorLight={sectionColorLight}
        search={{ value: searchQuery, onChange: setSearchQuery }}
        searchPlaceholder="بحث: اسم، كود، علمي..."
        filtersOpen={showFilters}
        onToggleFilters={() => setShowFilters(!showFilters)}
        selectAction={
          <BlockRenderer
            id="list-selection-actions"
            slot="select"
            variant="standard"
            selectionMode={selectionMode}
            selectedCount={selectedIds.length}
            color={sectionColor}
            colorLight={sectionColorLight}
            indexBase={0}
            onToggleSelection={() => { setSelectionMode(!selectionMode); setSelectedIds([]); }}
            onBulkDelete={() => setBulkDeleteModal(true)}
            onImport={unavailableImport}
            onExport={handleExport}
          />
        }
        importExport={
          <BlockRenderer
            id="list-selection-actions"
            slot="importExport"
            variant="standard"
            selectionMode={selectionMode}
            selectedCount={selectedIds.length}
            color={sectionColor}
            colorLight={sectionColorLight}
            indexBase={0}
            onToggleSelection={() => { setSelectionMode(!selectionMode); setSelectedIds([]); }}
            onBulkDelete={() => setBulkDeleteModal(true)}
            onImport={unavailableImport}
            onExport={handleExport}
          />
        }
        showStats={showStats}
        stats={
          <>
            {statCards.map((card, index) => (
              <StatCard
                key={card.label}
                label={card.label}
                value={formatNumber(card.value, 0)}
                icon={card.icon}
               
               
                index={index}
              />
            ))}
          </>
        }
        onToggleStats={() => setShowStats(!showStats)}
        filtersCardClassName="card mb-6"
        filters={
          <FilterRow center>
            <Select
              label="التصنيف"
              placeholder="الكل"
              className="flex-1 min-w-[var(--p-px-180)]"
              value={classification}
              onChange={setClassification}
              options={categoryFilterOptions}
            />
            <Select
              label="المورد"
              placeholder="الكل"
              className="flex-1 min-w-[var(--p-px-180)]"
              value={supplier}
              onChange={setSupplier}
              options={[
                { value: '', label: 'الكل' },
                { value: 'شركة الكيماويات المصرية', label: 'شركة الكيماويات المصرية' },
                { value: 'مصنع الزيوت النباتية', label: 'مصنع الزيوت النباتية' },
                { value: 'شركة المواد الكيميائية', label: 'شركة المواد الكيميائية' },
                { value: 'شركة الملح المصرية', label: 'شركة الملح المصرية' },
              ]}
            />
            <Select
              label="حالة المخزون"
              placeholder="الكل"
              className="flex-1 min-w-[var(--p-px-180)]"
              value={stockStatus}
              onChange={setStockStatus}
              options={[
                { value: '', label: 'الكل' },
                { value: 'متوفر', label: 'متوفر' },
                { value: 'مخزون منخفض', label: 'منخفض' },
                { value: 'نفذ المخزون', label: 'نفذ' },
              ]}
            />
            <Select
              label="ترتيب حسب"
              placeholder="الاسم (أ-ي)"
              className="flex-1 min-w-[var(--p-px-170)]"
              value={sortBy}
              onChange={(v) => setSortBy(v || 'name-asc')}
              options={[
                { value: 'name-asc', label: 'الاسم (أ-ي)' },
                { value: 'name-desc', label: 'الاسم (ي-أ)' },
                { value: 'code', label: 'الكود' },
                ...(sectionId === 'detergents' ? [{ value: 'category-code', label: 'التصنيف ثم الكود' }] : []),
                { value: 'category', label: 'التصنيف' },
                { value: 'supplier', label: 'المورد' },
                { value: 'price-asc', label: 'السعر (الأقل أولًا)' },
                { value: 'price-desc', label: 'السعر (الأعلى أولًا)' },
                { value: 'stock-asc', label: 'المخزون (الأقل أولًا)' },
                { value: 'stock-desc', label: 'المخزون (الأعلى أولًا)' },
              ]}
            />
            <div className="flex items-center">
              <Button variant="primary"
                bare
                className="rmv-auto-6"
                
                onClick={() => {
                  setClassification('');
                  setSupplier('');
                  setStockStatus('');
                  setSortBy(sectionId === 'detergents' ? 'category-code' : 'name-asc');
                  setSearchQuery('');
                }}
               style={{ ['--rmv-dyn-1' as string]: sectionColor, ['--rmv-dyn-1' as string]: sectionColor }}>
                إعادة تعيين
              </Button>
            </div>
          </FilterRow>
        }
        titleActions={<ViewModeToggle mode={viewMode} onChange={setViewMode} />}
        primary={t('raw_materials.add_new')}
        primaryHref={`${base}/raw-materials/new`}
        cardClassName="card rm-table-card"
        columns={tableColumns}
        data={pagedMaterials}
        keyExtractor={(item) => item.id}
        isLoading={loading}
        emptyMessage="لا توجد مواد خام"
        emptyIcon={<FlaskConical />}
        pagination={{
          currentPage: visiblePage,
          totalPages,
          onPageChange: setCurrentPage,
        }}
        rowWrapper={({ children, item }) => <TableRowWithHover status={getStatus(item)} onClick={() => setDetailsId(item.id)}>{children}</TableRowWithHover>}
      >
        {viewMode === 'grid' ? (
          <>
            <div className="rmv-card-grid">
              {pagedMaterials.map((m) => {
                const status = getStatus(m);
                const img = m.images && m.images.length ? m.images[0] : '';
                const tone = status === 'متوفر' ? 'ok' : status === 'نفذ المخزون' ? 'out' : 'low';
                return (
                  <article key={m.id} className="rmv-card" {...detailSurface(() => setDetailsId(m.id))}>
                    <div className="rmv-head">
                      <div className="rmv-thumb">{img ? <Img src={img} alt="" /> : <span>{m.emoji || '🧪'}</span>}</div>
                      <div className="rmv-body">
                      <p className="rmv-name" title={getLocalizedName(m.name)}>{getLocalizedName(m.name)}</p>
                      <p className="rmv-code" lang="en" dir="ltr">{formatDigits(m.code)}</p>
                      <div className="rmv-chips">
                        {m.categoryName ? <span className="rmv-chip">{getLocalizedName(m.categoryName)}</span> : null}
                        <span className={`rmv-chip rmv-chip--${tone}`}>{status}</span>
                        </div>
                      </div>
                    </div>
                    <div className="rmv-stats">
                      <div className="rmv-stat">
                        <span className="rmv-stat-label">السعر</span>
                        <strong className="rmv-stat-value rm-measure-cell" lang="en" dir="ltr">
                          <span className="num-text">{formatSmartAmount(parseFloat(m.currentPrice))}</span>
                          <CurrencyBadge variant="text" size="xs" />
                        </strong>
                      </div>
                      <div className="rmv-stat">
                        <span className="rmv-stat-label">المخزون</span>
                        <strong className="rmv-stat-value rm-measure-cell" lang="en" dir="ltr">
                          <span className="num-text">{formatSmartAmount(parseFloat(m.currentQuantity))}</span>
                          <UnitBadge symbol={m.unitSymbol} unitType={m.unitType} size="xs" />
                        </strong>
                      </div>
                    </div>
                    <div className="rmv-card-actions" onClick={(e) => e.stopPropagation()}>
                      
                      <ButtonLink variant="row" href={`${base}/raw-materials/${m.id}/edit`}  title="تعديل">
                        <Edit size={16} /><span>تعديل</span>
                      </ButtonLink>
                      <Button variant="row" bare type="button"  title="حذف" onClick={() => setDeleteModal({ open: true, material: m })}>
                        <Trash2 size={16} /><span>حذف</span>
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
            {totalPages > 1 ? (
              <TablePagination currentPage={visiblePage} totalPages={totalPages} onPageChange={setCurrentPage} />
            ) : null}
          </>
        ) : null}
      </InventoryPageTemplate>

      {/* مودال تأكيد الحذف */}
            <DeleteConfirm
        isOpen={deleteModal.open}
        onCancel={() => setDeleteModal({ open: false })}
        onConfirm={handleDelete}
        title={"تأكيد حذف المادة"}
        headline={`«${getLocalizedName(deleteModal.material?.name ?? '')}»`}
        effect={"سيُلغى تفعيل المادة وتختفي من قائمة المواد النشطة، وتبقى سجلاتها التاريخية."}
        warning={"لا يمكن إلغاء تفعيل مادة مستخدمة في تركيبة."}
      >
        {deleteModal.material && (
          <div
            className="rm-delete-card rmv-auto-7"
            
          >
                <div
                className="w-12 h-12 dsr-chip flex items-center justify-center text-xl overflow-hidden flex-shrink-0 rmv-auto-8"
                
              >
                <Trash2 size={20}   className="rmv-auto-9" />
              </div>
              <div>
                <p  className="rmv-auto-10">{getLocalizedName(deleteModal.material.name)}</p>
                <p className="rm-code-badge rmv-auto-11"  lang="en" dir="ltr">
                  {formatDigits(deleteModal.material.code)}
                  {deleteModal.material.categoryName ? ` • ${getLocalizedName(deleteModal.material.categoryName)}` : ''}
                </p>
              </div>
              <span className="mr-auto rmv-auto-12" >
                <StatusBadge label="سيتم حذفها" tone="red" />
              </span>
          
          </div>
        )}
      </DeleteConfirm>

      {/* مودال تأكيد الحذف الجماعي */}
            <DeleteConfirm
        isOpen={bulkDeleteModal}
        onCancel={() => setBulkDeleteModal(false)}
        onConfirm={handleBulkDelete}
        title={`حذف ${selectedIds.length} مادة`}
        headline={`${selectedIds.length} مادة خام`}
        effect={"سيُلغى تفعيل المواد المحددة التي يسمح النظام بإلغائها؛ تبقى السجلات التاريخية."}
        warning={"قد تفشل بعض العمليات إذا كانت المادة مستخدمة في تركيبة."}
      >
        <div className="rm-delete-card rmv-auto-13" >
            {selectedMaterials.map((m) => (
              <div key={m.id}  className="rmv-auto-14">
                <div className="w-12 h-12 flex items-center justify-center text-2xl flex-shrink-0 rmv-auto-15" >
                  <Trash2 size={20}   className="rmv-auto-9" />
                </div>
                <span  className="rmv-auto-16">
                  {getLocalizedName(m.name)}
                </span>
                <span className="font-mono rmv-auto-17"  lang="en" dir="ltr">{formatDigits(m.code)}</span>
              </div>
            ))}
        
        </div>
      </DeleteConfirm>

      {/* نافذة تفاصيل المادة الخام — كل البيانات بدون صفحة جديدة */}
      <EntityDetailsModal
        open={!!detailsId}
        onClose={() => setDetailsId(null)}
        kind="raw-material"
        id={detailsId}
        sectionId={sectionId}
        initialData={toDetailsData(materials.find((m) => m.id === detailsId))}
      />
    </div>
  );
}
