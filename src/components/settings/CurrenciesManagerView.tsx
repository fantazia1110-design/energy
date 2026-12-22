'use client';
import { Field } from '@/design/system';
import StatRow from '@/design/primitives/StatRow';
import SettingsCardHead from './SettingsCardHead';
import DeleteConfirm from '@/design/primitives/overlay/DeleteConfirm';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { formatDateTime } from '@/lib/display-format';
import {
  Boxes,
  Coins,
  Check,
  Droplets,
  GripVertical,
  Hash,
  Info,
  Percent,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Star,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import Modal from '@/design/primitives/overlay/Modal';
import { HeaderActionButton as HeaderActionButton } from '@/design/primitives/Button';
import Select from '@/design/primitives/field/Select';
import { StatCard as StatCard } from '@/design/primitives/Card';
import { TextField } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import { Table, THead, TBody, TR, TH, TD } from '@/design/primitives/Table';
import CountryFlag from '@/design/primitives/CountryFlag';
import FeaturedCurrenciesCard from '@/components/settings/FeaturedCurrenciesCard';
import { useToast } from '@/design/primitives/feedback/Toast';
import { parseLocalizedNumber, formatNumber } from '@/lib/number-format';
import {formatFactor,
  DEFAULT_CURRENCIES,
  saveCurrencies,
  refresh,
  syncCurrenciesToDb,
  currencyById,
  baseCurrencyOf,
  setProgramCurrencyCode,
  setBaseCurrency,
  getProgramCurrencyCode,
  CurrencyOption,
  DEFAULT_CURRENCY_SYMBOL,
} from '@/lib/currencies';
import { CardShell } from '@/design/primitives/Card';

/* هوية القسم — ذهبي (مطابق لشريحة عملة البرنامج في الشاشات).
   القيم كلها في tokens.css؛ هنا مجرد أسماء مركزية تُستخدم في الربط الديناميكي. */
const SC = {
  main: 'var(--cmr-main)',
  deep: 'var(--cmr-deep)',
  bright: 'var(--cmr-bright)',
  light: 'var(--cmr-light)',
  soft: 'var(--cmr-soft)',
  softer: 'var(--cmr-softer)',
  pale: 'var(--cmr-pale)',
};

interface CurrencyDraft {
  code: string;
  nameAr: string;
  nameEn: string;
  symbol: string;
  rate: string;
  isDefault: boolean;
  isActive: boolean;
}

function emptyDraft(): CurrencyDraft {
  return { code: '', nameAr: '', nameEn: '', symbol: '', rate: '', isDefault: false, isActive: true };
}

/* القيمة المعروضة هي السعر المخزّن نفسه دائمًا: «قيمة 1 وحدة مقابل عملة
   البرنامج» — تُعاد معايرته عند تغيير الأساسية، فلا قلب إضافي عند العرض
   (كان الجدول يعرض مقلوب السعر لو الأساسية غير الجنيه، فيختلف عن حقل
   التعديل وبطاقة العملة المميزة ويُفسد أي تصحيح يدوي). */
function displayedRate(c: CurrencyOption, _list?: CurrencyOption[]): number {
  if (c.isDefault) return 1;
  const cRate = parseLocalizedNumber(c.rate || '1');
  return Number.isFinite(cRate) && cRate > 0 ? cRate : NaN;
}

function draftFromCurrency(c: CurrencyOption): CurrencyDraft {
  return {
    code: c.code,
    nameAr: c.name?.ar ?? '',
    nameEn: c.name?.en ?? '',
    symbol: c.symbol,
    rate: String(c.rate ?? ''),
    isDefault: Boolean(c.isDefault),
    isActive: c.isActive !== false,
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
            className={`bravo-cm-cat-btn flex items-center gap-2 px-5 py-2.5 dsr-control font-bold border-2 transition-all duration-[var(--ds-t-0p2)] cursor-pointer${
              active ? ' bravo-cm-cat-btn--active' : ''
            }`}
          >
            {o.icon}
            {o.label}
          </Button>
        );
      })}
    </div>
  );
}

