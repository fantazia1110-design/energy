'use client';
import { useEffect, useState } from 'react';
import { loadSectionTrade, type TradeTab } from '@/lib/section-trade-loader.mjs';
import type { SectionId } from '@/config/sections';
import { Button } from '@/design/primitives/Button';
import { MoneyAmount } from '@/design/primitives/Text';
import { StatusBadge } from '@/design/primitives/Badge';
import { Table, THead, TBody, TR, TH, TD } from '@/design/primitives/Table';
import { FileText, Users } from 'lucide-react';
import { AddButton, SectionTableCard, TableRowWithHover } from './SectionPage.parts';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

const statusNames: Record<string, string> = { draft: 'مسودة', confirmed: 'مؤكد', paid: 'مدفوع', partially_paid: 'مدفوع جزئياً', cancelled: 'ملغى' };
const text = (value: unknown) => typeof value === 'string' && value.trim() ? value : '—';
const name = (value: unknown) => {
  if (typeof value === 'string') return text(value);
  if (value && typeof value === 'object' && 'ar' in value) return text((value as { ar?: unknown }).ar);
  return '—';
};
const date = (value: unknown) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : '—';
const amount = (value: unknown) => value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value))
  ? <MoneyAmount plain value={Number(value)} /> : '—';

export default function SectionTradeTab({ sectionId, sectionName, color, colorLight, tab }: {
  sectionId: SectionId; sectionName: string; color: string; colorLight: string; tab: TradeTab;
}) {
  const router = useRouter();
  const [result, setResult] = useState<Awaited<ReturnType<typeof loadSectionTrade>> | null>(null);
  const [page, setPage] = useState(1);
  const rows = result?.rows ?? null;
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      setResult(null); setError(false);
      const data = await loadSectionTrade(sectionId, tab, { signal: controller.signal, page });
      if (!controller.signal.aborted) setResult(data);
    })().catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [sectionId, tab, page, attempt]);
  const isCustomers = tab === 'customers';
  const base = `/${sectionId}`;
  const heading = isCustomers ? 'العملاء' : tab === 'sales' ? 'المبيعات والفواتير' : 'الفواتير';
  return <SectionTableCard title={`${heading} - ${sectionName}`} subtitle={result ? `الصفحة ${page} من ${Math.max(1, result.totalPages)} • إجمالي ${result.total} سجلًا` : "جاري تجهيز قائمة السجلات"}
    icon={isCustomers ? Users : FileText} sectionId={sectionId} color={color}
    actions={<div className="flex flex-wrap items-center gap-3"><Link className="underline font-bold" href={isCustomers ? `${base}/customers` : `${base}/invoices`}>عرض القائمة الكاملة</Link><AddButton label={isCustomers ? 'عميل جديد' : 'فاتورة جديدة'} color={color} colorLight={colorLight}
      href={isCustomers ? `${base}/customers/new` : `${base}/invoices/new`} /></div>}>
    {error ? <div role="alert"><p>تعذّر تحميل البيانات. حاول مرة أخرى.</p><Button type="button" onClick={() => setAttempt((x) => x + 1)}>إعادة المحاولة</Button></div>
      : rows === null ? <p role="status">جاري تحميل البيانات…</p>
      : rows.length === 0 ? <p>{page > 1 ? 'لا توجد سجلات في هذه الصفحة؛ ربما تغيّرت البيانات. ارجع للصفحة السابقة.' : 'لا توجد سجلات في هذا القسم حتى الآن.'}</p>
      : isCustomers ? <Table className="table"><THead><TR><TH>العميل</TH><TH>الهاتف</TH><TH>البريد</TH><TH>المشتريات المسجلة</TH><TH>الرصيد</TH><TH>الحالة</TH></TR></THead>
        <TBody>{rows.map((row) => <TableRowWithHover key={row.id} color={color} onOpen={() => router.push(`${base}/customers/${encodeURIComponent(row.id)}`)}>
          <TD>{name(row.name)}</TD><TD>{text(row.phone)}</TD><TD>{text(row.email)}</TD><TD>{amount(row.totalPurchases)}</TD><TD>{amount(row.balance)}</TD><TD><StatusBadge status={row.isActive === true ? 'نشط' : row.isActive === false ? 'غير نشط' : 'غير محدد'} /></TD>
        </TableRowWithHover>)}</TBody></Table>
      : <Table className="table"><THead><TR><TH>الفاتورة</TH><TH>العميل</TH><TH>الإجمالي</TH><TH>المدفوع</TH><TH>المتبقي</TH><TH>الحالة</TH><TH>التاريخ</TH></TR></THead>
        <TBody>{rows.map((row) => <TableRowWithHover key={row.id} color={color} onOpen={() => router.push(`${base}/invoices/${encodeURIComponent(row.id)}`)}>
          <TD>{text(row.invoiceNumber)}</TD><TD>{name(row.customerName)}</TD><TD>{amount(row.total)}</TD><TD>{amount(row.paidAmount)}</TD><TD>{amount(row.remainingAmount)}</TD><TD><StatusBadge status={statusNames[row.status] || text(row.status)} /></TD><TD>{date(row.invoiceDate)}</TD>
        </TableRowWithHover>)}</TBody></Table>}
    {result && (result.totalPages > 1 || page > 1) && <nav aria-label="صفحات السجلات" className="flex flex-wrap items-center gap-3">
      <Button type="button" onClick={() => setPage(p => Math.max(1, Math.min(p - 1, result.totalPages || 1)))} disabled={page <= 1}>السابق</Button>
      <span>صفحة {page} من {Math.max(1, result.totalPages)}</span>
      <Button type="button" onClick={() => setPage(p => Math.min(result.totalPages, p + 1))} disabled={page >= result.totalPages}>التالي</Button>
    </nav>}
  </SectionTableCard>;
}
