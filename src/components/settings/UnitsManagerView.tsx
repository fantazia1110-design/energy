'use client';
import { Field } from '@/design/system';
import StatRow from '@/design/primitives/StatRow';
import SettingsCardHead from './SettingsCardHead';
import DeleteConfirm from '@/design/primitives/overlay/DeleteConfirm';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Boxes,
  Check,
  Droplets,
  GripVertical,
  Hash,
  Info,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  Ruler,
  Search,
  Trash2,
  Weight,
  X,
} from 'lucide-react';
import Modal from '@/design/primitives/overlay/Modal';
import { HeaderActionButton as HeaderActionButton } from '@/design/primitives/Button';
import Select from '@/design/primitives/field/Select';
import NumberField from '@/design/primitives/field/NumberField';
import { StatCard as StatCard } from '@/design/primitives/Card';
import { TextField } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import { Table, THead, TBody, TR, TH, TD } from '@/design/primitives/Table';
import { useToast } from '@/design/primitives/feedback/Toast';
import { parseLocalizedNumber, formatNumber } from '@/lib/number-format';
import {
  baseUnitOf,
  effectiveFactor,
  formatFactor,
  getUnits,
  initUnits,
  saveUnits,
  syncUnitsToDb,
  unitById,
  DEFAULT_UNITS,
  UNIT_CATEGORY_LABELS,
  UNIT_CATEGORY_ORDER,
  type MeasurementUnit,
  type UnitCategory,
} from '@/lib/measurement-units';
import { CardShell } from '@/design/primitives/Card';

type RelationMode = 'base' | 'factor' | 'content';

interface UnitDraft {
  name: string;
  symbol: string;
  category: UnitCategory;
  relationMode: RelationMode;
  factor: string;
  contentQuantity: string;
  contentUnitId: string;
  perUnit: boolean;
  perUnitQty: string;
  perUnitUnitId: string;
}

/* هوية القسم — أزرق. القيم كلها في tokens.css؛ هنا أسماء مركزية فقط. */
const SC = {
  main: 'var(--um-main)',
  deep: 'var(--um-deep)',
  bright: 'var(--um-bright)',
  light: 'var(--um-light)',
  softer: 'var(--um-softer)',
  soft: 'var(--um-soft)',
  subtle: 'var(--um-main)',
};

const CATEGORY_META: Record<
  UnitCategory,
  { label: string; icon: React.ReactNode; cls: string }
> = {
  weight: { label: 'وزن', icon: <Weight size={16} />, cls: 'um-cat-weight' },
  volume: { label: 'حجم', icon: <Droplets size={16} />, cls: 'um-cat-volume' },
  count: { label: 'عدد', icon: <Hash size={16} />, cls: 'um-cat-count' },
};

function emptyDraft(): UnitDraft {
  return {
    name: '',
    symbol: '',
    category: 'weight',
    relationMode: 'factor',
    factor: '',
    contentQuantity: '',
    contentUnitId: '',
    perUnit: false,
    perUnitQty: '',
    perUnitUnitId: '',
  };
}

function draftFromUnit(u: MeasurementUnit): UnitDraft {
  return {
    name: u.name,
    symbol: u.symbol,
    category: u.category,
    relationMode: u.isBase ? 'base' : u.hasContent ? 'content' : 'factor',
    factor: u.isBase ? '' : String(u.factor),
    contentQuantity: u.hasContent ? String(u.contentQuantity ?? '') : '',
    contentUnitId: u.hasContent ? u.contentUnitId ?? '' : '',
    perUnit: !!u.unitWeight && !!u.unitWeightUnitId,
    perUnitQty: u.unitWeight != null ? String(u.unitWeight) : '',
    perUnitUnitId: u.unitWeightUnitId ?? '',
  };
}

function Chips({
  options,
  value,
  onChange,
}: {
  options: { value: string; label: string; icon?: React.ReactNode }[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const active = value === o.value;
        return (
          <Button
            bare
            key={o.value}
            type="button"
            onClick={() => onChange(o.value)}
            className={`bravo-um-cat-btn flex items-center gap-2 px-5 py-2.5 dsr-control font-bold border-2 transition-all duration-[var(--ds-t-0p2)] cursor-pointer${ 
              active ? ' bravo-um-cat-btn--active' : ''
            }`}
            dataAttrs={{ 'data-um-active': active ? 'true' : undefined }}
          >
            {o.icon}
            {o.label}
          </Button>
        );
      })}
    </div>
  );
}