export default function CurrenciesManagerView() {
  const toast = useToast();
  const [currencies, setCurrencies] = useState<CurrencyOption[]>(DEFAULT_CURRENCIES);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CurrencyDraft>(emptyDraft());
  const [deleteTarget, setDeleteTarget] = useState<CurrencyOption | null>(null);
  const [programCode, setProgramCode] = useState('EGP');
  const [typeFilter, setTypeFilter] = useState<'all' | 'default' | 'secondary'>('all');
  const [sortBy, setSortBy] = useState<'default' | 'highest' | 'lowest' | 'az'>('default');
  const [confirmReset, setConfirmReset] = useState(false);
  const [updatingRates, setUpdatingRates] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragPointer, setDragPointer] = useState<number | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const overRef = useRef<{ id: string; lower: boolean } | null>(null);
  const updatingRatesRef = useRef(false);
  /* لا حفظ/حذف/ترتيب قبل تحميل القائمة المحفوظة — القائمة الابتدائية
     افتراضية، والحفظ بها يمسح عملات المستخدم المحفوظة. */
  const [loaded, setLoaded] = useState(false);
  const loadedRef = useRef(false);
  const guardLoaded = (): boolean => {
    if (loadedRef.current) return true;
    toast.warning('جارٍ التحميل', 'انتظر تحميل العملات المحفوظة قبل التعديل.');
    return false;
  };
  /* مزامنة الخادم: الفشل يُنبَّه ولا يمر صامتًا خلف رسالة نجاح */
  const syncOrWarn = (list: CurrencyOption[], deleteMissing = false) => {
    void syncCurrenciesToDb(list, deleteMissing).then((ok) => {
      if (!ok) {
        toast.warning(
          'حُفظ محليًا فقط',
          'تعذّرت مزامنة العملات مع الخادم — تحقق من الاتصال وتسجيل الدخول، وستبقى القيم على هذا الجهاز.',
        );
      }
    });
  };

  const reorder = (drag: string, target: string, after: boolean) => {
    if (!guardLoaded() || drag === target) return;
    const di = currencies.findIndex((c) => c.id === drag);
    const ti = currencies.findIndex((c) => c.id === target);
    if (di < 0 || ti < 0) return;
    const next = [...currencies];
    const [it] = next.splice(di, 1);
    const ni = next.findIndex((c) => c.id === target);
    next.splice(ni + (after ? 1 : 0), 0, it);
    const resourced = next.map((c, i) => ({ ...c, sortOrder: i }));
    saveCurrencies(resourced);
    setCurrencies(resourced);
    syncOrWarn(resourced);
  };

  const startDrag = (e: React.PointerEvent<HTMLButtonElement>, id: string) => {
    if (e.button !== 0) return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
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
      const row = el?.closest?.('[data-currency-row]') as HTMLElement | null;
      const id = row?.dataset.currencyRow ?? null;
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
  }, [dragPointer, dragId, currencies]);

  useEffect(() => {
    const list = refresh();
    const pc = getProgramCurrencyCode();
    Promise.resolve().then(() => {
      setCurrencies(list);
      setProgramCode(pc);
      loadedRef.current = true;
      setLoaded(true);
      void updateRates(true, list, pc);
    });
    /* تحديث تلقائي فوري لحظة فتح الشاشة + تجديد دوري كل دقيقة */
    const timer = window.setInterval(() => {
      const l = refresh();
      void updateRates(true, l, getProgramCurrencyCode());
    }, 60000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stats = useMemo(() => {
    const total = currencies.length;
    const active = currencies.filter((c) => c.isActive !== false).length;
    const defaults = currencies.filter((c) => c.isDefault).length;
    const secondary = total - defaults;
    const top = currencies.reduce<CurrencyOption | null>((best, c) => {
      const r = displayedRate(c, currencies);
      if (!Number.isFinite(r) || r <= 0) return best;
      if (!best) return c;
      const br = displayedRate(best, currencies);
      return r > br ? c : best;
    }, null);
    const lowest = currencies.reduce<CurrencyOption | null>((best, c) => {
      const r = displayedRate(c, currencies);
      if (!Number.isFinite(r) || r <= 0) return best;
      if (!best) return c;
      const br = displayedRate(best, currencies);
      return r < br ? c : best;
    }, null);
    return { total, active, defaults, secondary, top, lowest };
  }, [currencies]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = currencies.filter((c) => {
      if (typeFilter === 'default' && !c.isDefault) return false;
      if (typeFilter === 'secondary' && c.isDefault) return false;
      if (!q) return true;
      return (
        c.code.toLowerCase().includes(q) ||
        (c.name?.ar ?? '').toLowerCase().includes(q) ||
        (c.name?.en ?? '').toLowerCase().includes(q)
      );
    });

    return list.sort((a, b) => {
      if (sortBy === 'highest') {
        const ra = displayedRate(a, currencies);
        const rb = displayedRate(b, currencies);
        return (Number.isFinite(rb) ? rb : 0) - (Number.isFinite(ra) ? ra : 0);
      }
      if (sortBy === 'lowest') {
        const ra = displayedRate(a, currencies);
        const rb = displayedRate(b, currencies);
        return (Number.isFinite(ra) ? ra : 0) - (Number.isFinite(rb) ? rb : 0);
      }
      if (sortBy === 'az') {
        return (a.name?.ar || a.code).localeCompare(b.name?.ar || b.code, 'ar');
      }
      return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
    });
  }, [currencies, search, typeFilter, sortBy]);

  const openAdd = () => {
    if (!guardLoaded()) return;
    setForm(emptyDraft());
    setEditingId(null);
    setModalOpen(true);
  };

  const openEdit = (c: CurrencyOption) => {
    if (!guardLoaded()) return;
    setForm(draftFromCurrency(c));
    setEditingId(c.id);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingId(null);
  };

  const save = () => {
    if (!guardLoaded()) return;
    const code = form.code.trim().toUpperCase();
    if (!code) {
      toast.warning('الكود مطلوب', 'أدخل كود العملة (مثال: EGP).');
      return;
    }
    if (!form.nameAr.trim()) {
      toast.warning('الاسم مطلوب', 'أدخل اسم العملة بالعربية.');
      return;
    }
    if (!form.symbol.trim()) {
      toast.warning('الرمز مطلوب', 'أدخل رمز/اختصار العملة.');
      return;
    }
    if (!form.isDefault) {
      const rate = parseLocalizedNumber(form.rate);
      if (!Number.isFinite(rate) || rate <= 0) {
        toast.warning('سعر صرف غير صحيح', 'أدخل سعر صرف أكبر من صفر مقابل عملة البرنامج.');
        return;
      }
    }
    const rateValue = form.isDefault ? '1' : String(parseLocalizedNumber(form.rate));

    const codeDup = currencies.find(
      (c) => c.code.trim().toLowerCase() === code.toLowerCase() && c.id !== editingId
    );
    if (codeDup) {
      toast.warning('رمز مكرر', `يوجد عملة بنفس الكود «${code}» مسبقاً.`);
      return;
    }

    const editingCurrent = editingId ? currencies.find((c) => c.id === editingId) : undefined;
    if (editingCurrent?.isDefault && !form.isDefault) {
      toast.warning('عملة البرنامج مطلوبة', 'لا يمكن إلغاء الأساسية الحالية — عيّن عملة أخرى كأساسية أولاً.');
      return;
    }
    /* سعر العملة الجديدة/المعدّلة مقابل الأساسية الحالية — به تُعاد معايرة
       بقية الأسعار لو أصبحت هي الأساسية، وإلا تبقى الأسعار على أساس قديم. */
    const becomingDefault = form.isDefault && !editingCurrent?.isDefault;
    const divisor = becomingDefault
      ? parseLocalizedNumber(form.rate || editingCurrent?.rate || '')
      : NaN;
    if (becomingDefault && (!Number.isFinite(divisor) || divisor <= 0)) {
      toast.warning('سعر صرف مطلوب', 'أدخل سعر هذه العملة مقابل عملة البرنامج الحالية قبل تعيينها أساسية.');
      return;
    }

    const cleaned: CurrencyOption[] = currencies.map((c) => ({ ...c }));

    if (editingId) {
      const idx = cleaned.findIndex((c) => c.id === editingId);
      if (idx >= 0) {
        cleaned[idx] = {
          ...cleaned[idx],
          code,
          name: { ar: form.nameAr, en: form.nameEn || undefined },
          symbol: form.symbol,
          rate: rateValue,
          isDefault: form.isDefault,
          isActive: form.isActive,
        };
        if (form.isDefault) {
          cleaned.forEach((c) => (c.isDefault = c.id === editingId));
          setProgramCurrencyCode(code);
        }
      }
    } else {
      const newC: CurrencyOption = {
        id: `c-${Date.now()}`,
        code,
        name: { ar: form.nameAr, en: form.nameEn || undefined },
        symbol: form.symbol,
        rate: rateValue,
        isDefault: form.isDefault,
        isActive: form.isActive,
      };
      cleaned.push(newC);
      if (form.isDefault) {
        cleaned.forEach((c) => (c.isDefault = c.id === newC.id));
        setProgramCurrencyCode(code);
      }
    }

    if (becomingDefault) {
      for (const c of cleaned) {
        if (c.isDefault) continue;
        const r = parseLocalizedNumber(c.rate || '1');
        if (Number.isFinite(r) && r > 0) c.rate = String(r / divisor);
      }
    }
    saveCurrencies(cleaned);
    setCurrencies(refresh());
    syncOrWarn(cleaned);
    closeModal();
    toast.success(editingId ? 'تم تعديل العملة' : 'تمت إضافة العملة', `${code} (${form.symbol})`);
  };

  const remove = () => {
    if (!deleteTarget || !guardLoaded()) return;
    if (deleteTarget.isDefault) {
      toast.warning('لا يمكن الحذف', 'لا يمكن حذف عملة البرنامج الأساسية. اختر عملة أخرى كأساسية أولاً.');
      setDeleteTarget(null);
      return;
    }
    const next = currencies.filter((c) => c.id !== deleteTarget.id);
    saveCurrencies(next);
    setCurrencies(refresh());
    syncOrWarn(next, true);
    setDeleteTarget(null);
    toast.success('تم حذف العملة', `حُذفت عملة «${deleteTarget.code}» بنجاح.`);
  };

  const makeDefault = (c: CurrencyOption) => {
    if (c.isDefault || !guardLoaded()) return;
    /* مسار مركزي واحد: إعادة معايرة الأسعار على أساس العملة المختارة + حفظ + مزامنة */
    const next = setBaseCurrency(c.code, (ok) => {
      if (!ok) {
        toast.warning(
          'حُفظ محليًا فقط',
          'تعذّرت مزامنة العملات مع الخادم — تحقق من الاتصال وتسجيل الدخول، وستبقى القيم على هذا الجهاز.',
        );
      }
    });
    if (!next) {
      toast.warning('تعذر التعيين', 'سعر صرف هذه العملة غير صالح — حدّث الأسعار أولاً.');
      return;
    }
    setProgramCode(c.code);
    setCurrencies(next);
    toast.success('تم التعيين', `${c.code} أصبحت عملة البرنامج.`);
    /* إعادة حساب حقيقية فورية للأسعار على أساس العملة المختارة */
    void updateRates(true, next, c.code);
  };

  const resetAll = () => {
    if (!guardLoaded()) return;
    const next = DEFAULT_CURRENCIES.map((c) => ({ ...c }));
    saveCurrencies(next);
    setProgramCurrencyCode('EGP');
    setProgramCode('EGP');
    setCurrencies([...next]);
    syncOrWarn(next, true);
    setConfirmReset(false);
    toast.success('تمت الاستعادة', 'عادت العملات إلى القيم الافتراضية.');
  };

async function updateRates(silent = false, srcList?: CurrencyOption[], srcBase?: string) {
    if (updatingRatesRef.current) {
      if (!silent) toast.info('جارٍ التحديث', 'التحديث قيد التنفيذ — انتظر لحظات وأعد المحاولة.');
      return;
    }
    const list = srcList ?? currencies;
    const base = srcBase ?? programCode;
    updatingRatesRef.current = true;
    setUpdatingRates(true);

    /* الخطوة الوحيدة القابلة للفشل: جلب الأسعار من الخادم */
    let rateMap: Record<string, number> | null = null;
    let reason = '';
    try {
      const res = await fetch(`/api/rates?base=${base}`);
      if (!res.ok) reason = `HTTP ${res.status}`;
      else {
        const data = await res.json();
        if (data?.rates && typeof data.rates === 'object') rateMap = data.rates;
        else reason = 'empty';
      }
    } catch (e) {
      reason = e instanceof Error ? e.message : 'unknown';
    }
    if (!rateMap) {
      updatingRatesRef.current = false;
      setUpdatingRates(false);
      if (!silent) {
        toast.error('تعذّر التحديث', `فشل الاتصال بمزود الأسعار (${reason}). تحقق من الاتصال وحاول مجدداً.`);
      }
      return;
    }

    /* ادمج في القائمة الحالية لحظة التطبيق حتى لا تُدهس تعديلات أثناء الجلب،
       ولا تُطبَّق أسعار محسوبة على أساس تغيّر أثناء الجلب. */
    if (getProgramCurrencyCode() !== base) {
      updatingRatesRef.current = false;
      setUpdatingRates(false);
      return;
    }
    const next = refresh().map((c) => {
      if (c.isDefault) return { ...c, rate: '1' };
      const factor = rateMap![c.code];
      if (typeof factor !== 'number' || !Number.isFinite(factor) || factor <= 0) return c;
      return { ...c, rate: String(1 / factor) };
    });
    saveCurrencies(next);
    setProgramCurrencyCode(base);
    setProgramCode(base);
    setCurrencies([...next]);
    syncOrWarn(next);

    const now = formatDateTime(new Date());
    setLastUpdated(now);

    /* إشعار منظم: سعر الصرف (بالجنيه المصري) قبل ← بعد لكل عملة */
    if (!silent) {
      const rows = next.map((c) => {
        const before = displayedRate(c, list);
        const afterN = displayedRate(c, next);
        if (!Number.isFinite(before) || !Number.isFinite(afterN)) return null;
        const same = Math.abs(before - afterN) < 1e-9;
        return (
          <div key={c.id} className="cmr-rate-row">
            <span  className="cmr-auto-1">
              <CountryFlag code={c.code} size={16} title={c.code} />
              <span lang="en" dir="ltr"  className="cmr-auto-2">{c.code}</span>
            </span>
            <span lang="en" dir="ltr" className={`cmr-rate-old${same ? ' is-same' : ''}`}>
              {formatFactor(before)}
              <span  className="cmr-auto-3">←</span>
              <span  className="cmr-auto-2">{formatFactor(afterN)}</span>
            </span>
          </div>
        );
      });
      toast.toast({
        type: 'success',
        title: 'تم تحديث أسعار الصرف',
        duration: 15000,
        message: (
          <div  className="cmr-auto-4">
            <div className="cmr-rate-head">
              <span>سعر الصرف (1 دائمًا بالعملات)</span>
              <span lang="en" dir="ltr"  className="cmr-auto-2">{base}</span>
            </div>
            {rows}
            <div className="cmr-rate-foot">
              <span>آخر تحديث</span>
              <span lang="en" dir="ltr"  className="cmr-auto-5">{now}</span>
            </div>
          </div>
        ),
      });
    }

    updatingRatesRef.current = false;
    setUpdatingRates(false);
  };

  return (
    <div className="cmr-root">
      {/* بطاقة العملة الثانوية المميزة — بنفس تصميم بطاقة التركيبات (FRM-002) */}

{/* بطاقات إحصائيات سريعة — مطابقة لشكل قسم وحدات القياس */}
      {currencies.length > 1 && <FeaturedCurrenciesCard currencies={currencies} baseCode={programCode || 'EGP'} onSelectCode={setProgramCode} onReorder={(next) => { if (!guardLoaded()) return; saveCurrencies(next); setCurrencies(refresh()); syncOrWarn(next); }} />}

            <StatRow>
        <StatCard label="إجمالي العملات" value={stats.total} icon={<Coins size={20} />} index={0} />
        <StatCard
          label="أعلى سعر صرف"
          value={stats.top ? (
            <span  className="cmr-auto-6">
              <CountryFlag code={stats.top.code} size={22} />
              <span dir="ltr" lang="en">{stats.top.code}</span>
            </span>
          ) : '—'}
          subtitle={stats.top ? formatFactor(displayedRate(stats.top, currencies)) : undefined}
          icon={<TrendingUp size={20} />}
         
         
          index={1}
        />
        <StatCard
          label="أقل سعر صرف"
          value={stats.lowest ? (
            <span  className="cmr-auto-6">
              <CountryFlag code={stats.lowest.code} size={22} />
              <span dir="ltr" lang="en">{stats.lowest.code}</span>
            </span>
          ) : '—'}
          subtitle={stats.lowest ? formatFactor(displayedRate(stats.lowest, currencies)) : undefined}
          icon={<TrendingDown size={20} />}
         
         
          index={2}
        />
        <StatCard label="عملة البرنامج" value={<span  className="cmr-auto-6"><CountryFlag code={programCode} size={22} /><span dir="ltr" lang="en">{programCode}</span></span>} icon={<Star size={20} />} index={3} />
      </StatRow>


      <CardShell>
        <SettingsCardHead icon={Coins} title={<>العملات <span>({formatNumber(stats.total, 0)} عملة)</span></>} subtitle={<>إدارة عملات البرنامج وأسعار الصرف • العملة الأساسية تظهر أولاً{lastUpdated ? <> • آخر تحديث: <span lang="en" dir="ltr">{lastUpdated}</span></> : null}</>} actions={<>
            <Button variant="outline"
              bare
              className="cmr-auto-14"
              
              onClick={() => setConfirmReset(true)}
              disabled={!loaded}
            >
              <RotateCcw size={15} />
              استعادة الافتراضية
            </Button>
            <Button variant="outline"
              bare
              className="cmr-auto-14"
              
              onClick={() => updateRates()}
              disabled={updatingRates || !loaded}
            >
              <RefreshCw size={15} className={updatingRates ? 'animate-spin' : ''} />
              تحديث الأسعار الآن
            </Button>
            <Button variant="primary"
              bare
              className="cmr-auto-15"
              onClick={openAdd}
              disabled={!loaded}
              
            >
              <Plus size={15} />
              إضافة عملة
            </Button>
        </>} />

        {/* شريط البحث والفلاتر */}
        <div className="card-body flex flex-wrap items-center justify-between gap-3 border-b cmr-auto-16" >
          <div className="relative flex-1 min-w-[var(--p-px-240)]">
            <Search
              size={16}
              className="absolute top-1/2 -translate-y-1/2 cmr-auto-17"
              
            />
            <TextField
              bare
              type="text"
              
              placeholder="ابحث عن عملة بالكود أو الاسم..."
              value={search}
              onChange={setSearch}
              className="cmr-auto-18"
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Chips
              options={[
                { value: 'all', label: `الكل (${stats.total})`, icon: <Boxes size={15} /> },
                { value: 'default', label: `عملة البرنامج (${stats.defaults})`, icon: <Star size={15} /> },
                { value: 'secondary', label: `ثانوية (${stats.secondary})`, icon: <Percent size={15} /> },
              ]}
              value={typeFilter}
              onChange={(v) => setTypeFilter(v as 'all' | 'default' | 'secondary')}
            />
            <Select
              value={sortBy}
              onChange={(v) => setSortBy(v as any)}
              options={[
                { value: 'default', label: 'الترتيب الافتراضي' },
                { value: 'highest', label: 'السعر: الأعلى إلى الأقل' },
                { value: 'lowest', label: 'السعر: الأقل إلى الأعلى' },
                { value: 'az', label: 'ترتيب أبجدي (أ-ي)' },
              ]}
            />
          </div>
        </div>

        <div className="card-body p-0">
          {filtered.length ? (
            <div className="overflow-x-auto">
              <Table className="table units-table cmr-auto-19" >
                <THead>
                  <TR>
                    <TH  className="cmr-auto-20">الترتيب</TH>
                    <TH  className="cmr-auto-21">الكود</TH>
                    <TH  className="cmr-auto-21">الاسم</TH>
                    <TH  className="cmr-auto-21">الرمز</TH>
                    <TH  className="cmr-auto-21">
                      <span className="inline-flex items-center gap-1.5">
                        <span>سعر الصرف (1 دائمًا بالعملات)</span>
                        <span lang="en" dir="ltr" className="text-xs font-bold px-2 py-0.5 dsr-pill cmr-auto-22" >
                          {programCode}
                        </span>
                      </span>
                    </TH>
                    <TH  className="cmr-auto-21">النوع</TH>
                    <TH  className="rm-col-actions cmr-auto-21">الإجراءات</TH>
                  </TR>
                </THead>
                <TBody>
                  {filtered.map((c, idx) => (
                    <TR
                      key={c.id}
                      data-currency-row={c.id}
                      className={`bravo-cm-row cmr-currency-row transition-colors duration-[var(--ds-t-0p15)]${
                        dragId ? ' bravo-cm-row--dragging' : ''
                      }${dragId === c.id ? ' is-dragging' : ''}${
                        overId === c.id && dragId && overId !== dragId ? ' is-drop-target' : ''
                      }${overId === c.id && dragId && overId === dragId ? ' is-drop-self' : ''}${
                        idx % 2 === 1 ? ' is-odd' : ''
                      }`}
                    >
                      <TD  className="cmr-auto-21">
                        <div className="flex items-center justify-center">
                          <Button
                            bare
                            type="button"
                            title="اسحب لإعادة الترتيب"
                            ariaLabel="اسحب لإعادة الترتيب"
                            onPointerDown={(e) => startDrag(e, c.id)}
                            className={`cmr-drag-handle w-9 h-9 dsr-chip border-2 flex items-center justify-center transition-all duration-[var(--ds-t-0p15)] ${
                              dragId === c.id ? 'is-dragging cursor-grabbing' : 'cursor-grab'
                            }`}
                          >
                            <GripVertical size={18} />
                          </Button>
                        </div>
                      </TD>
                      <TD  className="cmr-auto-21">
                        <span className="inline-flex items-center justify-center gap-1.5">
                          <CountryFlag code={c.code} size={18} />
                          <span lang="en" dir="ltr" className="font-black cmr-auto-8" >
                            {c.code}
                          </span>
                        </span>
                      </TD>
                      <TD  className="cmr-auto-21">
                        <span className="inline-flex items-center justify-center gap-2">
                          <CountryFlag code={c.code} size={22} title={c.code} />
                          <span className="font-black cmr-auto-8" >
                            {c.name?.ar}
                          </span>
                        </span>
                        {c.name?.en ? (
                          <span lang="en" dir="ltr" className="block text-xs font-bold cmr-auto-23" >
                            {c.name.en}
                          </span>
                        ) : null}
                      </TD>
                      <TD  className="cmr-auto-21">
                        <span lang="en" dir="ltr" className="font-black cmr-auto-24" >
                          {c.symbol}
                        </span>
                      </TD>
                      <TD  className="cmr-auto-21">
                        <span lang="en" dir="ltr" className="font-black cmr-auto-8" >
                          {formatFactor(displayedRate(c, currencies))}
                        </span>
                      </TD>
                      <TD  className="cmr-auto-21">
                        {c.isDefault ? (
                          <span
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 dsr-control text-sm font-black cmr-auto-25"
                            
                          >
                            <Star size={15} />
                            عملة البرنامج
                          </span>
                        ) : (
                          <Button variant="row"
                            bare
                            type="button"
                            className="bravo-cm-default-btn cmr-set-default-btn units-action-btn"
                            dataAttrs={{ 'data-tooltip': 'تعيين كعملة البرنامج' }}
                            onClick={() => makeDefault(c)}
                          >
                            <Star size={15} />
                            <span>تعيين</span>
                          </Button>
                        )}
                      </TD>
                      <TD  className="rm-col-actions cmr-auto-21">
                        <div className="flex items-center justify-center gap-2">
                          <Button variant="row"
                            bare
                            type="button"
                            className="units-action-btn cmr-btn-edit"
                            dataAttrs={{ 'data-tooltip': 'تعديل العملة' }}
                            onClick={() => openEdit(c)}
                          >
                            <Pencil size={17} />
                            <span>تعديل</span>
                          </Button>
                          <Button variant="row"
                            bare
                            type="button"
                            className="units-action-btn cmr-btn-delete"
                            dataAttrs={{ 'data-tooltip': 'حذف العملة' }}
                            onClick={() => setDeleteTarget(c)}
                          >
                            <Trash2 size={17} />
                            <span>حذف</span>
                          </Button>
                        </div>
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-16">
              <span
                className="w-16 h-16 dsr-card flex items-center justify-center mx-auto mb-4 cmr-auto-26"
                
              >
                <Coins size={30} />
              </span>
              <p className="font-extrabold cmr-auto-8" >
                {search ? 'لا توجد عملات مطابقة للبحث' : 'لا توجد عملات. أضف أول عملة.'}
              </p>
            </div>
          )}
        </div>

        <div
          className="card-footer flex flex-wrap items-center gap-2 text-xs font-bold cmr-auto-27"
          
        >
          <Info size={15} className="cmr-auto-24" />
          <span>
            العملة الأساسية (عملة البرنامج) تُستخدم في التنسيق والعرض في كل شاشات البرنامج، وأسعار الصرف تُحسب
            مقابلها. كل التغييرات تُحفظ فوراً.
          </span>
        </div>
      </CardShell>

      <Modal
        isOpen={modalOpen}
        onClose={closeModal}
        title={editingId ? 'تعديل عملة' : 'إضافة عملة'}
  subtitle="الاسم والرمز والتحويل"
        icon={Coins}
        size="sm"
        className="form-tinted"
        footer={
          <>
            <HeaderActionButton
              label="حفظ العملة"
              icon={<Check size={20} />}
              color={SC.main}
              colorLight={SC.softer}
              index={0}
              onClick={save}
            />
            <HeaderActionButton
              label="إلغاء"
              icon={<X size={20} />}
              color="var(--cmr-red-600)"
              colorLight="var(--cmr-red-100)"
              index={1}
              onClick={closeModal}
            />
          </>
        }
      >
        <div className="form-grid-2">
          <Field label="كود العملة (ISO)" className="block mb-2 cmr-auto-21">
            <TextField
              bare
              type="text"
              lang="en"
              dir="ltr"
              className="cmr-auto-28"
              placeholder="EGP"
              value={form.code}
              onChange={(v) => setForm({ ...form, code: v.toUpperCase() })}
            />
          </Field>
          <Field label="الرمز / الاختصار" className="block mb-2 cmr-auto-21">
            <TextField
              bare
              type="text"
              lang="en"
              dir="ltr"
              className="cmr-auto-21"
              placeholder={DEFAULT_CURRENCY_SYMBOL}
              value={form.symbol}
              onChange={(v) => setForm({ ...form, symbol: v })}
            />
          </Field>

          <div className="sm:col-span-2 form-group-divider" />

          <Field label="الاسم بالعربية" className="block mb-2 cmr-auto-21">
            <TextField
              bare
              type="text"
              className="cmr-auto-21"
              placeholder="جنيه مصري"
              value={form.nameAr}
              onChange={(v) => setForm({ ...form, nameAr: v })}
            />
          </Field>
          <Field label="الاسم بالإنجليزية" className="block mb-2 cmr-auto-21">
            <TextField
              bare
              type="text"
              lang="en"
              dir="ltr"
              className="cmr-auto-21"
              placeholder="Egyptian Pound"
              value={form.nameEn}
              onChange={(v) => setForm({ ...form, nameEn: v })}
            />
          </Field>

          <div className="sm:col-span-2 form-group-divider" />

          <Field label="سعر الصرف مقابل عملة البرنامج" className="block mb-2 cmr-auto-21">
            <TextField
              bare
              type="text"
              inputMode="decimal"
              lang="en"
              dir="ltr"
              className="cmr-auto-29"
              placeholder="1"
              value={form.isDefault && editingId && currencies.find((c) => c.id === editingId)?.isDefault ? '1' : form.rate}
              disabled={form.isDefault && !!editingId && !!currencies.find((c) => c.id === editingId)?.isDefault}
              onChange={(v) => setForm({ ...form, rate: v })}
            />
            {form.isDefault && (
              <p className="text-xs font-bold text-center mt-1 cmr-auto-24" >
                {editingId && currencies.find((c) => c.id === editingId)?.isDefault
                  ? 'سعر عملة البرنامج ثابت = 1'
                  : 'أدخل سعرها مقابل عملة البرنامج الحالية — به تُعاد معايرة بقية الأسعار'}
              </p>
            )}
          </Field>
          <Field label="نوع العملة" className="flex flex-col gap-2 justify-end items-center pb-1 block mb-1">
            <Button
              bare
              type="button"
              onClick={() => setForm({ ...form, isDefault: !form.isDefault })}
              className={`cmr-default-toggle inline-flex items-center gap-2 px-4 py-2 dsr-control font-black border-2 transition-all ${
                form.isDefault ? 'is-default text-[color:var(--sys-surface)]' : 'text-[color:var(--c-stone-600)]'
              }`}
            >
              <Star size={16} />
              {form.isDefault ? 'عملة البرنامج' : 'عملة ثانوية'}
            </Button>
          </Field>

          <p
            className="sm:col-span-2 font-bold text-center cmr-auto-30"
            
          >
            عند تعيين عملة «عملة البرنامج»، تُستخدم في كل شاشات البرنامج (التنسيق، التقارير، والطباعة) وتُحفظ
            تفضيلاتك محلياً لتبقى كما هي في زيارتك القادمة.
          </p>
        </div>
      </Modal>

      <DeleteConfirm
        isOpen={!!deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={remove}
        title="حذف عملة"
        headline={`«${deleteTarget?.name?.ar}» (${deleteTarget?.code})`}
        effect="لن تظهر العملة في أي شاشة بعد الحذف، ولن تتأثر المعاملات المسجلة سابقاً بها."
        warning="الإجراء ده ما بيتترجعش."
      />

      {/* تأكيد استعادة الافتراضي */}
      <DeleteConfirm
        isOpen={confirmReset}
        onCancel={() => setConfirmReset(false)}
        onConfirm={resetAll}
        title="استعادة العملات الافتراضية"
        headline="كل العملات الحالية"
        effect="ستُحذف نهائيًا وترجع العملات الافتراضية: جنيه مصري، ريال سعودي، درهم إماراتي، دولار أمريكي، يورو."
        warning="الإجراء ده ما بيتترجعش."
        confirmLabel="استعادة"
      />
    </div>
  );
}
