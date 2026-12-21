'use client';
import { Field } from '@/design/system';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { History, Search } from 'lucide-react';
import { formatDateTime } from '@/lib/display-format';
import { moduleCssVars } from '@/config/sections';
import Select from '@/design/primitives/field/Select';
import DateTimePicker from '@/design/primitives/field/DateTimePicker';
import { TablePagination } from '@/design/primitives/Pagination';
import { Table, THead, TBody, TR, TH, TD } from '@/design/primitives/Table';
import { CardShell } from '@/design/primitives/Card';

interface AuditRow {
  id: string;
  userId: string | null;
  userName: string | { ar?: string; en?: string } | null;
  action: string;
  entityType: string;
  entityId: string | null;
  oldData: unknown;
  newData: unknown;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const ACTION_LABELS: Record<string, string> = {
  create: 'إنشاء',
  update: 'تعديل',
  delete: 'حذف',
  archive: 'أرشفة',
  approve: 'اعتماد',
  cancel: 'إلغاء',
  complete: 'إكمال',
  start: 'بدء',
  post: 'ترحيل',
  transfer: 'تحويل',
  pay: 'دفع',
  receive: 'استلام',
  sell: 'بيع',
  return: 'مرتجع',
  login: 'دخول',
  logout: 'خروج',
};

const ENTITY_LABELS: Record<string, string> = {
  raw_material: 'مادة خام',
  packaging: 'صنف تعبئة',
  formula: 'تركيبة',
  production_batch: 'أمر تصنيع',
  invoice: 'فاتورة',
  sales_return: 'مرتجع بيع',
  warehouse: 'مستودع',
  warehouse_stock: 'رصيد مستودع',
  stock_transfer: 'تحويل مخزني',
  stocktake: 'جرد',
  purchase_order: 'أمر شراء',
  goods_receipt: 'إذن استلام',
  supplier_payment: 'دفعة مورد',
  user: 'مستخدم',
};

export default function AuditLogsView() {
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 50, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [entityType, setEntityType] = useState('');
  const [action, setAction] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (entityType) params.set('entityType', entityType);
      if (action) params.set('action', action);
      if (from) params.set('from', from);
      if (to) params.set('to', to);
      params.set('page', String(page));
      params.set('limit', '50');

      const res = await fetch(`/api/audit-logs?${params.toString()}`);
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.error || 'تعذّر جلب سجل التدقيق');
      }
      setRows(Array.isArray(json.data) ? json.data : []);
      if (json.pagination) setPagination(json.pagination);
    } catch (e) {
      setRows([]);
      setError(e instanceof Error ? e.message : 'تعذّر جلب سجل التدقيق');
    } finally {
      setLoading(false);
    }
  }, [entityType, action, from, to, page]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(id);
  }, [load]);

  const entityOptions = useMemo(
    () => Object.entries(ENTITY_LABELS).map(([value, label]) => ({ value, label })),
    []
  );
  const actionOptions = useMemo(
    () => Object.entries(ACTION_LABELS).map(([value, label]) => ({ value, label })),
    []
  );

  const formatDate = (value: string) => formatDateTime(value);

  // أسماء المستخدمين تُخزَّن أحيانًا ككائن مترجم {ar, en} — لا يُرسل كائن إلى React كطفل.
  const displayUser = (row: AuditRow) => {
    const name = row.userName;
    if (typeof name === 'string' && name.trim()) return name;
    if (name && typeof name === 'object') {
      const localized = name.ar?.trim() || name.en?.trim();
      if (localized) return localized;
    }
    return row.userId ? row.userId.slice(0, 8) : 'النظام';
  };

  const summarize = (row: AuditRow) => {
    const data = row.newData ?? row.oldData;
    if (!data || typeof data !== 'object') return '—';
    const entries = Object.entries(data as Record<string, unknown>)
      .filter(([, v]) => v !== null && v !== undefined && v !== '')
      .slice(0, 3)
      .map(([k, v]) => {
        const text = v && typeof v === 'object' ? JSON.stringify(v) : String(v);
        return `${k}: ${text.length > 70 ? `${text.slice(0, 70)}…` : text}`;
      });
    return entries.length ? entries.join(' • ') : '—';
  };

  return (
    <div data-section="settings" className="form-tinted" style={moduleCssVars('settings')}>
      <CardShell>
        <div className="card-header form-card-head flex items-center justify-between gap-4">
          <div className="form-card-head-text flex items-center gap-3 min-w-0">
            <div className="form-card-head-icon"><History size={20} strokeWidth={2.3} className="text-[color:var(--sys-surface)]" /></div>
            <div className="min-w-0">
              <h2 className="form-card-head-title break-words leading-snug">سجل التدقيق</h2>
              <p className="form-card-head-sub break-words leading-relaxed">سجل عمليات النظام وتغييرات البيانات</p>
            </div>
          </div>
        </div>

        <div className="card-body space-y-4">
          <div className="form-grid-2">
            <Field label="نوع الكيان">
              <Select
                value={entityType}
                onChange={(value) => { setPage(1); setEntityType(value); }}
                options={[{ value: '', label: 'الكل' }, ...entityOptions]}
                placeholder="الكل"
              />
            </Field>
            <Field label="العملية">
              <Select
                value={action}
                onChange={(value) => { setPage(1); setAction(value); }}
                options={[{ value: '', label: 'الكل' }, ...actionOptions]}
                placeholder="الكل"
              />
            </Field>
            <Field label="من تاريخ">
              <DateTimePicker value={from} onChange={(v) => { setPage(1); setFrom(v); }} ariaLabel="من تاريخ" />
            </Field>
            <Field label="إلى تاريخ">
              <DateTimePicker value={to} onChange={(v) => { setPage(1); setTo(v); }} ariaLabel="إلى تاريخ" />
            </Field>
          </div>

          {loading && (
            <p className="text-sm text-[var(--text-secondary)] py-6 text-center">جارٍ التحميل…</p>
          )}

          {!loading && error && (
            <div className="text-center py-8">
              <Search size={32} className="mx-auto text-[var(--text-muted)] mb-3" />
              <p className="text-sm font-bold alv-auto-1" >{error}</p>
            </div>
          )}

          {!loading && !error && rows.length === 0 && (
            <div className="text-center py-8">
              <History size={32} className="mx-auto text-[var(--text-muted)] mb-3" />
              <p className="text-sm text-[var(--text-secondary)]">لا توجد عمليات مسجّلة مطابقة للفلترة.</p>
            </div>
          )}

          {!loading && !error && rows.length > 0 && (
            <div className="overflow-x-auto">
              <Table className="data-table w-full text-sm">
                <THead>
                  <TR>
                    <TH>التاريخ</TH>
                    <TH>العملية</TH>
                    <TH>الكيان</TH>
                    <TH>المستخدم</TH>
                    <TH>التفاصيل</TH>
                    <TH>IP</TH>
                  </TR>
                </THead>
                <TBody>
                  {rows.map((row) => (
                    <TR key={row.id}>
                      <TD className="whitespace-nowrap">{formatDate(row.createdAt)}</TD>
                      <TD>
                        <span className="badge">{ACTION_LABELS[row.action] || row.action}</span>
                      </TD>
                      <TD>{ENTITY_LABELS[row.entityType] || row.entityType}</TD>
                      <TD>{displayUser(row)}</TD>
                      <TD className="max-w-[var(--p-px-320)] break-words" title={summarize(row)}>{summarize(row)}</TD>
                      <TD className="whitespace-nowrap text-xs" dir="ltr">{row.ipAddress || '—'}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </div>
          )}
        </div>

        {!loading && !error ? (
          <TablePagination
            currentPage={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={setPage}
          />
        ) : null}
      </CardShell>
    </div>
  );
}
