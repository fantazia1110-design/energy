'use client';
import { ButtonLink } from '@/design/primitives/Button';
import DeleteConfirm from '@/design/primitives/overlay/DeleteConfirm';

import { InventoryPageTemplate } from '@/components/templates/DomainTemplates';
import { StatusBadge as StatusBadge } from '@/design/primitives/Badge';
import { RMStatusPill } from '@/design/primitives/Badge';
import { currencySymbol, toApiNumber } from '@/lib/display-format';
import Modal from '@/design/primitives/overlay/Modal';
import Select from '@/design/primitives/field/Select';
import { StatCard as StatCard } from '@/design/primitives/Card';
import { HeaderActionButton as HeaderActionButton } from '@/design/primitives/Button';
import { useToast } from '@/design/primitives/feedback/Toast';
import { getLocalizedName, t } from '@/lib/localization';
import { formatCurrency, formatNumber, formatDigits } from '@/lib/utils';
import { downloadBlob } from '@/lib/download-file';
import { useSectionList } from '@/lib/use-section-list';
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
  Download,
  Edit,
  Eye,
  Filter,
  Hash,
  FlaskConical,
  History,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  X,
  XCircle
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import Stable from '@/design/primitives/StableSpan';
import { useSettings } from '@/components/providers/SettingsProvider';
import { SECTION_STATS, StatIcon } from '@/config/section-stats';
import { Textarea, Checkbox, FileInput } from '@/design/primitives/Field';
import EntityDetailsModal, { toDetailsData } from '@/design/primitives/overlay/EntityDetailsModal';
import {
  compareMaterialCodes,
  formatSmartAmount,
  pickMaterialName,
} from './utils';
import { RMV_COLORS } from '@/design/rmv-palette';
import { cssFontName } from '@/lib/font-stack';
import { usePolicyViewMode } from '@/design/control/usePolicyViewMode';
import { Img } from '@/design/primitives/Image';
import { recordOfflineThresholdConflicts } from '@/lib/offline-thresholds';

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
  return <TR data-status={status} className="rm-row rmv-auto-1" onClick={onClick} >{children}</TR>;
}

// أدوات CSV
function csvCell(value: unknown): string {
  const s = String(value ?? '');
  if (/[",\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i++;
        } else inQuotes = false;
      } else cur += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ',') {
      result.push(cur);
      cur = '';
    } else cur += ch;
  }
  result.push(cur);
  return result;
}

function parseCsv(text: string): Record<string, string>[] {
  const lines = text.replace(/\r/g, '').split('\n').filter((l) => l.trim() !== '');
  if (!lines.length) return [];
  const header = splitCsvLine(lines[0]).map((h) => h.trim());
  const rows: Record<string, string>[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = splitCsvLine(lines[i]);
    const obj: Record<string, string> = {};
    header.forEach((h, idx) => {
      obj[h] = (cells[idx] ?? '').trim();
    });
    rows.push(obj);
  }
  return rows;
}

