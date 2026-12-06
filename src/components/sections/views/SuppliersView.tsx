'use client';
import { Img } from '@/design/primitives/Image';
import DeleteConfirm from '@/design/primitives/overlay/DeleteConfirm';

import Modal from '@/design/primitives/overlay/Modal';
import { StatusBadge as StatusBadge } from '@/design/primitives/Badge';
import { currencySymbol, toApiNumber } from '@/lib/display-format';
import Select from '@/design/primitives/field/Select';
import { Textarea, FileInput } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import { BlockRenderer } from '@/design/blocks';
import { useToast } from '@/design/primitives/feedback/Toast';
import { formatCurrency, formatNumber, formatDigits } from '@/lib/utils';
import { downloadBlob } from '@/lib/download-file';
import { cssFontName } from '@/lib/font-stack';
import { useSectionList } from '@/lib/use-section-list';
import { sectionHref } from '@/lib/section-api';
import { SECTIONS } from '@/config/sections';
import { moduleCssVars, MODULE_COLORS } from '@/config/sections';
import type { SectionId } from '@/config/sections';
import ExcelJS from 'exceljs';
import {
  AlertTriangle,
  DollarSign,
  Download,
  Edit,
  Eye,
  Package,
  Plus,
  RotateCcw,
  Truck,
  Upload,
  X,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import React, { useState } from 'react';
import { StatCard as StatCard } from '@/design/primitives/Card';
import ListPageTemplate from '@/components/templates/ListPageTemplate';
import { HeaderActionButton as HeaderActionButton } from '@/design/primitives/Button';
import Stable from '@/design/primitives/StableSpan';
import { MoneyAmount as MoneyAmount } from '@/design/primitives/Text';
import { SupplierCard, SUPPLIER_GRID, SUPPLIER_ICONS, type Supplier } from '@/design/primitives/card/SupplierCard';
import { SECTION_STATS, StatIcon } from '@/config/section-stats';
import DataTable from '@/design/primitives/table/DataTable';
import EmptyState from '@/design/primitives/feedback/EmptyState';
import ViewModeToggle from '@/design/primitives/ViewModeToggle';
import { imageColumn, actionsColumn } from '@/design/primitives/table/viewColumns';
import EntityDetailsModal, { toDetailsData } from '@/design/primitives/overlay/EntityDetailsModal';
import { SUPV_COLORS } from '@/design/supv-palette';
import { CardShell } from '@/design/primitives/Card';
import { usePolicyViewMode } from '@/design/control/usePolicyViewMode';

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

function toNumStr(v: unknown): string | undefined {
  if (v === undefined || v === null || v === '') return undefined;
  const n = parseFloat(String(v).replace(/,/g, '').replace(/[^0-9.\-]/g, ''));
  return isNaN(n) ? undefined : String(n);
}

function normalizeImportRow(row: Record<string, string>) {
  const pick = (...keys: string[]) => {
    for (const k of keys) {
      const v = row[k];
      if (v !== undefined && v !== '') return v;
    }
    return undefined;
  };
  return {
    code: (pick('code', 'الكود') || '').trim(),
    nameAr: pick('nameAr', 'اسم المورد', 'الاسم (عربي)'),
    nameEn: pick('nameEn', 'الاسم بالإنجليزية', 'الاسم (إنجليزي)'),
    contactPerson: pick('contactPerson', 'جهة الاتصال'),
    phone: pick('phone', 'الهاتف'),
    email: pick('email', 'البريد', 'البريد الإلكتروني'),
    address: pick('address', 'العنوان'),
    notes: pick('notes', 'ملاحظات'),
    balance: toNumStr(pick('balance', 'المستحقات')),
    supplierType: pick('supplierType', 'النوع') === 'منتجات' || pick('supplierType', 'النوع') === 'products' ? 'products' : 'raw_materials',
    emoji: pick('emoji', 'الرمز', 'الرمز التعبيري'),
    image: pick('image', 'imageUrl', 'رابط الصورة'),
  };
}

function cleanExcelText(s: unknown): string | undefined {
  if (s === null || s === undefined) return undefined;
  const out = String(s)
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return out ? out : undefined;
}

function truncateLong(s: unknown, max = 800): string | undefined {
  if (s === null || s === undefined) return undefined;
  const str = String(s);
  return str.length > max ? str.slice(0, max) + '…' : str;
}

function formatCellForWidth(cell: { value?: unknown; numFmt?: string }): string {
  const val = cell.value;
  if (typeof val !== 'number') {
    if (val === null || val === undefined) return '';
    return String(val);
  }
  const fmt = cell.numFmt || '';
  const m = fmt.match(/#,##0\.00\s*"([^"]*)"/);
  const lit = m ? m[1] : '';
  const body = toApiNumber(val, 2);
  return lit ? `${body} ${lit}` : body;
}

function autofitColumns(ws: ExcelJS.Worksheet, minWidth = 8, maxWidth = 60) {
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
  ws.getRow(1).eachCell({ includeEmpty: true }, (cell) => {
    consider(Number(cell.col) || 0, String(cell.value ?? ''));
  });
  ws.eachRow({ includeEmpty: false }, (row) => {
    row.eachCell({ includeEmpty: true }, (cell) => {
      consider(Number(cell.col) || 0, formatCellForWidth(cell));
    });
  });
  Object.keys(colWidths).forEach((key) => {
    const col = Number(key);
    ws.getColumn(col).width = Math.min(Math.max(colWidths[col], minWidth), maxWidth);
  });
}

function mapApiSupplier(s: Record<string, unknown>): Supplier {
  return {
    id: String(s.id),
    code: (s.code as string) || '',
    name: ((s.name as { ar?: string })?.ar as string) || 'مورد بدون اسم',
    contactPerson: (s.contactPerson as string) || '—',
    phone: (s.phone as string) || '—',
    email: (s.email as string) || undefined,
    address: (s.address as string) || '—',
    notes: (s.notes as string) || undefined,
    emoji: (s.emoji as string) || '',
    image: Array.isArray(s.images) && typeof s.images[0] === 'string' ? s.images[0] : '',
    supplierType: ((s.supplierType as string) === 'products' ? 'products' : 'raw_materials'),
    materialsCount: Number(s.materialsCount) || 0,
    totalMaterialsValue: Number(s.totalMaterialsValue) || 0,
    balance: parseFloat((s.balance as string) || '0') || 0,
    isActive: (s.isActive as boolean) ?? true,
  };
}

/** هيكل تحميل بطاقات الموردين — نفس شبكة الكارت ونفس نمط هياكل التحميل في البرنامج */
function SupplierSkeletonGrid() {
  return (
    <div className={SUPPLIER_GRID} aria-hidden="true">
      {Array.from({ length: 6 }).map((_, i) => (
        <div className="pkg-skel" key={`sup-skel-${i}`}>
          <div className="pkg-skel-media" />
          <div className="pkg-skel-body">
            <span className="pkg-skel-line w-85" />
            <span className="pkg-skel-line w-40" />
            <span className="pkg-skel-line w-60" />
            <span className="pkg-skel-line" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function SuppliersView({ sectionId }: { sectionId?: SectionId }) {
  const base = sectionId ? sectionHref(sectionId, '') : '';
  const section = sectionId ? SECTIONS[sectionId] : undefined;
  const sc = MODULE_COLORS['suppliers'].main;
  const scl = MODULE_COLORS['suppliers'].light;
  /* light للموردين قريب من الأبيض. لو ده الـ colorLight
     لـStatCard بيطلع شريط أبيض في نص الكارت. بنTint من لون القسم
     نفسه زي هيدر الكارت. */
  const scLight = `color-mix(in srgb, ${sc} 55%, ${SUPV_COLORS.white})`;
  const sectionColor = sc;
  const sectionColorLight = scl;


  const toast = useToast();
  const { data: fetchedSuppliers, loading, usingFallback, refresh } = useSectionList<Record<string, unknown>>('/api/suppliers', sectionId);

  const [localSuppliers, setLocalSuppliers] = useState<Supplier[] | null>(null);
  const suppliers = localSuppliers ?? fetchedSuppliers.map(mapApiSupplier);
  /* الافتراضي من التحكم المركزي (table_grid.defaultViewMode)، واختيار المستخدم يتفوّق عليه. */
  const policyViewMode = usePolicyViewMode('grid');
  const [viewOverride, setViewOverride] = useState<'grid' | 'table' | null>(null);
  const viewMode = viewOverride ?? policyViewMode;
  const setViewMode = setViewOverride;
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [balanceFilter, setBalanceFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [sortBy, setSortBy] = useState('name-asc');
  const [deleteModal, setDeleteModal] = useState<{ open: boolean; supplier?: Supplier }>({ open: false });
  // تحديد متعدد وحذف جماعي
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectionMode, setSelectionMode] = useState(false);
  const [bulkDeleteModal, setBulkDeleteModal] = useState(false);
  const [importModal, setImportModal] = useState(false);
  const [importCsv, setImportCsv] = useState('');
  const [importXlsxRows, setImportXlsxRows] = useState<Record<string, string>[]>([]);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');

  const filteredSuppliers = suppliers.filter((s) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch = !searchQuery || s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q) || s.contactPerson.toLowerCase().includes(q) || s.phone.includes(q);
    const matchesStatus = !statusFilter || (statusFilter === 'active' ? s.isActive : !s.isActive);
    const matchesBalance = !balanceFilter || (balanceFilter === 'has_debt' ? s.balance > 0 : s.balance === 0);
    const matchesType = !typeFilter || s.supplierType === typeFilter;
    return matchesSearch && matchesStatus && matchesBalance && matchesType;
  }).sort((a, b) => {
    switch (sortBy) {
      case 'name-asc': return a.name.localeCompare(b.name, 'ar');
      case 'name-desc': return b.name.localeCompare(a.name, 'ar');
      case 'code-asc': return a.code.localeCompare(b.code);
      case 'code-desc': return b.code.localeCompare(a.code);
      case 'balance-asc': return a.balance - b.balance;
      case 'balance-desc': return b.balance - a.balance;
      case 'type-asc': return a.supplierType.localeCompare(b.supplierType);
      case 'type-desc': return b.supplierType.localeCompare(a.supplierType);
      default: return 0;
    }
  });

  const totalBalance = suppliers.reduce((sum, s) => sum + s.balance, 0);
  const totalMaterialsValue = suppliers.reduce((sum, s) => sum + s.totalMaterialsValue, 0);

  const ST = SECTION_STATS.suppliers;
  const statCards = [
    { ...ST[0], color: sectionColor, colorLight: sectionColorLight, value: formatNumber(suppliers.length, 0), icon: <StatIcon def={ST[0]} /> },
    { ...ST[1], value: formatNumber(suppliers.filter((s) => s.isActive).length, 0), icon: <StatIcon def={ST[1]} /> },
    { ...ST[3], value: <MoneyAmount plain value={totalMaterialsValue} />, icon: <StatIcon def={ST[3]} /> },
    { ...ST[4], value: <MoneyAmount plain value={totalBalance} />, icon: <StatIcon def={ST[4]} /> },
  ];

  const handleExport = async () => {
    const wb = new ExcelJS.Workbook();
    wb.creator = 'BRAVO';
    wb.created = new Date();
    const ws = wb.addWorksheet('الموردون', { views: [{ rightToLeft: true }] });

    ws.columns = [
      { key: 'code', width: 12 },
      { key: 'name', width: 32 },
      { key: 'type', width: 12 },
      { key: 'contact', width: 18 },
      { key: 'phone', width: 16 },
      { key: 'email', width: 26 },
      { key: 'address', width: 28 },
      { key: 'mats', width: 10 },
      { key: 'value', width: 16 },
      { key: 'balance', width: 14 },
      { key: 'status', width: 12 },
    ];

    const header = ws.getRow(1);
    header.values = ['الكود', 'اسم المورد', 'النوع', 'جهة الاتصال', 'الهاتف', 'البريد الإلكتروني', 'العنوان', 'المواد', 'قيمة المواد', 'المستحقات', 'الحالة'];
    header.height = 30;
    header.eachCell((cell) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF475569' } };
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 12 };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
      cell.border = {
        top: { style: 'medium', color: { argb: 'FF334155' } },
        bottom: { style: 'medium', color: { argb: 'FF334155' } },
        left: { style: 'thin', color: { argb: 'FF64748B' } },
        right: { style: 'thin', color: { argb: 'FF64748B' } },
      };
    });

    const typeStyle: Record<string, { bg: string; text: string }> = {
      'مواد خام': { bg: 'FFEFF6FF', text: 'FF1D4ED8' },
      'منتجات': { bg: 'FFF5F3FF', text: 'FF6D28D9' },
    };
    const statusStyle: Record<string, { bg: string; text: string }> = {
      'نشط': { bg: 'FFDCFCE7', text: 'FF15803D' },
      'غير نشط': { bg: 'FFFEE2E2', text: 'FFB91C1C' },
    };

    const thinBorder = {
      top: { style: 'thin' as const, color: { argb: 'FFCBD5E1' } },
      bottom: { style: 'thin' as const, color: { argb: 'FFCBD5E1' } },
      left: { style: 'thin' as const, color: { argb: 'FFCBD5E1' } },
      right: { style: 'thin' as const, color: { argb: 'FFCBD5E1' } },
    };

    filteredSuppliers.forEach((s, i) => {
      const row = ws.addRow({
        code: s.code,
        name: cleanExcelText(s.name),
        type: s.supplierType === 'products' ? 'منتجات' : 'مواد خام',
        contact: s.contactPerson === '—' ? undefined : cleanExcelText(s.contactPerson),
        phone: s.phone === '—' ? undefined : cleanExcelText(s.phone),
        email: s.email ? cleanExcelText(s.email) : undefined,
        address: s.address === '—' ? undefined : cleanExcelText(s.address),
        mats: s.materialsCount,
        value: s.totalMaterialsValue,
        balance: s.balance,
        status: s.isActive ? 'نشط' : 'غير نشط',
      } as Partial<Record<string, unknown>>);
      row.height = 24;

      row.eachCell((cell) => {
        cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
        cell.border = thinBorder;
        cell.font = { size: 11, bold: true, color: { argb: 'FF1E293B' } };
        if (i % 2 === 1) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
        }
      });

      row.getCell('code').font = { size: 11, bold: true, color: { argb: 'FF475569' } };
      row.getCell('name').font = { size: 11, bold: true, color: { argb: 'FF0F172A' } };

      const typeCell = row.getCell('type');
      const ts = typeStyle[row.getCell('type').value as string] || typeStyle['مواد خام'];
      typeCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ts.bg } };
      typeCell.font = { size: 11, bold: true, color: { argb: ts.text } };

      const stCell = row.getCell('status');
      const ss = statusStyle[row.getCell('status').value as string] || statusStyle['نشط'];
      stCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ss.bg } };
      stCell.font = { size: 11, bold: true, color: { argb: ss.text } };

      row.getCell('value').numFmt = `#,##0.00 "${currencySymbol()}"`;
      row.getCell('value').font = { size: 11, bold: true, color: { argb: 'FF92400E' } };

      const balCell = row.getCell('balance');
      balCell.numFmt = `#,##0.00 "${currencySymbol()}"`;
      balCell.font = { size: 11, bold: true, color: { argb: row.getCell('balance').value !== 0 ? 'FFDC2626' : 'FF15803D' } };
    });

    autofitColumns(ws);
    ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: 11 } };

    const bk = wb.addWorksheet('نسخة احتياطية كاملة', { views: [{ rightToLeft: true }] });
    bk.columns = [
      { header: 'الكود', key: 'code', width: 12 },
      { header: 'الاسم (عربي)', key: 'nameAr', width: 30 },
      { header: 'الاسم بالإنجليزية', key: 'nameEn', width: 24 },
      { header: 'النوع', key: 'type', width: 12 },
      { header: 'جهة الاتصال', key: 'contact', width: 20 },
      { header: 'الهاتف', key: 'phone', width: 16 },
      { header: 'البريد', key: 'email', width: 26 },
      { header: 'العنوان', key: 'address', width: 26 },
      { header: 'ملاحظات', key: 'notes', width: 22 },
      { header: 'المستحقات', key: 'balance', width: 14 },
      { header: 'الرمز', key: 'emoji', width: 8 },
      { header: 'رابط الصورة', key: 'image', width: 40 },
    ];
    bk.getRow(1).eachCell((cell) => {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
      cell.border = { bottom: { style: 'medium', color: { argb: 'FF334155' } } };
    });
    bk.getRow(1).height = 26;

    filteredSuppliers.forEach((s, i) => {
      const row = bk.addRow({
        code: s.code,
        nameAr: cleanExcelText(s.name),
        nameEn: undefined,
        type: s.supplierType === 'products' ? 'منتجات' : 'مواد خام',
        contact: s.contactPerson === '—' ? undefined : cleanExcelText(s.contactPerson),
        phone: s.phone === '—' ? undefined : cleanExcelText(s.phone),
        email: s.email ? cleanExcelText(s.email) : undefined,
        address: s.address === '—' ? undefined : cleanExcelText(s.address),
        notes: s.notes ? cleanExcelText(s.notes) : undefined,
        balance: s.balance,
        emoji: cleanExcelText(s.emoji),
        image: truncateLong(s.image),
      });
      row.eachCell((cell) => {
        cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
        cell.border = {
          top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
          bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        };
        cell.font = { size: 11, bold: true, color: { argb: 'FF1E293B' } };
        if (i % 2 === 1) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
        }
      });
      row.getCell('code').font = { size: 11, bold: true, color: { argb: 'FF475569' } };
      row.getCell('nameAr').font = { size: 11, bold: true, color: { argb: 'FF0F172A' } };
    });

    autofitColumns(bk);
    bk.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: 12 } };

    const buf = await wb.xlsx.writeBuffer();
    downloadBlob([buf], `suppliers_${new Date().toISOString().slice(0, 10)}.xlsx`, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    toast.success('تم التصدير', `تم تصدير ${filteredSuppliers.length} مورد بنجاح.`);
  };

  const handleDownloadTemplate = () => {
    const template =
      'code,nameAr,nameEn,supplierType,contactPerson,phone,email,address,notes,balance,emoji,image\r\n' +
      'SUP-010,مورد تجريبي,Supplier Name,raw_materials,أحمد محمود,01012345678,info@example.com,القاهرة,ملاحظات,0,🏭,';
    downloadFile(template, 'suppliers-template.csv', 'text/csv;charset=utf-8');
  };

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

    if (usingFallback) {
      const stamp = Date.now();
      const imported: Supplier[] = normalized.map((r, i) => ({
        id: `imp-${stamp}-${i}`,
        code: r.code || `SUP-${stamp}-${i}`,
        name: r.nameAr || 'مورد مستورد',
        contactPerson: r.contactPerson || '—',
        phone: r.phone || '—',
        email: r.email || undefined,
        address: r.address || '—',
        notes: r.notes || undefined,
        emoji: r.emoji || '🏭',
        image: r.image || '',
        supplierType: r.supplierType === 'products' ? 'products' : 'raw_materials',
        materialsCount: 0,
        totalMaterialsValue: 0,
        balance: r.balance ? parseFloat(r.balance) || 0 : 0,
        isActive: true,
      }));
      setLocalSuppliers((prev) => [...(prev ?? suppliers), ...imported]);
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
      const existingRes = await fetch(`/api/suppliers?section=${encodeURIComponent(sectionId || 'perfumes')}`);
      const existingJson = await existingRes.json().catch(() => null);
      const existingRows = (existingJson?.data || []) as { id: string; code: string }[];
      const existingByCode = new Map(existingRows.map((s) => [s.code, s]));

      let added = 0;
      let updated = 0;
      let failed = 0;
      const importedCodes = new Set<string>();

      for (const r of normalized) {
        const existing = r.code ? existingByCode.get(r.code) : undefined;
        const nameAr = r.nameAr || 'مورد مستورد';
        const payload: Record<string, unknown> = {
          section: sectionId || 'perfumes',
          code: r.code || undefined,
          name: { ar: nameAr, en: r.nameEn || undefined },
          contactPerson: r.contactPerson,
          phone: r.phone,
          email: r.email,
          address: r.address,
          notes: r.notes,
          supplierType: r.supplierType,
          balance: r.balance || '0',
          emoji: r.emoji || undefined,
          image: r.image || undefined,
        };
        try {
          const res = await fetch(existing ? `/api/suppliers/${existing.id}` : '/api/suppliers', {
            method: existing ? 'PUT' : 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          const json = await res.json().catch(() => null);
          if (res.ok && json?.success) {
            if (existing) {
              updated++;
              if (r.code) importedCodes.add(r.code);
            } else {
              added++;
              if (r.code) importedCodes.add(r.code);
            }
          } else {
            failed++;
          }
        } catch {
          failed++;
        }
      }

      let deleted = 0;
      if (importMode === 'replace') {
        const freshRes = await fetch(`/api/suppliers?section=${encodeURIComponent(sectionId || 'perfumes')}`);
        const freshJson = await freshRes.json().catch(() => null);
        const toDelete = ((freshJson?.data || []) as { id: string; code: string }[]).filter(
          (s) => !importedCodes.has(s.code)
        );
        for (const s of toDelete) {
          try {
            const res = await fetch(`/api/suppliers/${s.id}`, { method: 'DELETE' });
            if (res.ok) deleted++;
          } catch {
            /* تجاهل */
          }
        }
      }

      refresh();
      setImportModal(false);
      setImportCsv('');
      setImportXlsxRows([]);

      if (failed > 0) {
        toast.warning(
          'اكتمل الاستيراد مع أخطاء',
          `أُضيف ${added} مورد، وتحدّث ${updated}${importMode === 'replace' ? `، وحُذف ${deleted} غير موجود في الملف` : ''}، وفشل ${failed} صف — تأكد من بياناته وأعد المحاولة.`
        );
      } else {
        toast.success(
          importMode === 'replace' ? 'تم الاسترجاع من نقطة النسخة بنجاح' : 'تم الاستيراد والحفظ بنجاح',
          importMode === 'replace'
            ? `القائمة الآن مطابقة للملف تماماً: ${added} مضاف، ${updated} محدث، ${deleted} محذوف — بالرموز والصور.`
            : `أُضيف ${added} مورد جديد، وتحدّث ${updated} موجود — كل شيء محفوظ في قاعدة البيانات.`
        );
      }
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالسيرفر أثناء الاستيراد. حاول مجدداً.');
    }
  };

  const handleDelete = async () => {
    if (!deleteModal.supplier) return;
    const s = deleteModal.supplier;
    if (!usingFallback) {
      try {
        const res = await fetch(`/api/suppliers/${s.id}`, { method: 'DELETE' });
        const json = await res.json().catch(() => null);
        if (res.ok && json?.success) {
          toast.success('تم الحذف', `تم حذف المورد «${s.name}» بنجاح.`);
          refresh();
        } else {
          toast.error('فشل الحذف', json?.error || 'تعذر حذف المورد.');
          setDeleteModal({ open: false });
          return;
        }
      } catch {
        toast.error('خطأ في الاتصال', 'تعذر الاتصال بالسيرفر أثناء الحذف.');
        setDeleteModal({ open: false });
        return;
      }
    }
    setDeleteModal({ open: false });
  };

  // دوال التحديد المتعدد
  const toggleSelect = (s: Supplier) => {
    setSelectedIds((prev) => (prev.includes(s.id) ? prev.filter((x) => x !== s.id) : [...prev, s.id]));
  };
  const selectAllVisible = () => {
    setSelectedIds((prev) =>
      prev.length === filteredSuppliers.length
        ? []
        : filteredSuppliers.map((s) => s.id)
    );
  };
  const selectedSuppliers = selectedIds
    .map((id) => suppliers.find((s) => s.id === id))
    .filter((s): s is Supplier => !!s);

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    const ids = [...selectedIds];
    setBulkDeleteModal(false);

    if (!usingFallback) {
      let deleted = 0;
      let failed = 0;
      for (const id of ids) {
        try {
          const res = await fetch(`/api/suppliers/${id}`, { method: 'DELETE' });
          if (res.ok) deleted++;
          else failed++;
        } catch {
          failed++;
        }
      }
      if (deleted > 0) toast.success('تم الحذف', `تم حذف ${deleted} مورد بنجاح.`);
      if (failed > 0) toast.error('بعض العناصر لم تُحذف', `تعذر حذف ${failed} مورد.`);
      refresh();
    } else {
      const idSet = new Set(ids);
      setLocalSuppliers(suppliers.filter((s) => !idSet.has(s.id)));
      toast.success('تم الحذف', `تم حذف ${ids.length} مورد من القائمة.`);
    }
    setSelectedIds([]);
  };

  /* أعمدة وضع الجدول — نفس هيكل جدول العبوات والتغليف */
  const supplierColumns = [
    imageColumn<Supplier>({
      src: (s) => s.image,
      alt: (s) => s.name,
      emoji: (s) => s.emoji || '🏭',
      fallback: <Truck size={18} />,
    }),
    { key: 'code', header: 'الكود', align: 'start', render: (s: Supplier) => s.code },
    { key: 'name', header: 'الاسم', align: 'start', render: (s: Supplier) => s.name },
    { key: 'contact', header: 'جهة الاتصال', align: 'start', render: (s: Supplier) => s.contactPerson || '—' },
    { key: 'phone', header: 'الهاتف', render: (s: Supplier) => s.phone || '—' },
    {
      key: 'type',
      header: 'النوع',
      render: (s: Supplier) => (s.supplierType === 'raw_materials' ? 'مواد خام' : 'منتجات'),
    },
    { key: 'materials', header: 'الأصناف', render: (s: Supplier) => formatNumber(s.materialsCount, 0) },
    { key: 'balance', header: 'المستحقات', render: (s: Supplier) => <MoneyAmount plain value={s.balance} /> },
    {
      key: 'status',
      header: 'الحالة',
      render: (s: Supplier) => (
        <StatusBadge label={s.isActive ? 'نشط' : 'غير نشط'} tone={s.isActive ? 'green' : 'neutral'} />
      ),
    },
    actionsColumn<Supplier>((s) => [
      { onClick: () => setDetailsId(s.id), label: 'عرض', icon: <Eye size={14} />, kind: 'view' },
      { href: `${base}/suppliers/${s.id}/edit`, label: 'تعديل', icon: <Edit size={14} />, kind: 'edit' },
    ]),
  ];

  return (
    <div data-section="suppliers" style={moduleCssVars('suppliers')}>
      <ListPageTemplate
        title="الموردون"
        subtitle="إدارة بيانات الموردين والمشتريات"
        icon={Truck}
        color={sc}
        colorLight={scl}
        search={{ value: searchQuery, onChange: setSearchQuery }}
        searchPlaceholder="ابحث عن مورد بالاسم أو الكود أو جهة الاتصال..."
        filtersOpen={showFilters}
        onToggleFilters={() => setShowFilters(!showFilters)}
        selectAction={
          <BlockRenderer
            id="list-selection-actions"
            slot="select"
            variant="with-select-all"
            selectionMode={selectionMode}
            selectedCount={selectedIds.length}
            color={sc}
            colorLight={scl}
            onToggleSelection={() => { setSelectionMode(!selectionMode); setSelectedIds([]); }}
            onBulkDelete={() => setBulkDeleteModal(true)}
            onImport={() => setImportModal(true)}
            onExport={handleExport}
            selectAll={{ label: selectedIds.length === filteredSuppliers.length ? 'إلغاء تحديد الكل' : 'تحديد الكل', icon: 'check-circle', onClick: selectAllVisible }}
          />
        }
        importExport={
          <BlockRenderer
            id="list-selection-actions"
            slot="importExport"
            variant="with-select-all"
            selectionMode={selectionMode}
            selectedCount={selectedIds.length}
            color={sc}
            colorLight={scl}
            onToggleSelection={() => { setSelectionMode(!selectionMode); setSelectedIds([]); }}
            onBulkDelete={() => setBulkDeleteModal(true)}
            onImport={() => setImportModal(true)}
            onExport={handleExport}
            selectAll={{ label: selectedIds.length === filteredSuppliers.length ? 'إلغاء تحديد الكل' : 'تحديد الكل', icon: 'check-circle', onClick: selectAllVisible }}
          />
        }
        showStats={showStats}
        stats={
          <>
            {statCards.map((card, index) => (
              <StatCard key={card.label} label={card.label} value={card.value} icon={card.icon} color={card.color} colorLight={card.colorLight} index={index} />
            ))}
          </>
        }
        onToggleStats={() => setShowStats(!showStats)}
        filtersCardClassName="card mb-6"
        filters={
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Select
              label="الحالة"
              placeholder="الكل"
              className="flex-1 min-w-[var(--p-px-160)]"
              popupClassName="tinted-popup"
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: '', label: 'الكل' },
                { value: 'active', label: 'نشط' },
                { value: 'inactive', label: 'غير نشط' },
              ]}
            />
            <Select
              label="نوع المورد"
              placeholder="الكل"
              className="flex-1 min-w-[var(--p-px-160)]"
              popupClassName="tinted-popup"
              value={typeFilter}
              onChange={setTypeFilter}
              options={[
                { value: '', label: 'الكل' },
                { value: 'raw_materials', label: 'موردين مواد خام' },
                { value: 'products', label: 'موردين منتجات' },
              ]}
            />
            <Select
              label="المستحقات"
              placeholder="الكل"
              className="flex-1 min-w-[var(--p-px-160)]"
              popupClassName="tinted-popup"
              value={balanceFilter}
              onChange={setBalanceFilter}
              options={[
                { value: '', label: 'الكل' },
                { value: 'has_debt', label: 'عليه مستحقات' },
                { value: 'no_debt', label: 'لا مستحقات' },
              ]}
            />
            <Select
              label="ترتيب حسب"
              placeholder="الاسم (أ-ي)"
              className="flex-1 min-w-[var(--p-px-170)]"
              popupClassName="tinted-popup"
              value={sortBy}
              onChange={(v) => setSortBy(v || 'name-asc')}
              options={[
                { value: 'name-asc', label: 'الاسم (أ-ي)' },
                { value: 'name-desc', label: 'الاسم (ي-أ)' },
                { value: 'code-asc', label: 'الكود (تصاعدي)' },
                { value: 'code-desc', label: 'الكود (تنازلي)' },
                { value: 'balance-asc', label: 'المستحقات (تصاعدي)' },
                { value: 'balance-desc', label: 'المستحقات (تنازلي)' },
                { value: 'type-asc', label: 'نوع المورد (أ-ي)' },
                { value: 'type-desc', label: 'نوع المورد (ي-أ)' },
              ]}
            />
            <div className="flex items-center">
              <Button variant="primary" bare className="supv-auto-1" onClick={() => { setSearchQuery(''); setStatusFilter(''); setBalanceFilter(''); setTypeFilter(''); setSortBy('name-asc'); }} style={{ ['--supv-dyn-1' as string]: sc, ['--supv-dyn-1' as string]: sc, ['--supv-dyn-2' as string]: '0 var(--px-4) var(--px-12) -2px var(--sup-slate-600-35)' }}>إعادة تعيين</Button>
            </div>
          </div>
        }
        primary="إضافة مورد"
        primaryHref={`${base}/suppliers/new`}
        titleActions={<ViewModeToggle mode={viewMode} onChange={setViewMode} />}
        columns={supplierColumns}
        data={filteredSuppliers}
        keyExtractor={(item) => item.id}
        isLoading={loading}
        emptyMessage="لا يوجد موردين"
      >
        {viewMode === 'table' ? (
          <CardShell>
            <DataTable
              columns={supplierColumns}
              data={filteredSuppliers}
              keyExtractor={(item) => item.id}
              isLoading={loading}
              emptyMessage="لا يوجد موردين"
              emptyIcon={<Truck size={34} />}
              tableClassName="p-4"
            />
          </CardShell>
        ) : loading ? (
          <SupplierSkeletonGrid />
        ) : filteredSuppliers.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <Truck />
            </div>
            <p className="empty-state-title">لا يوجد موردين</p>
          </div>
        ) : (
          <div className={SUPPLIER_GRID}>
            {filteredSuppliers.map((supplier, index) => (
              <SupplierCard
                key={supplier.id}
                supplier={supplier}
                index={index}
                base={base}
                onDelete={(s) => setDeleteModal({ open: true, supplier: s })}
                onOpen={() => setDetailsId(supplier.id)}
                selected={selectedIds.includes(supplier.id)}
                onToggle={toggleSelect}
                selectionMode={selectionMode}
                sectionColor={sc}
                sectionColorLight={scl}
              />
            ))}
          </div>
        )}
      </ListPageTemplate>

            <DeleteConfirm
        isOpen={deleteModal.open}
        onCancel={() => setDeleteModal({ open: false })}
        onConfirm={handleDelete}
        title={"تأكيد حذف المورد"}
        headline={`«${deleteModal.supplier?.name ?? ''}»`}
        effect={"هيختفي نهائيًا مع كل بياناته المرتبطة به."}
        warning={"الإجراء نهائي ولا يمكن التراجع عنه!"}
      >
        {deleteModal.supplier && (
          <div className="rm-delete-card">
                <div  className="supv-auto-3">
                <div  className="supv-auto-4" style={{ ['--supv-dyn-3' as string]: 'linear-gradient(135deg, var(--sup-red-100), var(--sup-red-200))' }}>🏭</div>
                <div>
                  <p  className="supv-auto-5" style={{ ['--supv-dyn-4' as string]: 'var(--sup-slate-800)' }}>{deleteModal.supplier.name}</p>
                  <p className="font-mono supv-auto-6"  style={{ ['--supv-dyn-5' as string]: 'var(--sup-red-600)' }}>{formatDigits(deleteModal.supplier.code)}</p>
                </div>
              </div>
              <StatusBadge label="سيتم حذفه" tone="red" />
          
          </div>
        )}
      </DeleteConfirm>

      {/* مودال تأكيد الحذف الجماعي */}
            <DeleteConfirm
        isOpen={bulkDeleteModal}
        onCancel={() => setBulkDeleteModal(false)}
        onConfirm={handleBulkDelete}
        title={`حذف ${selectedIds.length} مورد`}
        headline={`${selectedIds.length} مورد`}
        effect={"هؤولاء الموردون سيتم حذفهم نهائيًا."}
        warning={"الإجراء ده ما بيتترجعش."}
      >
        <div className="rm-delete-card supv-auto-7"  style={{ ['--supv-dyn-6' as string]: 'var(--px-1) solid var(--sup-slate-200)' }}>
            {selectedSuppliers.map((s) => (
              <div key={s.id}  className="supv-auto-8" style={{ ['--supv-dyn-7' as string]: 'var(--px-2) dashed var(--sup-slate-300)' }}>
                <div className="w-12 h-12 flex items-center justify-center text-2xl flex-shrink-0 supv-auto-9"  style={{ ['--supv-dyn-8' as string]: 'var(--sup-red-50)', ['--supv-dyn-9' as string]: 'var(--px-1-5) solid var(--sup-red-100)' }}>
                  {s.image ? <Img src={s.image} alt="" className="w-full h-full object-contain supv-auto-10"   /> : (s.emoji || '🏭')}
                </div>
                <span  className="supv-auto-11" style={{ ['--supv-dyn-4' as string]: 'var(--sup-slate-800)' }}>
                  {s.name}
                </span>
                <span className="font-mono supv-auto-12"  lang="en" dir="ltr" style={{ ['--supv-dyn-5' as string]: 'var(--sup-red-600)' }}>{formatDigits(s.code)}</span>
              </div>
            ))}
        
        </div>
      </DeleteConfirm>

      {/* مودال الاستيراد / الاسترداد */}
      <Modal
        isOpen={importModal}
        onClose={() => setImportModal(false)}
        title="استيراد / استرداد الموردين"
  subtitle="اختيار الملف وتأكيد الاستيراد"
        icon={Upload}
        className="form-tinted"
        footer={
          <>
            <HeaderActionButton
              label={importMode === 'replace' ? 'استرجاع من النسخة' : 'استيراد من الملف'}
              icon={<Upload size={20} />}
              color={sc}
              colorLight={scl}
              index={0}
              onClick={handleImport}
            />
            <HeaderActionButton
              label="إلغاء"
              icon={<X size={20} />}
              color={SUPV_COLORS.red600}
              colorLight={SUPV_COLORS.red100}
              index={1}
              onClick={() => setImportModal(false)}
            />
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--text-muted)]">
            الصق بيانات CSV، أو اختر ملفاً من جهازك (CSV أو ملف التصدير xlsx). الموردون الموجودون
            يُحدَّثون في أماكنهم بنفس الرموز والصور، والجديد يُضاف في الآخر.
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
                      const wb = new ExcelJS.Workbook();
                      await wb.xlsx.load(await file.arrayBuffer());
                      const ws = wb.worksheets.find((s) => s.name === 'نسخة احتياطية كاملة') || wb.worksheets[0];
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
                desc: 'يضيف ما هو غير موجود فقط — لا يلمس الموردين الحاليين.',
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
            warning="⚠ تحذير: سيتم حذف كل الموردين غير الموجودين في الملف نهائياً."
            accent={{
              main: sc,
              selectedBg: `${sc}14`,
              selectedShadow: `0 var(--p-px-4) var(--p-px-16) ${sc}2E`,
              iconColor: 'var(--sup-white)',
              warning: 'var(--sup-red-600)',
            }}
          />
          <Textarea
            bare
            rows={10}
            dir="ltr"
            placeholder="code,nameAr,nameEn,supplierType,contactPerson,phone,email,address,notes,balance,emoji,image"
            value={importCsv}
            onChange={setImportCsv}
          />
        </div>
      </Modal>

      {/* نافذة تفاصيل المورد — كل البيانات بدون صفحة جديدة */}
      <EntityDetailsModal
        open={!!detailsId}
        onClose={() => setDetailsId(null)}
        kind="supplier"
        id={detailsId}
        sectionId={sectionId}
        initialData={(() => {
          const supplier = suppliers.find((s) => s.id === detailsId);
          if (!supplier) return undefined;
          /* نفس الرمز اللي الكارت بيعرضه برّة — الكارت بيختار من القائمة حسب ترتيبه،
             فالنافذة لازم تاخد نفس الاختيار بدل رمز ثابت. */
          const index = filteredSuppliers.findIndex((s) => s.id === detailsId);
          const emoji = index >= 0 ? SUPPLIER_ICONS[index % SUPPLIER_ICONS.length] : undefined;
          return { ...toDetailsData(supplier), emoji: emoji || (supplier as { emoji?: string }).emoji || '🏭' };
        })()}
      />
    </div>
  );
}
