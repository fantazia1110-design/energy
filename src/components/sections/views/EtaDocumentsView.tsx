'use client';

/**
 * الفاتورة الإلكترونية ETA — واجهة مركزية واحدة (قائمة/حالة/تحقق/معاينة).
 *
 * هذه المرحلة محلية فقط: بناء مستند ETA من فاتورة قائمة والتحقق منه
 * ومعاينته وحفظ حالته (مسودة/جاهز). لا إرسال لمصلحة الضرائب ولا توقيع
 * إلكتروني ولا أي بيانات اعتماد هنا — الإرسال مرحلة لاحقة بعد توفّر
 * بيانات الاعتماد، لذلك لا يوجد في الشاشة أي حقل سرّي أو زر إرسال.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  Building2,
  Eye,
  FileCheck2,
  Hash,
  ListOrdered,
  RefreshCw,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import PageHeader from '@/components/shell/PageHeader';
import { FormCard } from '@/design/primitives/Card';
import { Field } from '@/design/primitives/field/Field';
import FieldIcon from '@/design/primitives/field/FieldIcon';
import Select from '@/design/primitives/field/Select';
import { TextField } from '@/design/primitives/Field';
import { Button, HeaderActionButton } from '@/design/primitives/Button';
import { DataTable } from '@/design/primitives/Table';
import { StatusBadge } from '@/design/primitives/Badge';
import { MoneyAmount } from '@/design/primitives/Text';
import { useToast } from '@/design/primitives/feedback/Toast';
import { getLocalizedName } from '@/lib/localization';
import { formatDate, formatNumber } from '@/lib/utils';
import { moduleCssVars, MODULE_COLORS } from '@/config/sections';
import type { SectionId } from '@/config/sections';

const SC = MODULE_COLORS.invoices.main;
const SC_LIGHT = MODULE_COLORS.invoices.light;

interface EtaIssue {
  path: string;
  code: string;
  message: string;
}

interface EtaDocumentRow {
  id: string;
  invoiceId: string | null;
  documentType: string;
  documentTypeVersion: string;
  internalId: string;
  status: string;
  issuerTaxId: string | null;
  receiverTaxId: string | null;
  payload: Record<string, unknown>;
  validationErrors: EtaIssue[];
  validationWarnings: EtaIssue[];
  totalAmount: string | null;
  etaUuid: string | null;
  submittedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

interface InvoiceOption {
  id: string;
  invoiceNumber: string;
  customerName?: { ar: string; en?: string; fr?: string } | string | null;
  total?: string | null;
  status?: string | null;
}

const STATUS_LABELS: Record<string, { label: string; tone: 'neutral' | 'green' | 'blue' | 'amber' | 'red' }> = {
  draft: { label: 'مسودة — ناقص', tone: 'amber' },
  ready: { label: 'جاهز — لم يُرسل', tone: 'green' },
  submitted: { label: 'مُرسل', tone: 'blue' },
  accepted: { label: 'مقبول', tone: 'green' },
  rejected: { label: 'مرفوض', tone: 'red' },
};

const TYPE_LABELS: Record<string, string> = {
  I: 'فاتورة',
  C: 'إشعار دائن',
  D: 'إشعار مدين',
};

function statusBadge(status: string) {
  const meta = STATUS_LABELS[status] ?? { label: status, tone: 'neutral' as const };
  return <StatusBadge label={meta.label} tone={meta.tone} />;
}

function partyName(payload: Record<string, unknown>, key: 'issuer' | 'receiver'): string {
  const party = payload?.[key] as { name?: string } | undefined;
  return party?.name?.trim() || '—';
}

function IssueList({ title, issues, tone }: { title: string; issues: EtaIssue[]; tone: 'red' | 'amber' }) {
  if (!issues.length) return null;
  return (
    <div className="w-full">
      <p className="text-center font-extrabold">
        <StatusBadge label={`${title} (${formatNumber(issues.length)})`} tone={tone} />
      </p>
      <ul className="mt-2 space-y-1">
        {issues.map((issue, i) => (
          <li key={`${issue.path}-${issue.code}-${i}`} className="text-center text-sm font-bold">
            {issue.message}
            <span dir="ltr" className="block text-xs font-semibold opacity-70">{issue.path}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function EtaDocumentsView({ sectionId }: { sectionId?: SectionId }) {
  const toast = useToast();
  const [documents, setDocuments] = useState<EtaDocumentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [invoices, setInvoices] = useState<InvoiceOption[]>([]);
  const [invoiceId, setInvoiceId] = useState('');
  const [activityCode, setActivityCode] = useState('');
  const [documentType, setDocumentType] = useState<'I' | 'C' | 'D'>('I');
  const [building, setBuilding] = useState(false);
  const [selected, setSelected] = useState<EtaDocumentRow | null>(null);
  const [validating, setValidating] = useState(false);
  const [liveValidation, setLiveValidation] = useState<{ errors: EtaIssue[]; warnings: EtaIssue[] } | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      if (sectionId) params.set('section', sectionId);
      const query = params.toString() ? `?${params.toString()}` : '';
      const res = await fetch(`/api/eta/documents${query}`, { cache: 'no-store' });
      const json = await res.json();
      if (json?.success && Array.isArray(json.data)) {
        setDocuments(json.data);
        setSelected((prev) => (prev ? json.data.find((d: EtaDocumentRow) => d.id === prev.id) ?? prev : prev));
      } else {
        setDocuments([]);
        toast.error('فشل الجلب', json?.error || 'تعذر جلب مستندات الفاتورة الإلكترونية');
      }
    } catch {
      setDocuments([]);
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالخادم');
    } finally {
      setLoading(false);
    }
    // toast ثابت من المزوّد المركزي
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, sectionId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload();
  }, [reload]);

  useEffect(() => {
    let cancelled = false;
    const query = sectionId ? `?section=${sectionId}&limit=500` : '?limit=500';
    void fetch(`/api/invoices${query}`, { cache: 'no-store' })
      .then((res) => res.json())
      .then((json) => {
        if (cancelled) return;
        const rows: InvoiceOption[] = json?.success && Array.isArray(json.data) ? json.data : [];
        setInvoices(rows.filter((inv) => inv.status !== 'cancelled'));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [sectionId]);

  const counts = useMemo(() => {
    const byStatus: Record<string, number> = {};
    for (const doc of documents) byStatus[doc.status] = (byStatus[doc.status] ?? 0) + 1;
    return byStatus;
  }, [documents]);

  const preview = (doc: EtaDocumentRow) => {
    setSelected(doc);
    setLiveValidation(null);
  };

  /** تحقق محلي فقط من payload المستند — لا حفظ ولا إرسال ولا بيانات اعتماد. */
  const validateLocally = async (doc: EtaDocumentRow) => {
    setSelected(doc);
    setValidating(true);
    try {
      const res = await fetch('/api/eta/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ payload: doc.payload }),
      });
      const json = await res.json();
      if (json?.success && json.data) {
        setLiveValidation({ errors: json.data.errors ?? [], warnings: json.data.warnings ?? [] });
        if (json.data.valid) {
          toast.success('التحقق المحلي سليم', 'المستند متسق وجاهز — لم يُرسل للمصلحة');
        } else {
          toast.warning('التحقق المحلي وجد أخطاء', `عدد الأخطاء: ${formatNumber((json.data.errors ?? []).length)}`);
        }
      } else {
        toast.error('فشل التحقق', json?.error || 'حدث خطأ أثناء التحقق المحلي');
      }
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالخادم');
    } finally {
      setValidating(false);
    }
  };

  /** بناء مستند ETA من فاتورة وحفظه محليًا مع نتيجة التحقق — بلا إرسال. */
  const build = async () => {
    if (!invoiceId) {
      toast.warning('بيانات ناقصة', 'اختر الفاتورة أولًا');
      return;
    }
    if (!/^\d{4}$/.test(activityCode.trim())) {
      toast.warning('بيانات ناقصة', 'كود نشاط الممول يجب أن يكون 4 أرقام');
      return;
    }
    setBuilding(true);
    try {
      const res = await fetch('/api/eta/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          invoiceId,
          documentType,
          taxpayerActivityCode: activityCode.trim(),
          section: sectionId ?? null,
        }),
      });
      const json = await res.json();
      if (json?.success && json.data) {
        toast.success('تم البناء محليًا', json.message || 'حُفظ مستند الفاتورة الإلكترونية — لم يُرسل بعد');
        setLiveValidation(null);
        setSelected(json.data as EtaDocumentRow);
        await reload();
      } else {
        toast.error('فشل البناء', json?.error || 'حدث خطأ أثناء بناء مستند الفاتورة الإلكترونية');
      }
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالخادم');
    } finally {
      setBuilding(false);
    }
  };

  const shownErrors = liveValidation?.errors ?? selected?.validationErrors ?? [];
  const shownWarnings = liveValidation?.warnings ?? selected?.validationWarnings ?? [];

  return (
    <div data-section="invoices" className="form-tinted" style={moduleCssVars('invoices')}>
      <PageHeader
        icon={<FileCheck2 />}
        title="الفاتورة الإلكترونية"
        subtitle="بناء مستندات ETA من الفواتير والتحقق منها ومعاينتها محليًا — الإرسال للمصلحة مرحلة لاحقة بعد توفّر بيانات الاعتماد والتوقيع"
        actions={
          <HeaderActionButton
            label="تحديث القائمة"
            icon={<RefreshCw size={20} />}
            color={SC}
            colorLight={SC_LIGHT}
            index={0}
            onClick={() => void reload()}
          />
        }
      />

      <FormCard
        title="بناء مستند من فاتورة"
        subtitle="يُبنى المستند ويُتحقق منه ويُحفظ هنا فقط، ولا يُرسل لمصلحة الضرائب في هذه المرحلة"
        icon={FileCheck2}
        actions={
          <HeaderActionButton
            label={building ? 'جاري البناء...' : 'بناء ومعاينة محليًا'}
            icon={building ? <span className="loading-spinner w-4 h-4" /> : <ShieldCheck size={20} />}
            color={SC}
            colorLight={SC_LIGHT}
            index={0}
            onClick={() => void build()}
            disabled={building}
          />
        }
      >
        <div className="form-grid-2">
          <Field label={<><FieldIcon><ListOrdered size={15} /></FieldIcon>الفاتورة</>} required htmlFor="etaInvoice">
            <Select
              ariaLabel="فاتورة بناء مستند ETA"
              placeholder="اختر الفاتورة"
              options={invoices.map((inv) => ({
                value: inv.id,
                label: `${inv.invoiceNumber} — ${getLocalizedName(inv.customerName) || 'بدون عميل'}`,
              }))}
              value={invoiceId}
              onChange={setInvoiceId}
              searchable
              searchPlaceholder="ابحث برقم الفاتورة أو العميل..."
              minPopupWidth={320}
              estimatedHeight={340}
            />
          </Field>
          <Field label={<><FieldIcon><Hash size={15} /></FieldIcon>كود نشاط الممول</>} required htmlFor="etaActivityCode">
            <TextField
              bare
              id="etaActivityCode"
              value={activityCode}
              onChange={(v) => setActivityCode(v.replace(/[^\d]/g, '').slice(0, 4))}
              placeholder="4 أرقام"
            />
          </Field>
          <Field label={<><FieldIcon><FileCheck2 size={15} /></FieldIcon>نوع المستند</>} htmlFor="etaDocumentType">
            <Select
              ariaLabel="نوع مستند ETA"
              options={[
                { value: 'I', label: 'فاتورة (I)' },
                { value: 'C', label: 'إشعار دائن (C)' },
                { value: 'D', label: 'إشعار مدين (D)' },
              ]}
              value={documentType}
              onChange={(v) => setDocumentType(v as 'I' | 'C' | 'D')}
            />
          </Field>
          <p className="flex items-center justify-center gap-2 text-center text-sm font-bold">
            <AlertTriangle size={16} />
            لا بيانات اعتماد ولا إرسال خارجي هنا — تحقق ومعاينة محليًا فقط
          </p>
        </div>
      </FormCard>

      <FormCard
        title="مستندات الفاتورة الإلكترونية"
        subtitle={
          statusFilter
            ? `المعروض: ${STATUS_LABELS[statusFilter]?.label ?? statusFilter} (${formatNumber(documents.length)})`
            : `الإجمالي ${formatNumber(documents.length)} — جاهز لم يُرسل ${formatNumber(counts.ready ?? 0)}، مسودة ناقصة ${formatNumber(counts.draft ?? 0)}`
        }
        icon={ListOrdered}
        actions={
          <Select
            ariaLabel="تصفية مستندات ETA بالحالة"
            options={[
              { value: '', label: 'كل الحالات' },
              { value: 'draft', label: 'مسودة — ناقص' },
              { value: 'ready', label: 'جاهز — لم يُرسل' },
              { value: 'submitted', label: 'مُرسل' },
              { value: 'accepted', label: 'مقبول' },
              { value: 'rejected', label: 'مرفوض' },
            ]}
            value={statusFilter}
            onChange={setStatusFilter}
          />
        }
      >
        <DataTable
          autoPaginate={false}
          data={documents}
          keyExtractor={(d) => d.id}
          onRowClick={preview}
          emptyMessage={loading ? 'جاري تحميل مستندات الفاتورة الإلكترونية...' : 'لا توجد مستندات بعد — ابنِ أول مستند من فاتورة'}
          columns={[
            {
              key: 'internalId',
              header: 'الرقم الداخلي',
              headerClassName: 'text-center',
              className: 'text-center font-extrabold',
              render: (d) => d.internalId,
            },
            {
              key: 'type',
              header: 'النوع',
              headerClassName: 'text-center',
              className: 'text-center font-bold',
              render: (d) => TYPE_LABELS[d.documentType] ?? d.documentType,
            },
            {
              key: 'receiver',
              header: 'المستلم',
              headerClassName: 'text-center',
              className: 'text-center font-bold',
              render: (d) => partyName(d.payload, 'receiver'),
            },
            {
              key: 'total',
              header: 'الإجمالي',
              headerClassName: 'text-center',
              className: 'text-center font-extrabold whitespace-nowrap',
              render: (d) => <MoneyAmount plain value={Number(d.totalAmount ?? 0)} />,
            },
            {
              key: 'status',
              header: 'الحالة',
              headerClassName: 'text-center',
              className: 'text-center',
              render: (d) => statusBadge(d.status),
            },
            {
              key: 'errors',
              header: 'أخطاء التحقق',
              headerClassName: 'text-center',
              className: 'text-center',
              render: (d) =>
                (d.validationErrors?.length ?? 0) > 0 ? (
                  <StatusBadge label={formatNumber(d.validationErrors.length)} tone="red" />
                ) : (
                  <StatusBadge label="لا أخطاء" tone="green" />
                ),
            },
            {
              key: 'createdAt',
              header: 'تاريخ البناء',
              headerClassName: 'text-center',
              className: 'text-center font-bold whitespace-nowrap',
              render: (d) => formatDate(new Date(d.createdAt)),
            },
            {
              key: 'actions',
              header: 'إجراءات',
              headerClassName: 'text-center',
              className: 'text-center',
              render: (d) => (
                <span className="inline-flex flex-wrap justify-center gap-2">
                  <Button variant="secondary" size="sm" bare type="button" onClick={() => preview(d)}>
                    <Eye size={15} /> معاينة
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    bare
                    type="button"
                    disabled={validating}
                    onClick={() => void validateLocally(d)}
                  >
                    <BadgeCheck size={15} /> تحقق محلي
                  </Button>
                </span>
              ),
            },
          ]}
        />
      </FormCard>

      {selected && (
        <FormCard
          title={`معاينة المستند ${selected.internalId}`}
          subtitle={`${TYPE_LABELS[selected.documentType] ?? selected.documentType} — إصدار ${selected.documentTypeVersion} — لم يُرسل للمصلحة`}
          icon={Eye}
          actions={
            <span className="inline-flex flex-wrap items-center justify-center gap-2">
              {statusBadge(selected.status)}
              <HeaderActionButton
                label={validating ? 'جاري التحقق...' : 'تحقق محلي الآن'}
                icon={validating ? <span className="loading-spinner w-4 h-4" /> : <BadgeCheck size={20} />}
                color={SC}
                colorLight={SC_LIGHT}
                index={0}
                onClick={() => void validateLocally(selected)}
                disabled={validating}
              />
            </span>
          }
        >
          <div className="form-grid-2">
            <p className="flex items-center justify-center gap-2 text-center font-bold">
              <Building2 size={16} /> المُصدِر: {partyName(selected.payload, 'issuer')}
              {selected.issuerTaxId ? ` — ${selected.issuerTaxId}` : ''}
            </p>
            <p className="flex items-center justify-center gap-2 text-center font-bold">
              <UserRound size={16} /> المستلم: {partyName(selected.payload, 'receiver')}
              {selected.receiverTaxId ? ` — ${selected.receiverTaxId}` : ''}
            </p>
            <p className="text-center font-extrabold">
              إجمالي المستند: <MoneyAmount plain value={Number(selected.totalAmount ?? 0)} />
            </p>
            <p className="text-center font-bold">
              {liveValidation
                ? shownErrors.length === 0
                  ? 'نتيجة التحقق المحلي الآن: سليم بلا أخطاء'
                  : `نتيجة التحقق المحلي الآن: ${formatNumber(shownErrors.length)} خطأ`
                : 'نتيجة التحقق المحفوظة عند البناء'}
            </p>
          </div>

          <IssueList title="أخطاء تمنع القبول عند الإرسال" issues={shownErrors} tone="red" />
          <IssueList title="تحذيرات" issues={shownWarnings} tone="amber" />
          {shownErrors.length === 0 && (
            <p className="text-center font-extrabold">
              <StatusBadge label="المستند متسق وجاهز — بانتظار مرحلة الإرسال" tone="green" />
            </p>
          )}

          <pre
            dir="ltr"
            className="max-h-96 w-full overflow-auto rounded-xl border p-3 text-left text-xs font-semibold"
          >
            {JSON.stringify(selected.payload, null, 2)}
          </pre>
        </FormCard>
      )}
    </div>
  );
}