export default function UnitsManagerView() {
  const toast = useToast();
  const [units, setUnits] = useState<MeasurementUnit[]>([]);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<'all' | UnitCategory>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<UnitDraft>(emptyDraft());
  const [deleteTarget, setDeleteTarget] = useState<MeasurementUnit | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [dragPointer, setDragPointer] = useState<number | null>(null);
  const overRef = useRef<{ id: string; lower: boolean } | null>(null);
  /* لا إضافة/حفظ قبل تحميل الوحدات المحفوظة — القائمة تبدأ فارغة،
     وحفظ وحدة واحدة قبل التحميل يمسح كل الوحدات المحفوظة. */
  const [loaded, setLoaded] = useState(false);
  const loadedRef = useRef(false);
  const guardLoaded = (): boolean => {
    if (loadedRef.current) return true;
    toast.warning('جارٍ التحميل', 'انتظر تحميل الوحدات المحفوظة قبل التعديل.');
    return false;
  };
  /* مزامنة الخادم: الفشل يُنبَّه ولا يمر صامتًا خلف رسالة نجاح */
  const syncOrWarn = (list: MeasurementUnit[], deleteMissing = false) => {
    void syncUnitsToDb(list, deleteMissing).then((res) => {
      if (!res) {
        toast.warning(
          'حُفظ محليًا فقط',
          'تعذّرت مزامنة الوحدات مع الخادم — تحقق من الاتصال وتسجيل الدخول، وستبقى القيم على هذا الجهاز.',
        );
      }
    });
  };

  useEffect(() => {
    const id = window.setTimeout(() => {
      setUnits(initUnits());
      loadedRef.current = true;
      setLoaded(true);
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const refresh = () => setUnits([...getUnits()]);

  /** إعادة ترتيب بالسحب — يُدرج قبل/بعد الهدف حسب نصف الصف المخطوف */
  const reorder = (drag: string, target: string, after: boolean) => {
    if (!guardLoaded() || drag === target) return;
    const di = units.findIndex((u) => u.id === drag);
    const ti = units.findIndex((u) => u.id === target);
    if (di < 0 || ti < 0) return;
    const next = [...units];
    const [it] = next.splice(di, 1);
    const ni = next.findIndex((u) => u.id === target);
    next.splice(ni + (after ? 1 : 0), 0, it);
    const saved = saveUnits(next);
    refresh();
    syncOrWarn(saved);
  };

  /** بدء السحب بالفأرة/اللمس عبر Pointer Events (أكثر موثوقية من HTML5 DnD) */
  const startDrag = (e: React.PointerEvent<HTMLButtonElement>, id: string) => {
    if (e.button !== 0) return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* بعض البيئات لا تدعم الالتقاط — المتابعة عبر مستمعات window */
    }
    overRef.current = null;
    setDragId(id);
    setDragPointer(e.pointerId);
    setOverId(null);
  };

  useEffect(() => {
    if (dragPointer === null) return;
    const move = (e: PointerEvent) => {
      if (e.pointerId !== dragPointer) return;
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const row = el?.closest?.('[data-unit-row]') as HTMLElement | null;
      const id = row?.dataset.unitRow ?? null;
      if (!row) {
        overRef.current = null;
        setOverId(null);
        return;
      }
      const rect = row.getBoundingClientRect();
      const lower = rect.height > 0 && e.clientY > rect.top + rect.height / 2;
      overRef.current = { id: id!, lower };
      setOverId((prev) => (prev === id ? prev : id));
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== dragPointer) return;
      const target = overRef.current;
      if (target && target.id !== dragId) reorder(dragId as string, target.id, target.lower);
      setDragId(null);
      setDragPointer(null);
      setOverId(null);
      overRef.current = null;
    };
    const cancel = () => {
      setDragId(null);
      setDragPointer(null);
      setOverId(null);
      overRef.current = null;
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragPointer, dragId]);

  const stats = useMemo(() => {
    const total = units.length;
    const weight = units.filter((u) => u.category === 'weight').length;
    const volume = units.filter((u) => u.category === 'volume').length;
    const count = units.filter((u) => u.category === 'count').length;
    return { total, weight, volume, count };
  }, [units]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return units.filter((u) => {
      if (catFilter !== 'all' && u.category !== catFilter) return false;
      if (!q) return true;
      return u.name.toLowerCase().includes(q) || u.symbol.toLowerCase().includes(q);
    });
  }, [units, search, catFilter]);

  const openAdd = () => {
    if (!guardLoaded()) return;
    const d = emptyDraft();
    const base = baseUnitOf('weight');
    d.contentUnitId = base ? base.id : '';
    d.perUnitUnitId = base ? base.id : '';
    d.relationMode = 'factor';
    setForm(d);
    setEditingId(null);
    setModalOpen(true);
  };

  const openEdit = (u: MeasurementUnit) => {
    if (!guardLoaded()) return;
    const d = draftFromUnit(u);
    if (u.hasContent && !u.contentUnitId) d.relationMode = 'factor';
    if (!d.perUnitUnitId) d.perUnitUnitId = baseUnitOf('weight')?.id ?? '';
    // عند المحتوى العددي: المخزَّن هو إجمالي وزن العبوة، فنستعيد وزن القطعة الواحدة = الإجمالي ÷ العدد
    if (d.perUnit && u.hasContent && u.contentQuantity && typeof u.unitWeight === 'number') {
      const cu = unitById(u.contentUnitId ?? '');
      if (cu && cu.category === 'count') {
        d.perUnitQty = String(Math.round((u.unitWeight / u.contentQuantity) * 10000) / 10000);
      }
    }
    setForm(d);
    setEditingId(u.id);
    setModalOpen(true);
  };

  /* تعيين أساسية جديدة (وحدة جديدة، أو نقل لفئة أخرى) يحتاج معاملها مقابل
     الأساسية الحالية في الفئة، وإلا تُعاد معايرة الباقي على معامل 1 خطأً.
     تعديل وحدة قائمة في فئتها معاملها معروف من القائمة المحفوظة. */
  const editingUnit = editingId ? units.find((u) => u.id === editingId) : undefined;
  const currentBase = units.find((u) => u.category === form.category && u.isBase && u.id !== editingId);
  const needsBaseFactor =
    form.relationMode === 'base' &&
    !!currentBase &&
    (!editingUnit || editingUnit.category !== form.category);

  const preview = useMemo(() => {
    const out: { main: string; sub?: string } = { main: '' };
    if (!form.name.trim() && !form.symbol.trim()) return out;
    if (form.relationMode === 'base') {
      const f = parseLocalizedNumber(form.factor);
      out.main =
        needsBaseFactor && Number.isFinite(f) && f > 0 && currentBase
          ? `1 ${form.symbol || form.name} = ${f} ${currentBase.symbol} — وستصبح الأساسية في فئة ${UNIT_CATEGORY_LABELS[form.category]}`
          : `ستصبح الأساسية في فئة ${UNIT_CATEGORY_LABELS[form.category]}`;
      return out;
    }
    if (form.relationMode === 'factor') {
      const f = parseLocalizedNumber(form.factor);
      const base = baseUnitOf(form.category);
      if (!Number.isFinite(f) || f <= 0) {
        out.main = 'أدخل معاملاً أكبر من صفر';
        return out;
      }
      out.main = `1 ${form.symbol || form.name} = ${f} ${base ? base.symbol : 'الأساسية'}`;
    } else {
      const q = parseLocalizedNumber(form.contentQuantity);
      if (!Number.isFinite(q) || q <= 0) {
        out.main = 'أدخل كمية أكبر من صفر';
        return out;
      }
      const c = unitById(form.contentUnitId);
      const verb = /ة$/.test(form.name.trim()) ? 'تحتوي' : 'يحتوي';
      out.main = c
        ? c.symbol !== c.name
          ? `1 ${form.symbol || form.name} ${verb} ${q} ${c.symbol} (${c.name})`
          : `1 ${form.symbol || form.name} ${verb} ${q} ${c.symbol}`
        : `1 ${form.symbol || form.name} ${verb} ${q} —`;
    }
    if (form.perUnit) {
      const w = parseLocalizedNumber(form.perUnitQty);
      const wu = unitById(form.perUnitUnitId);
      const dyn = (n: number) => (Number.isInteger(n) ? formatNumber(n, 0) : formatNumber(n));
      if (!(Number.isFinite(w) && w > 0 && wu)) return out;
      const c = unitById(form.contentUnitId);
      const q = parseLocalizedNumber(form.contentQuantity);
      if (form.relationMode === 'content' && c && c.category === 'count' && Number.isFinite(q) && q > 0) {
        const total = w * q;
        out.sub = `وزن/حجم العبوة الواحدة = ${dyn(total)} ${wu.symbol}  (${dyn(q)} ${c.symbol} × ${dyn(w)} ${wu.symbol})`;
      } else {
        out.sub = `وزن/حجم العبوة الواحدة = ${dyn(w)} ${wu.symbol}`;
      }
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, units, editingId]);

  const save = () => {
    if (!guardLoaded()) return;
    if (!form.name.trim()) {
      toast.warning('اسم مطلوب', 'أدخل اسم الوحدة.');
      return;
    }
    if (!form.symbol.trim()) {
      toast.warning('رمز مطلوب', 'أدخل رمز الوحدة.');
      return;
    }
    /* الأساسية الحالية لا تُلغى ولا تُنقل لفئة أخرى من هنا — وإلا اختار
       الحفظ أساسية عشوائية من ترتيب القائمة. عيّن أخرى أساسية أولًا. */
    if (editingUnit?.isBase && (form.relationMode !== 'base' || form.category !== editingUnit.category)) {
      toast.warning(
        'الوحدة الأساسية مطلوبة',
        'لا يمكن إلغاء الأساسية الحالية أو نقلها لفئة أخرى — عيّن وحدة أخرى كأساسية في فئتها أولاً.',
      );
      return;
    }
    const symbolDup = units.find((u) => u.symbol.trim() === form.symbol.trim() && u.id !== editingId);
    if (symbolDup) {
      toast.error('رمز مكرر', `الرمز «${form.symbol.trim()}» مستخدم بالفعل لوحدة «${symbolDup.name}».`);
      return;
    }

    let factor = 1;
    let hasContent: boolean | undefined;
    let contentQuantity: number | undefined;
    let contentUnitId: string | undefined;

    if (form.relationMode === 'base') {
      if (needsBaseFactor) {
        const f = parseLocalizedNumber(form.factor);
        if (!Number.isFinite(f) || f <= 0) {
          toast.warning(
            'معامل مطلوب',
            `أدخل معامل هذه الوحدة مقابل الأساسية الحالية (${currentBase?.symbol ?? ''}) قبل تعيينها أساسية.`,
          );
          return;
        }
        /* المعامل الواصل محسوب مقابل الأساسية القديمة — به تُعاد معايرة الباقي */
        factor = f;
      } else {
        factor = 1;
      }
    } else if (form.relationMode === 'factor') {
      const f = parseLocalizedNumber(form.factor);
      if (!Number.isFinite(f) || f <= 0) {
        toast.warning('معامل غير صحيح', 'أدخل معامل تحويل أكبر من صفر.');
        return;
      }
      factor = f;
    } else {
      const q = parseLocalizedNumber(form.contentQuantity);
      if (!Number.isFinite(q) || q <= 0) {
        toast.warning('كمية غير صحيحة', 'أدخل كمية المحتوى أكبر من صفر.');
        return;
      }
      if (!form.contentUnitId) {
        toast.warning('وحدة المحتوى مطلوبة', 'اختر الوحدة التي تحتوي عليها.');
        return;
      }
      if (form.contentUnitId === editingId) {
        toast.warning('علاقة دائرية', 'لا يمكن أن تحتوي الوحدة على نفسها.');
        return;
      }
      hasContent = true;
      contentQuantity = q;
      contentUnitId = form.contentUnitId;
    }

    let unitWeight: number | undefined;
    let unitWeightUnitId: string | undefined;
    if (form.perUnit) {
      const q = parseLocalizedNumber(form.perUnitQty);
      if (form.category !== 'count') {
        toast.warning('وزن العبوة خطأ', 'وزن العبوة الواحدة متاح لوحدات العدد (قطعة/علبة/كرتونة).');
        return;
      }
      if (!Number.isFinite(q) || q <= 0) {
        toast.warning('وزن غير صحيح', 'أدخل وزن العبوة الواحدة أكبر من صفر.');
        return;
      }
      if (!form.perUnitUnitId) {
        toast.warning('وحدة الوزن مطلوبة', 'اختر وحدة وزن/حجم العبوة.');
        return;
      }
      if (form.perUnitUnitId === editingId) {
        toast.warning('قيمة دائرية', 'اختر وحدة وزن/حجم مختلفة.');
        return;
      }
      // عند المحتوى العددي: يُحسب إجمالي وزن العبوة = عدد القطع × وزن القطعة الواحدة
      const cu = unitById(form.contentUnitId);
      unitWeight = form.relationMode === 'content' && cu && cu.category === 'count' ? q * (contentQuantity ?? 1) : q;
      unitWeightUnitId = form.perUnitUnitId;
    }

    const id = editingId ?? (form.category === 'weight' ? 'w' : form.category === 'volume' ? 'v' : 'c') + `-${Date.now()}`;
    const cleaned: MeasurementUnit[] = units.map((u) => ({ ...u }));
    const next: MeasurementUnit = {
      id,
      name: form.name.trim(),
      symbol: form.symbol.trim(),
      category: form.category,
      isBase: form.relationMode === 'base',
      factor,
      hasContent,
      contentQuantity,
      contentUnitId,
      unitWeight,
      unitWeightUnitId,
    };
    if (editingId) {
      const prevIdx = cleaned.findIndex((u) => u.id === editingId);
      if (prevIdx >= 0) cleaned[prevIdx] = next;
      else cleaned.push(next);
    } else {
      cleaned.push(next);
    }
    if (next.isBase) {
      for (const u of cleaned) {
        if (u.id !== next.id && u.category === next.category) u.isBase = false;
      }
    }
    const saved = saveUnits(cleaned);
    refresh();
    syncOrWarn(saved);
    setModalOpen(false);
    toast.success(editingId ? 'تم تعديل الوحدة' : 'تمت إضافة الوحدة', `${next.name} (${next.symbol})`);
  };

  const remove = () => {
    if (!deleteTarget || !guardLoaded()) return;
    const next = units
      .filter((u) => u.id !== deleteTarget.id)
      .map((u) =>
        u.contentUnitId === deleteTarget.id
          ? { ...u, hasContent: false as const, contentUnitId: undefined, contentQuantity: undefined }
          : u,
      );
    const saved = saveUnits(next);
    refresh();
    syncOrWarn(saved, true);
    setDeleteTarget(null);
    toast.success('تم حذف الوحدة', `حُذفت وحدة «${deleteTarget.name}» بنجاح.`);
  };

  const resetAll = () => {
    if (!guardLoaded()) return;
    const next = DEFAULT_UNITS.map((u) => ({ ...u }));
    const saved = saveUnits(next, { rescaleBaseChange: false });
    refresh();
    syncOrWarn(saved, true);
    setConfirmReset(false);
    toast.success('تمت الاستعادة', 'عادت الوحدات إلى القيم الافتراضية.');
  };

  return (
    <div className="um-root">
      {/* بطاقات إحصائيات سريعة — مطابقة لشكل باقي الإحصائيات في البرنامج */}
      <StatRow>
        <StatCard label="إجمالي الوحدات" value={stats.total} icon={<Ruler size={20} />} index={0} />
        <StatCard label="وحدات الوزن" value={stats.weight} icon={<Weight size={20} />} index={1} />
        <StatCard label="وحدات الحجم" value={stats.volume} icon={<Droplets size={20} />} index={2} />
        <StatCard label="وحدات العدد" value={stats.count} icon={<Hash size={20} />} index={3} />
      </StatRow>

      <CardShell>
        <SettingsCardHead icon={Ruler} title={<>وحدات القياس <span>({formatNumber(units.length, 0)} وحدة)</span></>} subtitle={'إدارة وحدات القياس والتحويلات وحساب المحتوى • الترتيب بالسحب'} actions={<>
            <Button variant="outline"
              bare
              className="um-auto-6"
              
              onClick={() => setConfirmReset(true)}
              disabled={!loaded}
            >
              <RotateCcw size={16} />
              استعادة الافتراضية
            </Button>
            <Button variant="primary"
              bare
              className="um-auto-7"
              onClick={openAdd}
              disabled={!loaded}
            >
              <Plus size={16} />
              إضافة وحدة
            </Button>
        </>} />

        {/* شريط البحث والفلاتر */}
        <div className="card-body flex flex-wrap items-center gap-3 border-b um-auto-8" >
          <div className="relative flex-1 min-w-[var(--p-px-240)]">
            <Search
              size={16}
              className="absolute top-1/2 -translate-y-1/2 um-auto-9"
              
             />
            <TextField
              bare
              type="text"
              
              placeholder="ابحث عن وحدة بالاسم أو الرمز..."
              value={search}
              onChange={setSearch}
             className="um-auto-10" />
          </div>
          <Chips
            options={[
              { value: 'all', label: `الكل (${stats.total})`, icon: <Boxes size={15} /> },
              ...UNIT_CATEGORY_ORDER.map((c) => ({
                value: c,
                label: `${UNIT_CATEGORY_LABELS[c]} (${stats[c]})`,
                icon: CATEGORY_META[c].icon,
              })),
            ]}
            value={catFilter}
            onChange={(v) => setCatFilter(v as 'all' | UnitCategory)}
          />
        </div>

        <div className="card-body p-0">
          {filtered.length ? (
            <div className="overflow-x-auto">
              <Table className="table units-table um-auto-11" >
                <THead>
                  <TR>
                    <TH  className="um-auto-12">الترتيب</TH>
                    <TH  className="um-auto-13">الوحدة</TH>
                    <TH  className="um-auto-13">علاقتها</TH>
                    <TH  className="um-auto-13">المعامل الفعلي</TH>
                    <TH  className="rm-col-actions um-auto-13">الإجراءات</TH>
                  </TR>
                </THead>
                <TBody>
                  {filtered.map((u, idx) => {
                    const meta = CATEGORY_META[u.category];
                    const isBase = u.isBase;
                    return (
                      <TR
                        key={u.id}
                        data-unit-row={u.id}
                        data-um-drag-active={dragId ? 'true' : undefined}
                        className={`bravo-um-row um-row ${meta.cls} transition-colors duration-[var(--ds-t-0p15)]${ 
                          dragId === u.id ? ' is-dragging' : ''
                        }${ overId === u.id && dragId && overId !== dragId ? ' is-drop-target' : ''}${ 
                          overId === u.id && dragId && overId === dragId ? ' is-drop-self' : ''
                        }${ idx % 2 === 1 ? ' is-odd' : ''}`}
                      >
                        <TD  className="um-auto-13">
                          <div className="flex items-center justify-center">
                            <Button
                              bare
                              type="button"
                              title="اسحب لإعادة الترتيب"
                              ariaLabel="اسحب لإعادة الترتيب"
                              onPointerDown={(e) => startDrag(e, u.id)}
                              className={`um-drag-handle w-9 h-9 dsr-chip border-2 flex items-center justify-center transition-all duration-[var(--ds-t-0p15)] ${
                                dragId === u.id ? 'is-dragging cursor-grabbing' : 'cursor-grab'
                              }`}
                            >
                              <GripVertical size={18} />
                            </Button>
                          </div>
                        </TD>
                        <TD>
                          <div className="flex items-center gap-3 um-auto-14" >
                            <span
                              className="w-11 h-11 dsr-control flex items-center justify-center text-[color:var(--sys-surface)] shrink-0 um-auto-15"
                              
                            >
                              {meta.icon}
                            </span>
                            <div>
                              <p className="font-extrabold text-lg um-auto-16" >
                                {u.name}
                              </p>
                              <span
                                className="inline-block text-[var(--p-px-12)] font-black px-2 py-0.5 dsr-pill mt-0.5 um-auto-17"
                                
                              >
                                الرمز: {u.symbol}
                              </span>
                            </div>
                          </div>
                        </TD>
                        <TD  className="um-auto-13">
                          <div className="flex flex-col items-center gap-1.5">
                            <span
                              className="inline-flex items-center gap-1.5 px-3 py-1 dsr-pill text-sm font-black border-2 um-auto-18"
                              
                            >
                              {meta.icon}
                              {meta.label}
                            </span>
                            <p className="font-bold text-base um-auto-19" >
                              {isBase ? (
                                <span className="inline-flex items-center gap-1.5 text-lg font-black um-auto-2" >
                                  <Check size={16}   className="um-auto-20" />
                                  1 {u.symbol} = 1 {u.symbol}
                                </span>
                              ) : u.hasContent && u.contentUnitId ? (
                                <span>
                                  <span className="font-black um-auto-2" >1 {u.symbol}</span> ={' '}
                                  {formatFactor(u.contentQuantity ?? 0) === '1' ? '1' : formatFactor(u.contentQuantity ?? 0)}{' '}
                                  {unitById(u.contentUnitId)?.symbol ?? u.contentUnitId}
                                </span>
                              ) : (
                                (() => {
                                  const base = baseUnitOf(u.category);
                                  const mult = effectiveFactor(u);
                                  return (
                                    <span>
                                      <span className="font-black um-auto-2" >1 {u.symbol}</span> ={' '}
                                      {formatFactor(mult)} {base ? base.symbol : u.symbol}
                                    </span>
                                  );
                                })()
                              )}
                            </p>
                            {u.unitWeight != null &&
                              u.unitWeightUnitId &&
                              (() => {
                                const wp = unitById(u.unitWeightUnitId);
                                if (!wp) return null;
                                const pkgLabel = wp.category === 'volume' ? 'حجم' : 'وزن';
                                return (
                                  <p
                                    className="inline-flex items-center gap-1 px-2 py-0.5 dsr-pill text-[var(--p-px-12)] font-black um-auto-21"
                                    
                                  >
                                    {wp.category === 'volume' ? <Droplets size={12} /> : <Weight size={12} />}
                                    {pkgLabel} {u.hasContent ? 'العبوة الواحدة' : u.symbol}: {formatFactor(u.unitWeight)}{' '}
                                    {wp.symbol}
                                  </p>
                                );
                              })()}
                          </div>
                        </TD>
                        <TD  className="um-auto-13">
                          <span
                            className="inline-flex items-center justify-center min-w-[var(--p-px-64)] px-3 py-1.5 dsr-control font-black um-auto-22"
                            lang="en"
                            dir="ltr"
                            
                          >
                            {formatFactor(effectiveFactor(u))}
                          </span>
                        </TD>
                <TD  className="rm-col-actions um-auto-13">
                  <div className="flex items-center justify-center gap-2">
                    <Button variant="row"
                      bare
                      type="button"
                      className="units-action-btn bravo-um-edit um-btn-edit"
                      dataAttrs={{ 'data-tooltip': 'تعديل بيانات الوحدة' }}
                      onClick={() => openEdit(u)}
                    >
                      <Pencil size={17} />
                      <span>تعديل</span>
                    </Button>
                    <Button variant="row"
                      bare
                      type="button"
                      className="units-action-btn bravo-um-delete um-btn-delete"
                      dataAttrs={{ 'data-tooltip': 'حذف الوحدة' }}
                      onClick={() => setDeleteTarget(u)}
                    >
                      <Trash2 size={17} />
                      <span>حذف</span>
                    </Button>
                  </div>
                </TD>
                      </TR>
                    );
                  })}
                </TBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-16">
              <span
                className="w-16 h-16 dsr-card flex items-center justify-center mx-auto mb-4 um-auto-23"
                
              >
                <Package size={30} />
              </span>
              <p className="font-extrabold um-auto-24" >
                {search ? 'لا توجد وحدات مطابقة للبحث' : 'لا توجد وحدات. أضف أول وحدة قياس.'}
              </p>
            </div>
          )}
        </div>

        <div
          className="card-footer flex flex-wrap items-center gap-2 text-xs font-bold um-auto-25"
          
        >
          <Info size={15}   className="um-auto-20" />
          <span>
            رتّب الوحدات بسهم الأعلى/الأسفل حسب ما يناسب شاشاتك، والمعامل الفعلي يُحسب حتى حالة الاحتواء — مثال: «علبة تحتوي
            12 قطعة» معاملها 12. كل التغييرات تُحفظ فوراً محلياً وتظهر في كل شاشات البرنامج.
          </span>
        </div>
      </CardShell>

      {/* مودال إضافة/تعديل */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'تعديل وحدة قياس' : 'إضافة وحدة قياس'}
  subtitle="الاسم والرمز والنوع والفئة"
        icon={Package}
        size="full"
        className="form-tinted"
        footer={
          <>
            <HeaderActionButton
              label="حفظ الوحدة"
              icon={<Check size={20} />}
              color={SC.main}
              colorLight={SC.softer}
              index={0}
              onClick={save}
            />
            <HeaderActionButton
              label="إلغاء"
              icon={<X size={20} />}
              color="var(--um-red-600)"
              colorLight="var(--um-red-100)"
              index={1}
              onClick={() => setModalOpen(false)}
            />
          </>
        }
      >
        <div className="form-grid-2">
          <Field label="اسم الوحدة" className="block mb-2 um-auto-13">
            <TextField
              bare
              type="text"
              
              placeholder="مثال: كيلوجرام"
              value={form.name}
              onChange={(v) => setForm({ ...form, name: v })}
             className="um-auto-13" />
          </Field>
          <Field label="الرمز المختصر" className="block mb-2 um-auto-13">
            <TextField
              bare
              type="text"
              
              placeholder="مثال: كجم"
              value={form.symbol}
              onChange={(v) => setForm({ ...form, symbol: v })}
             className="um-auto-13" />
          </Field>

          <div className="sm:col-span-2 form-group-divider" />

          <Field label="نوع الوحدة" className="sm:col-span-2 mb-3 block">
            <Chips
              options={UNIT_CATEGORY_ORDER.map((c) => ({
                value: c,
                label: UNIT_CATEGORY_LABELS[c],
                icon: CATEGORY_META[c].icon,
              }))}
              value={form.category}
              onChange={(v) => setForm({ ...form, category: v as UnitCategory })}
            />
          </Field>

          <Field label="علاقة الوحدة" className="sm:col-span-2 mb-3 block">
            <Chips
              options={[
                { value: 'base', label: 'أساسية', icon: <Ruler size={15} /> },
                { value: 'factor', label: 'معامل تحويل', icon: <Boxes size={15} /> },
                { value: 'content', label: 'تحتوي على', icon: <Package size={15} /> },
              ]}
              value={form.relationMode}
              onChange={(v) => setForm({ ...form, relationMode: v as RelationMode })}
            />
          </Field>

          <div className="sm:col-span-2 form-group-divider" />

          {form.relationMode === 'base' && (
            <>
              <div
                className="sm:col-span-2 dsr-control p-5 border-2 flex items-start gap-3 font-bold um-auto-26"
                
              >
                <Ruler size={18} className="shrink-0 mt-0.5" />
                <p>
                  هذه الوحدة ستصبح المرجع الأساسي لفئة «{UNIT_CATEGORY_LABELS[form.category]}»، وسيُحسب الجميع بالنسبة
                  لها. إن وُجدت أساسية أخرى في الفئة نفسها ستتوقف عن كونها أساسية.
                </p>
              </div>
              {needsBaseFactor && currentBase && (
                <>
                  <Field label="معامل التحويل للأساسية الحالية" htmlFor="fld-unitsmanagerview-0">
                    <NumberField id="fld-unitsmanagerview-0" placeholder="مثال: 0.5" value={form.factor} onChange={(v) => setForm({ ...form, factor: v })} />
                  </Field>
                  <p className="text-sm font-bold pb-2 um-auto-27" >
                    1 {form.symbol || 'الوحدة'} ={' '}
                    <span className="font-black um-auto-20" >
                      {form.factor || '…'}
                    </span>{' '}
                    × {currentBase.symbol} — وبه تُعاد معايرة بقية وحدات الفئة
                  </p>
                </>
              )}
            </>
          )}

          {form.relationMode === 'factor' && (
            <>
              <Field label="معامل التحويل للأساسية" htmlFor="fld-unitsmanagerview-1">
                <NumberField id="fld-unitsmanagerview-1" placeholder="مثال: 0.001" value={form.factor} onChange={(v) => setForm({ ...form, factor: v })} />
              </Field>
              <p className="text-sm font-bold pb-2 um-auto-27" >
                1 {form.symbol || 'الوحدة'} ={' '}
                <span className="font-black um-auto-20" >
                  {form.factor || '…'}
                </span>{' '}
                × {baseUnitOf(form.category)?.symbol || 'الأساسية'}
              </p>
            </>
          )}

          {form.relationMode === 'content' && (
            <>
              <Field label="تحتوي على عدد من" htmlFor="fld-unitsmanagerview-2">
                <NumberField id="fld-unitsmanagerview-2" placeholder="مثال: 12" value={form.contentQuantity} onChange={(v) => setForm({ ...form, contentQuantity: v })} />
              </Field>
              <div className="input-group">
                <Select
                  label="نوع المحتوى"
                  placeholder="اختر الوحدة المحتواة..."
                  options={units
                    .filter((u) => u.id !== editingId)
                    .map((u) => ({
                      value: u.id,
                      label: `${u.name} (${u.symbol}) — ${UNIT_CATEGORY_LABELS[u.category]}`,
                    }))}
                  value={form.contentUnitId}
                  onChange={(v) => setForm({ ...form, contentUnitId: v })}
                />
              </div>
              <p
                className="sm:col-span-2 font-bold text-center mt-3 um-auto-28"
                
              >
                مثال: العلبة تحتوي 12 قطعة (عدد)، أو تحتوي 500 جم (وزن/حجم).
              </p>
            </>
          )}

          {form.category === 'count' && (
            <>
              <div className="sm:col-span-2 form-group-divider" />
              <Field label="وزن / حجم العبوة الواحدة" className="sm:col-span-2 dsr-control p-5 border-2 um-auto-29 mb-3 block text-center font-black um-auto-30">
                <div className="flex justify-center">
                  <Chips
                    options={[
                      { value: 'no', label: 'بدون وزن', icon: <Package size={15} /> },
                      { value: 'yes', label: 'له وزن للعبوة الواحدة', icon: <Weight size={15} /> },
                    ]}
                    value={form.perUnit ? 'yes' : 'no'}
                    onChange={(v) => setForm({ ...form, perUnit: v === 'yes' })}
                  />
                </div>
              </Field>

              {form.perUnit && (
                <>
                  <Field label="وزن / حجم كل عبوة أو قطعة" htmlFor="fld-unitsmanagerview-3">
                    <NumberField id="fld-unitsmanagerview-3" placeholder="مثال: 0.25" value={form.perUnitQty} onChange={(v) => setForm({ ...form, perUnitQty: v })} />
                  </Field>
                  <div className="input-group">
                    <Select
                      label="وحدة الوزن / الحجم"
                      placeholder="اختر الوحدة..."
                      options={units
                        .filter((u) => (u.category === 'weight' || u.category === 'volume') && u.id !== editingId)
                        .map((u) => ({
                          value: u.id,
                          label: `${u.name} (${u.symbol})${u.isBase ? ' — أساسية' : ''}`,
                        }))}
                      value={form.perUnitUnitId}
                      onChange={(v) => setForm({ ...form, perUnitUnitId: v })}
                    />
                  </div>
                </>
              )}

              {form.perUnit &&
                (() => {
                  const c = unitById(form.contentUnitId);
                  if (form.relationMode === 'content' && c && c.category === 'count') {
                    return (
                      <p
                        className="sm:col-span-2 font-bold text-center mt-3 um-auto-31"
                        
                      >
                        هو وزن القطعة الواحدة داخل العبوة ({c.name})، ويُحسب إجمالي العبوة = عددها × هذا
                        الوزن.
                      </p>
                    );
                  }
                  return null;
                })()}
            </>
          )}

          {preview.main && (
            <div
              className="sm:col-span-2 dsr-control p-4 border-2 um-auto-32"
              
            >
              <p
                className="flex items-center gap-1.5 text-xs font-black mb-2 um-auto-33"
                
              >
                <Boxes size={16}   className="um-auto-20" />
                المعاينة
              </p>
              <p
                lang="en"
                dir="ltr"
                className="font-black text-center py-3 px-3 dsr-control border-2 um-auto-34"
                
              >
                {preview.main}
              </p>
              {preview.sub && (
                <p
                  lang="en"
                  dir="ltr"
                  className="font-black text-center mt-2.5 um-auto-35"
                  
                >
                  {preview.sub}
                </p>
              )}
            </div>
          )}

          <p className="sm:col-span-2 font-bold um-auto-36" >
            كل وحدة من فئة: وزن (كجم/جم/طن)، حجم (لتر/مل)، أو عدد (قطعة/علبة/كرتونة). وحدة العدد يمكن ربطها بمحتوى
            (مثال: العلبة تحتوي 12 قطعة أو 25 كجم) أو بوزنٍ لكل عبوة، ويُحسب إجمالي الوزن.
          </p>
        </div>
      </Modal>

      {/* تأكيد الحذف */}
      <DeleteConfirm
        isOpen={!!deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={remove}
        title="حذف وحدة قياس"
        headline={`«${deleteTarget?.name}» (${deleteTarget?.symbol})`}
        effect={
          deleteTarget?.isBase
            ? 'هيختفي نهائيًا، وسيتم اختيار وحدة أساسية أخرى في فئتها.'
            : 'ستُحذف نهائيًا ولن تظهر في أي شاشة بعد الآن. الوحدات المرتبطة بها كمحتوى ستُفصل.'
        }
        warning="الإجراء ده ما بيتترجعش."
      />

      {/* تأكيد استعادة الافتراضي */}
      <DeleteConfirm
        isOpen={confirmReset}
        onCancel={() => setConfirmReset(false)}
        onConfirm={resetAll}
        title="استعادة الوحدات الافتراضية"
        headline="كل الوحدات الحالية"
        effect="ستُحذف نهائيًا وترجع الوحدات الافتراضية: كجم، جم، طن، لتر، مل، قطعة، علبة، كرتونة."
        warning="الإجراء ده ما بيتترجعش."
        confirmLabel="استعادة"
      />
    </div>
  );
}
