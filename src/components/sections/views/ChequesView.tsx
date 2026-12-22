'use client';

/**
 * الشيكات الصادرة والواردة — شاشة مركزية واحدة:
 * إصدار شيك لمورد أو استلام شيك من عميل، ومتابعة دورة حياته
 * (صرف/تحصيل، ارتداد، إلغاء) وسجل أحداثه. الخادم يحرّك رصيد
 * الطرف والحساب الوسيط والقيد في معاملة واحدة لكل حدث.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  Building2,
  Calendar,
  CheckCircle2,
  Eye,
  Hash,
  Landmark,
  Plus,
  Save,
  Search,
  StickyNote,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import PageHeader from '@/components/shell/PageHeader';
import StatRow from '@/design/primitives/StatRow';
import { FormCard, StatCard } from '@/design/primitives/Card';
import { Field } from '@/design/primitives/field/Field';
import FieldIcon from '@/design/primitives/field/FieldIcon';
import Select from '@/design/primitives/field/Select';
import MeasureField from '@/design/primitives/field/MeasureField';
import DateTimePicker from '@/design/primitives/field/DateTimePicker';
import { TextField, Textarea } from '@/design/primitives/Field';
import { Button, HeaderActionButton } from '@/design/primitives/Button';
import { DataTable } from '@/design/primitives/Table';
import { StatusBadge } from '@/design/primitives/Badge';
import { MoneyAmount } from '@/design/primitives/Text';
import { useToast } from '@/design/primitives/feedback/Toast';
import { useConfirm } from '@/design/primitives/Overlay';
import { fetchAllListJson } from '@/lib/section-api';
import { getLocalizedName } from '@/lib/localization';
import { formatDate, formatNumber, parseLocalizedNumber } from '@/lib/utils';
import { toApiNumber } from '@/lib/display-format';
import {
  chequeActionLabel,
  chequeDirectionLabel,
  chequeStatusLabel,
  chequeStatusTone,
  isChequeOverdue,
  isChequePending,
  type ChequeActionUi,
} from '@/lib/purchase-returns-cheques-ui';
import { moduleCssVars, MODULE_COLORS } from '@/config/sections';
import type { SectionId } from '@/config/sections';

const SC = MODULE_COLORS.debts.main;
const SC_LIGHT = MODULE_COLORS.debts.light;

interface ChequeRow {
  id: string;
  direction: string;
  status: string;
  chequeNumber: string;
  bankName: string;
  branchName: string | null;
  amount: string;
  currencyCode: string | null;
  issueDate: string;
  dueDate: string;
  supplierId: string | null;
  customerId: string | null;
  partyName: string | null;
  clearedDate: string | null;
  bouncedDate: string | null;
  bounceReason: string | null;
  cancelledDate: string | null;
  notes: string | null;
}

interface ChequeEventRow {
  id: string;
  fromStatus: string | null;
  toStatus: string;
  eventDate: string;
  reason: string | null;
}

interface PartyRow {
  id: string;
  name: string | { ar: string; en?: string; fr?: string } | null;
  balance?: string;
}

interface Draft {
  direction: 'issued' | 'received';
  partyId: string;
  chequeNumber: string;
  bankName: string;
  branchName: string;
  amount: string;
  currencyCode: string;
  issueDate: string;
  dueDate: string;
  notes: string;
}

const todayIso = () => {
  const n = new Date();
  const p = (v: number) => String(v).padStart(2, '0');
  return `${n.getFullYear()}-${p(n.getMonth() + 1)}-${p(n.getDate())}`;
};

const newDraft = (): Draft => ({
  direction: 'issued',
  partyId: '',
  chequeNumber: '',
  bankName: '',
  branchName: '',
  amount: '',
  currencyCode: '',
  issueDate: todayIso(),
  dueDate: '',
  notes: '',
});

const money = (v: string | number | null | undefined) => parseFloat(String(v ?? 0)) || 0;

export default function ChequesView({ sectionId }: { sectionId?: SectionId }) {
  const toast = useToast();
  const { confirm, confirmDialog } = useConfirm();
  const qs = sectionId ? `?section=${sectionId}` : '';
  const [cheques, setCheques] = useState<ChequeRow[]>([]);
  const [suppliers, setSuppliers] = useState<PartyRow[]>([]);
  const [customers, setCustomers] = useState<PartyRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [directionFilter, setDirectionFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [transition, setTransition] = useState<{ cheque: ChequeRow; action: ChequeActionUi; date: string; reason: string } | null>(null);
  const [transitionSaving, setTransitionSaving] = useState(false);
  const [detail, setDetail] = useState<(ChequeRow & { events: ChequeEventRow[] }) | null>(null);
  const today = todayIso();

  const reload = useCallback(async () => {
    try {
      const res = await fetch(`/api/cheques${qs}${qs ? '&' : '?'}limit=500`, { cache: 'no-store' });
      const json = await res.json();
      setCheques(json?.success && Array.isArray(json.data) ? json.data : []);
    } catch {
      setCheques([]);
    } finally {
      setLoading(false);
    }
  }, [qs]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload();
  }, [reload]);

  useEffect(() => {
    let cancelled = false;
    void Promise.all([
      fetchAllListJson(`/api/suppliers${qs}`).catch(() => null),
      fetchAllListJson(`/api/customers${qs}`).catch(() => null),
    ]).then(([sup, cus]) => {
      if (cancelled) return;
      setSuppliers(sup?.data ?? []);
      setCustomers(cus?.data ?? []);
    });
    return () => {
      cancelled = true;
    };
  }, [qs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cheques.filter((c) => {
      if (directionFilter && c.direction !== directionFilter) return false;
      if (statusFilter === 'pending' && !isChequePending(c.direction, c.status)) return false;
      if (statusFilter === 'overdue' && !isChequeOverdue(c.direction, c.status, c.dueDate, today)) return false;
      if (statusFilter && !['pending', 'overdue'].includes(statusFilter) && c.status !== statusFilter) return false;
      if (!q) return true;
      return [c.chequeNumber, c.bankName, c.partyName ?? ''].some((v) => v.toLowerCase().includes(q));
    });
  }, [cheques, search, directionFilter, statusFilter, today]);

  const totals = useMemo(() => {
    const pendingIssued = cheques.filter((c) => c.direction === 'issued' && isChequePending(c.direction, c.status));
    const pendingReceived = cheques.filter((c) => c.direction === 'received' && isChequePending(c.direction, c.status));
    return {
      pendingIssuedCount: pendingIssued.length,
      pendingIssuedAmount: pendingIssued.reduce((s, c) => s + money(c.amount), 0),
      pendingReceivedCount: pendingReceived.length,
      pendingReceivedAmount: pendingReceived.reduce((s, c) => s + money(c.amount), 0),
      overdueCount: cheques.filter((c) => isChequeOverdue(c.direction, c.status, c.dueDate, today)).length,
      bouncedCount: cheques.filter((c) => c.status === 'bounced').length,
    };
  }, [cheques, today]);

  const partyOptions = (direction: Draft['direction']) =>
    (direction === 'issued' ? suppliers : customers).map((p) => ({
      value: p.id,
      label: `${getLocalizedName(p.name)}${p.balance !== undefined ? ` — الرصيد ${formatNumber(money(p.balance))}` : ''}`,
    }));

  const save = async () => {
    if (!draft) return;
    if (!draft.partyId) {
      toast.warning('بيانات ناقصة', draft.direction === 'issued' ? 'اختر المورد' : 'اختر العميل');
      return;
    }
    if (!draft.chequeNumber.trim() || !draft.bankName.trim()) {
      toast.warning('بيانات ناقصة', 'رقم الشيك واسم البنك مطلوبان');
      return;
    }
    if (!(parseLocalizedNumber(draft.amount) > 0)) {
      toast.warning('بيانات ناقصة', 'مبلغ الشيك يجب أن يكون أكبر من صفر');
      return;
    }
    if (!draft.dueDate) {
      toast.warning('بيانات ناقصة', 'تاريخ استحقاق الشيك مطلوب');
      return;
    }
    if (draft.issueDate && draft.dueDate.slice(0, 10) < draft.issueDate.slice(0, 10)) {
      toast.warning('تواريخ غير صحيحة', 'تاريخ الاستحقاق قبل تاريخ الإصدار');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/cheques', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          direction: draft.direction,
          chequeNumber: draft.chequeNumber.trim(),
          bankName: draft.bankName.trim(),
          branchName: draft.branchName.trim() || null,
          amount: toApiNumber(draft.amount, 2),
          currencyCode: draft.currencyCode.trim().toUpperCase() || null,
          issueDate: draft.issueDate || null,
          dueDate: draft.dueDate,
          supplierId: draft.direction === 'issued' ? draft.partyId : null,
          customerId: draft.direction === 'received' ? draft.partyId : null,
          section: sectionId ?? null,
          notes: draft.notes.trim() || null,
        }),
      });
      const json = await res.json();
      if (json?.success) {
        toast.success('تم تسجيل الشيك', json.message || 'تم حفظ الشيك');
        setDraft(null);
        await reload();
      } else {
        toast.error('فشل تسجيل الشيك', json?.error || 'حدث خطأ أثناء تسجيل الشيك');
      }
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالخادم');
    } finally {
      setSaving(false);
    }
  };

  const startTransition = async (cheque: ChequeRow, action: ChequeActionUi) => {
    if (action === 'cancel') {
      const ok = await confirm({
        title: 'إلغاء الشيك',
        message: `إلغاء شيك ${cheque.chequeNumber} (${cheque.partyName ?? ''})؟ سيعود رصيد الطرف كما كان قبل الشيك.`,
        confirmLabel: 'إلغاء الشيك',
        tone: 'danger',
      });
      if (!ok) return;
    }
    setDetail(null);
    setTransition({ cheque, action, date: today, reason: '' });
  };

  const saveTransition = async () => {
    if (!transition) return;
    if (transition.action === 'bounce' && !transition.reason.trim()) {
      toast.warning('بيانات ناقصة', 'سبب ارتداد الشيك مطلوب للتوثيق');
      return;
    }
    setTransitionSaving(true);
    try {
      const res = await fetch(`/api/cheques/${transition.cheque.id}/transition`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: transition.action,
          date: transition.date || null,
          reason: transition.reason.trim() || null,
        }),
      });
      const json = await res.json();
      if (json?.success) {
        toast.success('تم تحديث الشيك', json.message || 'تم تحديث حالة الشيك');
        setTransition(null);
        await reload();
      } else {
        toast.error('فشل تحديث الشيك', json?.error || 'حدث خطأ أثناء تحديث الشيك');
      }
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالخادم');
    } finally {
      setTransitionSaving(false);
    }
  };

  const openDetail = async (cheque: ChequeRow) => {
    if (detail?.id === cheque.id) {
      setDetail(null);
      return;
    }
    try {
      const res = await fetch(`/api/cheques/${cheque.id}`, { cache: 'no-store' });
      const json = await res.json();
      if (json?.success) setDetail(json.data);
      else toast.error('تعذّر جلب التفاصيل', json?.error || 'حدث خطأ');
    } catch {
      toast.error('خطأ في الاتصال', 'تعذر الاتصال بالخادم');
    }
  };

  return (
    <div data-section="debts" className="form-tinted" style={moduleCssVars('debts')}>
      <PageHeader
        icon={<Landmark />}
        title="الشيكات"
        subtitle="الشيكات الصادرة للموردين والواردة من العملاء ودورة حياتها"
        actions={
          <HeaderActionButton
            label="شيك جديد"
            icon={<Plus size={20} />}
            color={SC}
            colorLight={SC_LIGHT}
            index={0}
            onClick={() => setDraft(newDraft())}
          />
        }
      />

      <StatRow>
        <StatCard
          label={`صادرة قيد الصرف (${formatNumber(totals.pendingIssuedCount)})`}
          value={<MoneyAmount plain value={totals.pendingIssuedAmount} />}
          icon={<ArrowUpRight size={20} />}
          index={0}
        />
        <StatCard
          label={`واردة قيد التحصيل (${formatNumber(totals.pendingReceivedCount)})`}
          value={<MoneyAmount plain value={totals.pendingReceivedAmount} />}
          icon={<ArrowDownLeft size={20} />}
          index={1}
        />
        <StatCard label="شيكات فات استحقاقها" value={formatNumber(totals.overdueCount)} icon={<AlertTriangle size={20} />} index={2} />
        <StatCard label="شيكات مرتدة" value={formatNumber(totals.bouncedCount)} icon={<XCircle size={20} />} index={3} />
      </StatRow>

      <FormCard title="سجل الشيكات" subtitle="رصيد الطرف يتحرك عند الإصدار أو الاستلام ويعود عند الارتداد أو الإلغاء، والبنك عند الصرف أو التحصيل" icon={Landmark}>
        <div className="form-grid-2">
          <Field label={<><FieldIcon><Search size={15} /></FieldIcon>بحث برقم الشيك أو البنك أو الطرف</>} htmlFor="chequeSearch">
            <TextField bare id="chequeSearch" value={search} onChange={setSearch} />
          </Field>
          <Field label="الاتجاه" htmlFor="chequeDirectionFilter">
            <Select
              ariaLabel="تصفية باتجاه الشيك"
              options={[
                { value: '', label: 'الصادرة والواردة' },
                { value: 'issued', label: 'صادرة لموردين' },
                { value: 'received', label: 'واردة من عملاء' },
              ]}
              value={directionFilter}
              onChange={setDirectionFilter}
            />
          </Field>
          <Field label="الحالة" htmlFor="chequeStatusFilter">
            <Select
              ariaLabel="تصفية بحالة الشيك"
              options={[
                { value: '', label: 'كل الحالات' },
                { value: 'pending', label: 'المفتوحة (قيد الصرف أو التحصيل)' },
                { value: 'overdue', label: 'فات استحقاقها' },
                { value: 'cleared', label: 'صُرفت أو حُصّلت' },
                { value: 'bounced', label: 'مرتدة' },
                { value: 'cancelled', label: 'ملغية' },
              ]}
              value={statusFilter}
              onChange={setStatusFilter}
            />
          </Field>
        </div>

        <DataTable
          autoPaginate={false}
          data={filtered}
          keyExtractor={(c) => c.id}
          emptyMessage={loading ? 'جاري تحميل الشيكات...' : 'لا توجد شيكات مطابقة — سجّل أول شيك'}
          columns={[
            {
              key: 'number',
              header: 'رقم الشيك',
              headerClassName: 'text-center',
              className: 'text-center font-extrabold whitespace-nowrap',
              render: (c) => c.chequeNumber,
            },
            {
              key: 'direction',
              header: 'الاتجاه',
              headerClassName: 'text-center',
              className: 'text-center',
              render: (c) => (
                <StatusBadge label={chequeDirectionLabel(c.direction)} tone={c.direction === 'issued' ? 'amber' : 'blue'} />
              ),
            },
            {
              key: 'party',
              header: 'الطرف',
              headerClassName: 'text-center',
              className: 'text-center font-bold',
              render: (c) => c.partyName || '—',
            },
            {
              key: 'bank',
              header: 'البنك',
              headerClassName: 'text-center',
              className: 'text-center',
              render: (c) => (
                <>
                  {c.bankName}
                  {c.branchName ? <span className="block text-sm">فرع {c.branchName}</span> : null}
                </>
              ),
            },
            {
              key: 'amount',
              header: 'المبلغ',
              headerClassName: 'text-center',
              className: 'text-center font-extrabold whitespace-nowrap',
              render: (c) => (
                <>
                  <MoneyAmount plain value={money(c.amount)} />
                  {c.currencyCode ? <span className="block text-sm font-normal">{c.currencyCode}</span> : null}
                </>
              ),
            },
            {
              key: 'issueDate',
              header: 'تاريخ الإصدار',
              headerClassName: 'text-center',
              className: 'text-center whitespace-nowrap',
              render: (c) => formatDate(c.issueDate),
            },
            {
              key: 'dueDate',
              header: 'تاريخ الاستحقاق',
              headerClassName: 'text-center',
              className: 'text-center whitespace-nowrap',
              render: (c) => (
                <>
                  <span className="block">{formatDate(c.dueDate)}</span>
                  {isChequeOverdue(c.direction, c.status, c.dueDate, today) && (
                    <StatusBadge label="فات الاستحقاق" tone="red" />
                  )}
                </>
              ),
            },
            {
              key: 'status',
              header: 'الحالة',
              headerClassName: 'text-center',
              className: 'text-center',
              render: (c) => (
                <StatusBadge label={chequeStatusLabel(c.direction, c.status)} tone={chequeStatusTone(c.status)} />
              ),
            },
            {
              key: 'actions',
              header: 'إجراءات',
              headerClassName: 'text-center',
              className: 'text-center',
              render: (c) => (
                <span className="inline-flex flex-wrap justify-center gap-2">
                  {isChequePending(c.direction, c.status) && (
                    <>
                      <Button variant="secondary" size="sm" bare type="button" onClick={() => void startTransition(c, 'clear')}>
                        <CheckCircle2 size={15} /> {c.direction === 'issued' ? 'صرف' : 'تحصيل'}
                      </Button>
                      <Button variant="danger" size="sm" bare type="button" onClick={() => void startTransition(c, 'bounce')}>
                        <AlertTriangle size={15} /> ارتداد
                      </Button>
                      <Button variant="danger" size="sm" bare type="button" onClick={() => void startTransition(c, 'cancel')}>
                        <XCircle size={15} /> إلغاء
                      </Button>
                    </>
                  )}
                  <Button variant="secondary" size="sm" bare type="button" onClick={() => void openDetail(c)}>
                    <Eye size={15} /> {detail?.id === c.id ? 'إخفاء السجل' : 'سجل الشيك'}
                  </Button>
                </span>
              ),
            },
          ]}
        />
      </FormCard>

      {detail && (
        <FormCard
          title={`سجل شيك ${detail.chequeNumber}`}
          subtitle={`${chequeDirectionLabel(detail.direction)} — ${detail.partyName ?? ''} — ${detail.bankName}${detail.bounceReason ? ` — سبب الارتداد: ${detail.bounceReason}` : ''}${detail.notes ? ` — ${detail.notes}` : ''}`}
          icon={Landmark}
          actions={
            <HeaderActionButton
              label="إغلاق"
              icon={<X size={20} />}
              color={SC}
              colorLight={SC_LIGHT}
              index={0}
              onClick={() => setDetail(null)}
            />
          }
        >
          <DataTable
            autoPaginate={false}
            data={detail.events}
            keyExtractor={(e) => e.id}
            emptyMessage="لا توجد أحداث مسجلة على هذا الشيك"
            columns={[
              {
                key: 'date',
                header: 'التاريخ',
                headerClassName: 'text-center',
                className: 'text-center whitespace-nowrap',
                render: (e) => formatDate(e.eventDate),
              },
              {
                key: 'from',
                header: 'من حالة',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (e) => (e.fromStatus ? chequeStatusLabel(detail.direction, e.fromStatus) : 'إنشاء الشيك'),
              },
              {
                key: 'to',
                header: 'إلى حالة',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (e) => (
                  <StatusBadge label={chequeStatusLabel(detail.direction, e.toStatus)} tone={chequeStatusTone(e.toStatus)} />
                ),
              },
              {
                key: 'reason',
                header: 'السبب أو البيان',
                headerClassName: 'text-center',
                className: 'text-center',
                render: (e) => e.reason || '—',
              },
            ]}
          />
        </FormCard>
      )}

      {transition && (
        <FormCard
          title={`${chequeActionLabel(transition.cheque.direction, transition.action)} — شيك ${transition.cheque.chequeNumber}`}
          subtitle={
            transition.action === 'clear'
              ? transition.cheque.direction === 'issued'
                ? 'سيُخصم المبلغ من البنك ويُغلق حساب أوراق الدفع'
                : 'سيُضاف المبلغ إلى البنك ويُغلق حساب أوراق القبض'
              : 'سيعود رصيد الطرف كما كان قبل الشيك'
          }
          icon={Landmark}
          actions={
            <span className="inline-flex flex-wrap justify-center gap-2">
              <HeaderActionButton
                label={transitionSaving ? 'جاري الحفظ...' : chequeActionLabel(transition.cheque.direction, transition.action)}
                icon={transitionSaving ? <span className="loading-spinner w-4 h-4" /> : <Save size={20} />}
                color={SC}
                colorLight={SC_LIGHT}
                index={0}
                onClick={() => void saveTransition()}
                disabled={transitionSaving}
              />
              <HeaderActionButton
                label="تراجع"
                icon={<X size={20} />}
                color={SC}
                colorLight={SC_LIGHT}
                index={1}
                onClick={() => setTransition(null)}
              />
            </span>
          }
        >
          <div className="form-grid-2">
            <Field label={<><FieldIcon><Calendar size={15} /></FieldIcon>تاريخ الحدث</>} htmlFor="chequeTransitionDate">
              <DateTimePicker
                id="chequeTransitionDate"
                value={transition.date}
                onChange={(v) => setTransition({ ...transition, date: v })}
                ariaLabel="تاريخ حدث الشيك"
              />
            </Field>
            <Field
              label={transition.action === 'bounce' ? 'سبب الارتداد' : 'بيان أو ملاحظة'}
              required={transition.action === 'bounce'}
              htmlFor="chequeTransitionReason"
            >
              <TextField
                bare
                id="chequeTransitionReason"
                value={transition.reason}
                onChange={(v) => setTransition({ ...transition, reason: v })}
              />
            </Field>
          </div>
        </FormCard>
      )}

      {draft && (
        <FormCard
          title="شيك جديد"
          subtitle={
            draft.direction === 'issued'
              ? 'يُخصم مبلغ الشيك من رصيد المورد فور الإصدار ويبقى في أوراق الدفع حتى الصرف'
              : 'يُخصم مبلغ الشيك من رصيد العميل فور الاستلام ويبقى في أوراق القبض حتى التحصيل'
          }
          icon={Landmark}
          actions={
            <span className="inline-flex flex-wrap justify-center gap-2">
              <HeaderActionButton
                label={saving ? 'جاري الحفظ...' : 'حفظ الشيك'}
                icon={saving ? <span className="loading-spinner w-4 h-4" /> : <Save size={20} />}
                color={SC}
                colorLight={SC_LIGHT}
                index={0}
                onClick={() => void save()}
                disabled={saving}
              />
              <HeaderActionButton
                label="إلغاء"
                icon={<X size={20} />}
                color={SC}
                colorLight={SC_LIGHT}
                index={1}
                onClick={() => setDraft(null)}
              />
            </span>
          }
        >
          <div className="form-grid-2">
            <Field label="اتجاه الشيك" required htmlFor="chequeDirection">
              <Select
                ariaLabel="اتجاه الشيك"
                options={[
                  { value: 'issued', label: 'صادر لمورد' },
                  { value: 'received', label: 'وارد من عميل' },
                ]}
                value={draft.direction}
                onChange={(v) => setDraft({ ...draft, direction: v as Draft['direction'], partyId: '' })}
              />
            </Field>
            <Field
              label={<><FieldIcon><Users size={15} /></FieldIcon>{draft.direction === 'issued' ? 'المورد' : 'العميل'}</>}
              required
              htmlFor="chequeParty"
            >
              <Select
                ariaLabel={draft.direction === 'issued' ? 'مورد الشيك' : 'عميل الشيك'}
                placeholder={draft.direction === 'issued' ? 'اختر المورد' : 'اختر العميل'}
                searchable
                searchPlaceholder="ابحث بالاسم..."
                minPopupWidth={320}
                estimatedHeight={340}
                options={partyOptions(draft.direction)}
                value={draft.partyId}
                onChange={(v) => setDraft({ ...draft, partyId: v })}
              />
            </Field>
            <Field label={<><FieldIcon><Hash size={15} /></FieldIcon>رقم الشيك</>} required htmlFor="chequeNumber">
              <TextField bare id="chequeNumber" value={draft.chequeNumber} onChange={(v) => setDraft({ ...draft, chequeNumber: v })} />
            </Field>
            <Field label={<><FieldIcon><Building2 size={15} /></FieldIcon>اسم البنك</>} required htmlFor="chequeBank">
              <TextField bare id="chequeBank" value={draft.bankName} onChange={(v) => setDraft({ ...draft, bankName: v })} />
            </Field>
            <Field label="فرع البنك" htmlFor="chequeBranch">
              <TextField bare id="chequeBranch" value={draft.branchName} onChange={(v) => setDraft({ ...draft, branchName: v })} />
            </Field>
            <Field label={<><FieldIcon><Banknote size={15} /></FieldIcon>مبلغ الشيك</>} required htmlFor="chequeAmount">
              <MeasureField
                value={draft.amount}
                onChange={(v) => setDraft({ ...draft, amount: v })}
                badge="currency"
                placeholder="0.00"
                accent={SC}
              />
            </Field>
            <Field label="عملة الشيك" htmlFor="chequeCurrency">
              <TextField bare id="chequeCurrency" value={draft.currencyCode} onChange={(v) => setDraft({ ...draft, currencyCode: v })} />
            </Field>
            <Field label={<><FieldIcon><Calendar size={15} /></FieldIcon>تاريخ الإصدار</>} htmlFor="chequeIssueDate">
              <DateTimePicker id="chequeIssueDate" value={draft.issueDate} onChange={(v) => setDraft({ ...draft, issueDate: v })} ariaLabel="تاريخ إصدار الشيك" />
            </Field>
            <Field label={<><FieldIcon><Calendar size={15} /></FieldIcon>تاريخ الاستحقاق</>} required htmlFor="chequeDueDate">
              <DateTimePicker id="chequeDueDate" value={draft.dueDate} onChange={(v) => setDraft({ ...draft, dueDate: v })} ariaLabel="تاريخ استحقاق الشيك" />
            </Field>
            <Field label={<><FieldIcon><StickyNote size={15} /></FieldIcon>ملاحظات</>} htmlFor="chequeNotes" className="sm:col-span-2">
              <Textarea bare id="chequeNotes" rows={2} value={draft.notes} onChange={(v) => setDraft({ ...draft, notes: v })} />
            </Field>
          </div>
        </FormCard>
      )}
      {confirmDialog}
    </div>
  );
}