function downloadFile(content: string, filename: string, mime: string) {
  downloadBlob(['\uFEFF' + content], filename, mime);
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

/** تحويل قيمة رقمية قد تحمل نص الوحدة أو فواصل آلاف مثل "1,150.00 كجم" إلى رقم نصي نظيف */
function toNumStr(v: unknown): string | undefined {
  if (v === undefined || v === null || v === '') return undefined;
  const n = parseFloat(String(v).replace(/,/g, '').replace(/[^0-9.\-]/g, ''));
  return isNaN(n) ? undefined : String(n);
}

/**
 * توحيد صف مستورد بغض النظر عن المصدر:
 * نموذج CSV الإنجليزي أو ملف التصدير العربي (xlsx / csv)
 */
function normalizeImportRow(row: Record<string, string>) {
  const pick = (...keys: string[]) => {
    for (const k of keys) {
      const v = row[k];
      if (v !== undefined && v !== '') return v;
    }
    return undefined;
  };
  const nameCell = pick('nameAr', 'اسم المادة', 'الاسم (عربي)') || '';
  const nameLines = nameCell.split('\n').map((s) => s.trim()).filter(Boolean);
  const reserved = toNumStr(pick('reservedQuantity', 'المحجوز', 'الكمية المحجوزة')) ?? '0';
  const available = toNumStr(pick('available', 'المتاح'));
  let total = toNumStr(pick('currentQuantity', 'الكمية الإجمالية', 'الكمية الحالية'));
  if (total === undefined && available !== undefined) {
    total = String(parseFloat(available) + parseFloat(reserved));
  }
  return {
    code: (pick('code', 'الكود') || '').trim(),
    nameAr: nameLines[0],
    scientificName: pick('scientificName') || nameLines[1],
    inciName: pick('inciName'),
    nameEn: pick('nameEn', 'الاسم بالإنجليزية', 'الاسم (إنجليزي)'),
    category: pick('category', 'التصنيف'),
    supplier: pick('supplier', 'المورد'),
    unit: pick('unit', 'وحدة القياس'),
    currentPrice: toNumStr(pick('currentPrice', 'السعر')),
    currentQuantity: total,
    reservedQuantity: reserved,
    minStock: toNumStr(pick('minStock', 'الحد الأدنى')),
  };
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
  const { data: fetchedMaterials, loading, usingFallback, refresh } = useSectionList<Record<string, unknown>>(
    '/api/raw-materials',
    sectionId
  );

  const [localItems, setLocalItems] = useState<RawMaterial[] | null>(null);
  const baseMaterials = useMemo<RawMaterial[]>(() => {
    return fetchedMaterials.map(mapApiMaterial);
  }, [fetchedMaterials]);
  const materials = localItems ?? baseMaterials;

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
  const [importModal, setImportModal] = useState(false);
  const [importCsv, setImportCsv] = useState('');
  const [importXlsxRows, setImportXlsxRows] = useState<Record<string, string>[]>([]);
  // وضع الاسترداد: دمج (إضافة/تحديث فقط) أو استبدال (رجوع لنقطة الملف بالضبط مع حذف الزيادة)
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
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
      .map(([name, value]) => ({ value: name, label: name, color: value.color, firstCode: value.firstCode }))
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

  // تنزيل نموذج CSV جاهز للتعبئة
  const handleDownloadTemplate = () => {
    const template =
      'code,nameAr,scientificName,inciName,category,supplier,unit,currentPrice,currentQuantity,reservedQuantity,minStock\r\n' +
      'RM-010,مادة تجريبية,Scientific Name,INCI,مرطبات,شركة الكيماويات المصرية,كجم,50,100,0,20';
    downloadFile(template, 'raw-materials-template.csv', 'text/csv;charset=utf-8');
  };

  // استيراد المواد من نص CSV أو ملف (csv / xlsx) — يحفظ في قاعدة البيانات فعلياً
  // الموجود (بنفس الكود) يتحدّث في مكانه، والجديد يُضاف، ويبقى كل شيء محفوظاً بعد التنقل
  const handleImport = async () => {
    let rawRows: Record<string, string>[] = [];
    if (importCsv.trim()) {
      rawRows = parseCsv(importCsv);
    } else if (importXlsxRows.length) {
      rawRows = importXlsxRows;
    }
    const normalized = rawRows.map(normalizeImportRow).filter((r) => r.code || r.nameAr);
    if (!normalized.length) {
      toast.warning('لا توجد بيانات للاستيراد', 'تأكد من صيغة CSV أو اختر ملف التصدير (xlsx).');
      return;
    }

    // وضع العرض التجريبي: لا توجد قاعدة بيانات — عرض محلي مؤقت فقط
    if (usingFallback) {
      const stamp = Date.now();
      const imported: RawMaterial[] = normalized.map((r, i) => ({
        id: `imp-${stamp}-${i}`,
        code: r.code || `RM-${stamp}-${i}`,
        name: { ar: r.nameAr || 'مادة مستوردة' },
        scientificName: r.scientificName || undefined,
        inciName: r.inciName || undefined,
        categoryName: r.category ? { ar: r.category } : undefined,
        supplierName: r.supplier ? { ar: r.supplier } : undefined,
        unitSymbol: r.unit || 'وحدة',
        currentPrice: r.currentPrice || '0',
        currentQuantity: r.currentQuantity || '0',
        reservedQuantity: r.reservedQuantity || '0',
        minStock: r.minStock || '0',
        isActive: true,
      }));
      setLocalItems([...(localItems ?? baseMaterials), ...imported]);
      toast.info(
        'وضع العرض التجريبي',
        'قاعدة البيانات غير متصلة — البيانات معروضة مؤقتاً ولن تُحفظ بعد تحديث الصفحة.'
      );
      setImportModal(false);
      setImportCsv('');
      setImportXlsxRows([]);
      return;
    }

    try {
      const q = sectionId ? `?section=${sectionId}` : '';
      const [optsRes, listRes] = await Promise.all([
        fetch(`/api/raw-material-form-options${q}`),
        fetch('/api/raw-materials'),
      ]);
      const optsJson = await optsRes.json().catch(() => null);
      const listJson = await listRes.json().catch(() => null);

      const catMap = new Map<string, string>();
      const supMap = new Map<string, string>();
      const unitMap = new Map<string, string>();
      (optsJson?.data?.categories || []).forEach((c: { id: string; name: string }) => catMap.set(c.name, c.id));
      (optsJson?.data?.suppliers || []).forEach((s: { id: string; name: string }) => supMap.set(s.name, s.id));
      (optsJson?.data?.units || []).forEach((u: { id: string; symbol: string }) => unitMap.set(u.symbol, u.id));

      // ضمان وجود التصنيفات والموردين الواردين في الملف — ينشأ ما هو غير موجود حتى يرجع كل شيء بالظبط
      let catsCreated = 0;
      let supsCreated = 0;
      const missingCategories = [...new Set(normalized.map((r) => r.category).filter((c): c is string => !!c && !catMap.has(c)))];
      for (const catName of missingCategories) {
        try {
          const res = await fetch('/api/categories', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: { ar: catName }, type: 'raw_material', section: sectionId || null }),
          });
          const json = await res.json().catch(() => null);
          if (res.ok && json?.success && json?.data?.id) {
            catMap.set(catName, json.data.id);
            catsCreated++;
          }
        } catch {
          /* التصنيف سيُتخطى لو فشل الإنشاء */
        }
      }
      const missingSuppliers = [...new Set(normalized.map((r) => r.supplier).filter((s): s is string => !!s && !supMap.has(s)))];
      for (const supName of missingSuppliers) {
        try {
          const res = await fetch('/api/suppliers', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: { ar: supName }, section: sectionId || 'perfumes' }),
          });
          const json = await res.json().catch(() => null);
          if (res.ok && json?.success && json?.data?.id) {
            supMap.set(supName, json.data.id);
            supsCreated++;
          }
        } catch {
          /* المورد سيُتخطى لو فشل الإنشاء */
        }
      }
      const createdEntitiesInfo =
        catsCreated + supsCreated > 0
          ? ` — وأنشأت تلقائياً ${[catsCreated > 0 ? `${catsCreated} تصنيف` : '', supsCreated > 0 ? `${supsCreated} مورد` : ''].filter(Boolean).join(' و')}`
          : '';

      const existingRows = (listJson?.data || []) as { id: string; code: string; sortOrder?: number | null }[];
      const existingByCode = new Map<string, { id: string }>(
        existingRows.map((m) => [m.code, m])
      );
      // الترتيب: في وضع الاسترجاع كل صف يأخذ رقمه حسب موضعه في الملف؛
      // وفي الدمج الجديد فقط يتسلسل بعد آخر رقم موجود حتى لا تتقدم القديمة
      let nextOrder = existingRows.reduce((mx, m) => Math.max(mx, m.sortOrder || 0), 0);

      let added = 0;
      let updated = 0;
      let failed = 0;
      const importedCodes = new Set<string>();

      for (const [fileIndex, r] of normalized.entries()) {
        const existing = r.code ? existingByCode.get(r.code) : undefined;
        const sortOrder =
          importMode === 'replace'
            ? fileIndex + 1
            : !existing
              ? ++nextOrder
              : undefined;
        const payload = {
          section: sectionId || 'perfumes',
          code: r.code || undefined,
          name: { ar: r.nameAr || 'مادة مستوردة', en: r.nameEn || undefined },
          scientificName: r.scientificName || undefined,
          inciName: r.inciName || undefined,
          categoryId: (r.category && catMap.get(r.category)) || undefined,
          supplierId: (r.supplier && supMap.get(r.supplier)) || undefined,
          unitId: (r.unit && unitMap.get(r.unit)) || undefined,
          currentPrice: r.currentPrice || '0',
          currentQuantity: r.currentQuantity || '0',
          reservedQuantity: r.reservedQuantity || '0',
          minStock: r.minStock || '0',
          sortOrder,
        };
        try {
          const res = await fetch(existing ? `/api/raw-materials/${existing.id}` : '/api/raw-materials', {
            method: existing ? 'PUT' : 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          const json = await res.json().catch(() => null);
          if (res.ok && json?.success) {
            if (existing) updated++;
            else added++;
            if (payload.code) importedCodes.add(payload.code);
          } else {
            failed++;
          }
        } catch {
          failed++;
        }
      }

      // وضع الاسترداد الكامل: حذف أي مادة خام غير موجودة في الملف (رجوع لنقطة النسخة بالضبط)
      let deleted = 0;
      if (importMode === 'replace') {
        const freshListRes = await fetch(`/api/raw-materials?section=${encodeURIComponent(sectionId || 'perfumes')}`);
        const freshListJson = await freshListRes.json().catch(() => null);
        const toDelete = ((freshListJson?.data || []) as { id: string; code: string }[]).filter(
          (m) => !importedCodes.has(m.code)
        );
        for (const m of toDelete) {
          try {
            const res = await fetch(`/api/raw-materials/${m.id}`, { method: 'DELETE' });
            if (res.ok) deleted++;
          } catch {
            /* تجاهل */
          }
        }
      }

      setLocalItems(null);
      refresh();
      setImportModal(false);
      setImportCsv('');
      setImportXlsxRows([]);

      if (failed > 0) {
        toast.warning(
          'اكتمل الاسترداد مع أخطاء',
          `أُضيفت ${added} مادة، وتحدّثت ${updated}${importMode === 'replace' ? `، وحُذفت ${deleted} غير موجودة في الملف` : ''}، وفشل ${failed} صف — تأكد من بياناته وأعد المحاولة.${createdEntitiesInfo}`
        );
      } else {
        toast.success(
          importMode === 'replace' ? 'تم الاسترجاع من نقطة النسخة بنجاح' : 'تم الاستيراد والحفظ بنجاح',
          importMode === 'replace'
            ? `القائمة الآن مطابقة للملف تماماً: ${added} مضافة، ${updated} محدثة، ${deleted} محذوفة — بالتصنيفات${createdEntitiesInfo}.`
            : `أُضيفت ${added} مادة جديدة، وتحدّثت ${updated} مادة موجودة — كل شيء محفوظ في قاعدة البيانات${createdEntitiesInfo}.`
        );
      }
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالسيرفر أثناء الاستيراد. حاول مجدداً.');
    }
  };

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
            onClick={(e) => {
              if (usingFallback) {
                e.preventDefault();
                toast.warning(
                  'وضع العرض التجريبي',
                  'قاعدة البيانات غير متصلة حالياً — التعديل متاح فقط على البيانات الحقيقية. حدّث الصفحة وحاول مجدداً.'
                );
              }
            }}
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

    // حذف حقيقي عبر API عند توفر قاعدة البيانات، وإلا حذف محلي من العرض التجريبي
    if (!usingFallback) {
      try {
        const res = await fetch(`/api/raw-materials/${id}`, { method: 'DELETE' });
        const json = await res.json().catch(() => null);
        if (res.ok && json?.success) {
          toast.success('تم الحذف', `تم حذف المادة «${name}» بنجاح.`);
        } else {
          toast.error('فشل الحذف', json?.error || 'تعذر حذف المادة. قد تكون مستخدمة في تركيبات.');
          setDeleteModal({ open: false });
          return;
        }
        refresh();
      } catch {
        toast.error('خطأ في الاتصال', 'تعذر الاتصال بالسيرفر أثناء الحذف.');
        setDeleteModal({ open: false });
        return;
      }
    } else {
      setLocalItems(materials.filter((m) => m.id !== id));
      toast.success('تم الحذف', `تم حذف المادة «${name}» من القائمة.`);
    }
    setDeleteModal({ open: false });
  };

  const selectedMaterials = selectedIds
    .map((id) => materials.find((m) => m.id === id))
    .filter((m): m is RawMaterial => !!m);

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    const ids = [...selectedIds];
    setBulkDeleteModal(false);

    if (!usingFallback) {
      let deleted = 0;
      let failed = 0;
      for (const id of ids) {
        try {
          const res = await fetch(`/api/raw-materials/${id}`, { method: 'DELETE' });
          if (res.ok) deleted++;
          else failed++;
        } catch {
          failed++;
        }
      }
      if (deleted > 0) toast.success('تم الحذف', `تم حذف ${deleted} مادة بنجاح.`);
      if (failed > 0) toast.error('بعض العناصر لم تُحذف', `تعذر حذف ${failed} عنصر (ربما مستخدمة في تركيبات).`);
      refresh();
    } else {
      const idSet = new Set(ids);
      setLocalItems(materials.filter((m) => !idSet.has(m.id)));
      toast.success('تم الحذف', `تم حذف ${ids.length} مادة من القائمة.`);
    }
    setSelectedIds([]);
  };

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
            onImport={() => setImportModal(true)}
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
            onImport={() => setImportModal(true)}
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
                color={card.color}
                colorLight={card.colorLight}
                index={index}
              />
            ))}
          </>
        }
        onToggleStats={() => setShowStats(!showStats)}
        filtersCardClassName="card mb-6"
        filters={
          <div className="flex flex-wrap items-center justify-center gap-4">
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
          </div>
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
                  <article key={m.id} className="rmv-card" onClick={() => setDetailsId(m.id)}>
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
                        <strong className="rmv-stat-value" lang="en" dir="ltr">
                          {formatSmartAmount(parseFloat(m.currentPrice))} <CurrencyBadge variant="text" size="xs" />
                        </strong>
                      </div>
                      <div className="rmv-stat">
                        <span className="rmv-stat-label">المخزون</span>
                        <strong className="rmv-stat-value" lang="en" dir="ltr">
                          {formatSmartAmount(parseFloat(m.currentQuantity))} <UnitBadge symbol={m.unitSymbol} unitType={m.unitType} size="xs" />
                        </strong>
                      </div>
                    </div>
                    <div className="rmv-card-actions" onClick={(e) => e.stopPropagation()}>
                      <ButtonLink variant="row" href={`${base}/raw-materials/${m.id}`}  title="عرض">
                        <Eye size={16} /><span>عرض</span>
                      </ButtonLink>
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
        effect={"هيختفي نهائيًا مع كل بياناته وأسعاره من النظام."}
        warning={"الإجراء نهائي ولا يمكن التراجع عنه!"}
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
        effect={"هذه المواد المحددة سيتم حذفها نهائيًا."}
        warning={"الإجراء ده ما بيتترجعش."}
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

      {/* مودال الاستيراد */}
      <Modal
        isOpen={importModal}
        onClose={() => setImportModal(false)}
        title="استيراد / استرداد المواد الخام"
  subtitle="اختيار الملف وتأكيد الاستيراد"
        icon={Upload}
        className="form-tinted"
        footer={
          <>
            <HeaderActionButton
              label={importMode === 'replace' ? 'استرجاع من النسخة' : 'استيراد من الملف'}
              icon={<Upload size={20} />}
              color={sectionColor}
              colorLight={sectionColorLight}
              index={0}
              onClick={handleImport}
            />
            <HeaderActionButton
              label="إلغاء"
              icon={<X size={20} />}
              color={RMV_COLORS.red600}
              colorLight={RMV_COLORS.red100}
              index={1}
              onClick={() => setImportModal(false)}
            />
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--text-muted)]">
            الصق بيانات CSV، أو اختر ملفاً من جهازك (CSV أو ملف التصدير xlsx). المواد الموجودة
            تُحدَّث في أماكنها بنفس الترتيب بالظبط، والجديد يُضاف في الآخر.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" bare onClick={handleDownloadTemplate}>
              <Download size={16} />
              تنزيل نموذج CSV
            </Button>
            <label className="btn btn-outline cursor-pointer">
              <Upload size={16} />
              اختيار ملف
              <FileInput
                accept=".csv,.xlsx,text/csv"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  if (/\.xlsx$/i.test(file.name)) {
                    try {
                      const { Workbook } = await import('exceljs');
                      const wb = new Workbook();
                      await wb.xlsx.load(await file.arrayBuffer());
                      // نفضّل ورقة النسخة الاحتياطية الكاملة لأنها تحمل كل الحقول (التصنيفات)
                      const ws =
                        wb.worksheets.find((s) => s.name === 'نسخة احتياطية كاملة') || wb.worksheets[0];
                      const headers: string[] = [];
                      ws.getRow(1).eachCell((cell, col) => {
                        headers[col] = String(cell.value ?? '').trim();
                      });
                      const rows: Record<string, string>[] = [];
                      ws.eachRow((row, rn) => {
                        if (rn === 1) return;
                        const obj: Record<string, string> = {};
                        headers.forEach((h, col) => {
                          if (h) obj[h] = String(row.getCell(col).value ?? '').trim();
                        });
                        if (Object.values(obj).some((v) => v !== '')) rows.push(obj);
                      });
                      setImportXlsxRows(rows);
                      setImportCsv('');
                    } catch {
                      toast.error('تعذر قراءة الملف', 'تأكد أنه ملف xlsx صالح وحاول مجدداً.');
                    }
                  } else {
                    const reader = new FileReader();
                    reader.onload = () => {
                      setImportCsv(String(reader.result || ''));
                      setImportXlsxRows([]);
                    };
                    reader.readAsText(file, 'utf-8');
                  }
                  e.target.value = '';
                }}
              />
            </label>
          </div>
          {!importCsv && importXlsxRows.length > 0 && (
            <p className="text-sm font-bold text-[color:var(--c-green-600)]">
              تم قراءة {importXlsxRows.length} صف من ملف الإكسل — اضغط «استيراد من الملف» لإتمام العملية.
            </p>
          )}
          {/* اختيار طريقة الاسترداد — كتلة مرجعية واحدة (المواد الخام والموردون) */}
          <BlockRenderer
            id="restore-choice"
            options={[
              {
                id: 'merge',
                icon: <Plus size={20} />,
                title: 'إضافة على الموجود',
                desc: 'يضيف ما هو غير موجود فقط — لا يلمس المواد الحالية.',
              },
              {
                id: 'replace',
                icon: <RotateCcw size={20} />,
                title: 'استرجاع من نقطة النسخة',
                desc: 'يعيد القائمة بنفس ترتيب الملف وأرقامه بالضبط ويحذف أي زيادة عنه.',
              },
            ]}
            value={importMode}
            onChange={(id) => setImportMode(id as 'merge' | 'replace')}
            warning="⚠ تحذير: سيتم حذف كل المواد الخام غير الموجودة في الملف نهائياً."
            accent={{
              main: 'var(--rmv-blue-500)',
              selectedBg: 'var(--rmv-blue-500-08)',
              selectedShadow: '0 var(--p-px-4) var(--p-px-16) var(--rmv-blue-500-18)',
              iconColor: 'var(--rmv-white)',
              warning: 'var(--rmv-red-600)',
            }}
          />
          <Textarea
            bare
            rows={10}
            dir="ltr"
            placeholder="code,nameAr,scientificName,inciName,category,supplier,unit,currentPrice,currentQuantity,reservedQuantity,minStock"
            value={importCsv}
            onChange={setImportCsv}
          />
        </div>
      </Modal>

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
