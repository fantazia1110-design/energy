'use client';

import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, CheckCircle, ChevronDown, Plus, Save, Search, X } from 'lucide-react';
import { BlockRenderer } from '@/design/blocks';
import { Field as Field } from '@/design/primitives/field/Field';
import { TextField } from '@/design/primitives/Field';
import { Button } from '@/design/primitives/Button';
import { HeaderActionButton as HeaderActionButton } from '@/design/primitives/Button';
import Stable from '@/design/primitives/StableSpan';
import { formatCurrency, resolveUnit } from '@/lib/utils';
import { resolveMaterialLine } from '@/domain/costing/material-line';
import { MoneyAmount as MoneyAmount } from '@/design/primitives/Text';
import { MP_COLORS, DEFAULT_MP_ACCENT } from '@/design/palette/screens/formulas';
import { round2 } from '@/lib/round';

/* ============================================================
 * قوالب مشتركة لاختيار وإضافة الخامات — نفس شكل معمل المنتجات
 * تُستخدم في أي صفحة (المعمل / إضافة وتعديل التركيبات / ...)
 * ============================================================ */

export interface PickerMaterial {
  id: string;
  name: string;
  unit: string;
  price: number;
  category?: string;
}

export interface MaterialSelection {
  matId: string;
  qty: string;
  unit: string;
}

export interface UnitOption {
  value: string;
  label: string;
}

export interface PickerAccent {
  main: string;
  light: string;
  dark: string;
  border: string;
  soft: string;
  text: string;
}

const DEFAULT_ACCENT: PickerAccent = DEFAULT_MP_ACCENT;

/* ============================================================
 * قائمة وحدة مبنية من الصفر — بدون بوابة (portal) وبدون position:fixed:
 * القائمة جزء من الصف نفسه فمستحيل تهرب من الطبقات أو التأثيرات.
 * الخيارات فاتحة بنص غامق — مقروءة في كل الحالات حتى لو فشل أي تنسيق.
 * ============================================================ */
function UnitMenu({
  value,
  options,
  accent,
  onChange,
}: {
  value: string;
  options: UnitOption[];
  accent: PickerAccent;
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [up, setUp] = useState(false);
  const [box, setBox] = useState({ top: 0, left: 0, width: 180 });
  const wrapRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const place = React.useCallback(() => {
    const el = wrapRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const need = Math.min(Math.max(options.length, 1), 5) * 44 + 20;
    const below = window.innerHeight - r.bottom;
    const upNow = below < need + 8 && r.top > need + 8;
    setUp(upNow);
    /* العرض = عرض الزر بالظبط — بدون أي توسيع */
    const w = r.width;
    const left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8));
    setBox({ top: upNow ? r.top - 8 : r.bottom + 6, left, width: w });
  }, [options.length]);

  useLayoutEffect(() => {
    if (!open) return;
    place();
    const onDoc = (e: MouseEvent) => {
      if (
        wrapRef.current &&
        !wrapRef.current.contains(e.target as Node) &&
        menuRef.current &&
        !menuRef.current.contains(e.target as Node)
      )
        setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onScroll = () => place();
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', onScroll);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onScroll);
    };
  }, [open, place]);

  const toggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    setOpen((o) => !o);
  };

  const cur = options.find((o) => o.value === value);

  return (
    <div ref={wrapRef} className="matpick-unit mpa-auto-1" >
      <Button
        bare
        type="button"
        onClick={toggle}
        ariaExpanded={open}
        ariaHasPopup="listbox"
        className="select-trigger mpa-auto-2"
        
      >
        <span className="select-value">{cur ? cur.label : 'الوحدة'}</span>
        <ChevronDown
          size={18}
          className="select-chevron mpa-auto-3"
          
         style={{ ['--mpa-dyn-1' as string]: open ? 'rotate(180deg)' : 'rotate(0deg)' }} />
      </Button>
      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            className="unitmenu-scroll mpa-auto-4"
            
           style={{ ['--mpa-dyn-2' as string]: 'fixed', ['--mpa-dyn-3' as string]: up ? undefined : box.top, ['--mpa-dyn-4' as string]: up ? window.innerHeight - box.top : undefined, ['--mpa-dyn-5' as string]: box.left, ['--mpa-dyn-6' as string]: box.width, ['--mpa-dyn-7' as string]: `linear-gradient(180deg, ${accent.main}, ${accent.light})`, ['--mpa-dyn-8' as string]: `var(--px-2-5) solid ${accent.border}`, ['--mpa-dyn-9' as string]: '0 var(--px-18) var(--px-42) -12px var(--mpm-slate-900-45)' }}>
            {options.map((o) => {
              const on = o.value === value;
              return (
                <Button
                  bare
                  key={o.value}
                  type="button"
                  role="option"
                  ariaSelected={on}
                  onClick={(e) => {
                    e.stopPropagation();
                    onChange(o.value);
                    setOpen(false);
                  }}
                  className="bravo-unit-option mpa-auto-5"
                
                 style={{ ['--mpa-dyn-10' as string]: 'var(--px-1-5) solid var(--mpm-white-40)', ['--mpa-dyn-11' as string]: 'var(--mpm-white)', ['--mpa-dyn-12' as string]: '0 var(--px-1) var(--px-2) var(--mpm-black-30)', ['--bravo-unit-option-bg-idle' as string]: on ? 'var(--mpm-black-22)' : 'transparent', ['--bravo-unit-option-bg-hover' as string]: 'var(--mpm-white-22)' }}>
                  {o.label}
                  {on && <Check size={15} strokeWidth={3.5} />}
                </Button>
              );
            })}
          </div>,
          document.body
        )}
    </div>
  );
}

interface MaterialPickerModalProps {
  title?: string;
  subtitle?: string;
  searchPlaceholder?: string;
  materials: PickerMaterial[];
  /** معرّفات الخامات الموجودة أصلاً في التركيبة (تظهر بالأخضر ولا تُختار) */
  addedIds?: string[];
  unitOptions: UnitOption[];
  /** إظهار محرر الكمية والوحدة ومعاينة التكلفة لكل صف محدد */
  showQtyEditor?: boolean;
  confirmLabel?: (count: number) => string;
  accent?: Partial<PickerAccent>;
  onConfirm: (selections: MaterialSelection[]) => void;
  onClose: () => void;
}

/** نافذة اختيار الخامات — اختيار متعدد مع كمية ووحدة لكل خامة */
export function MaterialPickerModal({
  title = 'إضافة مكونات',
  subtitle = 'حدد خامة أو أكثر ثم أدخل الكمية والوحدة لكل منها',
  searchPlaceholder = 'ابحث عن مادة...',
  materials,
  addedIds = [],
  unitOptions,
  showQtyEditor = true,
  confirmLabel,
  accent: accentProp,
  onConfirm,
  onClose,
}: MaterialPickerModalProps) {
  const A: PickerAccent = { ...DEFAULT_ACCENT, ...(accentProp || {}) };
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('');
  const [multiSel, setMultiSel] = useState<Record<string, { qty: string; unit: string }>>({});

  const cats = useMemo(() => Array.from(new Set(materials.map((m) => m.category || '').filter(Boolean))), [materials]);

  const filtered = useMemo(
    () =>
      materials.filter(
        (m) =>
          (cat === '' || (m.category || '') === cat) &&
          (search.trim() === '' || m.name.includes(search.trim()))
      ),
    [materials, cat, search]
  );

  const toggle = (m: PickerMaterial) => {
    if (addedIds.includes(m.id)) return;
    setMultiSel((prev) => {
      if (prev[m.id]) {
        const next = { ...prev };
        delete next[m.id];
        return next;
      }
      return { ...prev, [m.id]: { qty: '', unit: m.unit } };
    });
  };

  const available = filtered.filter((m) => !addedIds.includes(m.id));
  const allChecked = available.length > 0 && available.every((m) => multiSel[m.id]);
  const selCount = Object.keys(multiSel).length;

  const confirm = () => {
    const sels = Object.entries(multiSel).map(([matId, v]) => ({ matId, qty: v.qty, unit: v.unit }));
    if (sels.length === 0) return;
    onConfirm(sels);
  };

  return (
    <BlockRenderer
      id="overlay"
      variant="dialog"
      isOpen
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      icon={Plus}
      size="full"
      className="form-tinted matpick-modal"
      accent={{ main: A.main, light: A.light, soft: A.soft }}
      footer={
        <>
          <HeaderActionButton
            label={confirmLabel ? confirmLabel(selCount) : `إضافة المحدد (${selCount})`}
            icon={<Plus size={20} />}
            color={A.main}
            colorLight={A.soft}
            index={0}
            onClick={confirm}
            disabled={selCount === 0}
          />
          <HeaderActionButton
            label="إلغاء"
            icon={<X size={20} />}
            color={MP_COLORS.red600}
            colorLight={MP_COLORS.red200}
            index={1}
            onClick={onClose}
          />
        </>
      }
    >
      <div className="matpick" style={{ ['--mp-main' as string]: A.main, ['--mp-light' as string]: A.light, ['--mp-dark' as string]: A.dark, ['--mp-border' as string]: A.border, ['--mp-soft' as string]: A.soft, ['--mp-rowborder' as string]: A.border, ['--mp-track' as string]: A.border, ['--mp-text' as string]: A.text } as React.CSSProperties}>
        <div className="matpick-searchbar my-3 mpa-auto-6"  style={{ ['--mpa-dyn-13' as string]: `var(--px-1-5) solid ${A.border}`, ['--mpa-dyn-14' as string]: `linear-gradient(145deg, ${A.light}, ${A.main})`, ['--mpa-dyn-15' as string]: `0 var(--px-8) var(--px-20) -10px color-mix(in srgb, ${A.main} 55%, transparent), inset 0 var(--px-1) 0 var(--mpm-white-35)` }}>
          <Search size={18}   className="mpa-auto-7" style={{ ['--mpa-dyn-11' as string]: 'var(--mpm-white)' }} />
          <TextField
            plain
            type="text"
            className="matpick-search mpa-auto-8"
            placeholder={searchPlaceholder}
            autoFocus
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            name="matpick-search"
            dataLpIgnore
            dataFormType="other"
            
            value={search}
            onChange={setSearch}
           style={{ ['--mpa-dyn-11' as string]: 'var(--mpm-white)' }} />
          {search && (
            <Button bare type="button" onClick={() => setSearch('')} ariaLabel="مسح البحث"  className="mpa-auto-9" style={{ ['--mpa-dyn-11' as string]: 'var(--mpm-white)', ['--mpa-dyn-16' as string]: 'var(--mpm-red-600)', ['--mpa-dyn-17' as string]: '0 var(--px-2) var(--px-6) var(--mpm-black-25)' }}>
              <X size={15} strokeWidth={3} />
            </Button>
          )}
        </div>
        {cats.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="text-xs font-extrabold mpa-auto-10"  style={{ ['--mpa-dyn-18' as string]: A.dark }}>القسم:</span>
            <Button
              bare
              type="button"
              onClick={() => setCat('')}
              
             className="mpa-auto-11" style={{ ['--mpa-dyn-19' as string]: `var(--px-2) solid ${A.main}`, ['--mpa-dyn-20' as string]: cat === '' ? A.main : 'var(--mpm-white)', ['--mpa-dyn-21' as string]: cat === '' ? 'var(--mpm-white)' : A.dark, ['--mpa-dyn-22' as string]: cat === '' ? `0 var(--px-6) var(--px-14) -5px color-mix(in srgb, ${A.main} 60%, transparent)` : `0 var(--px-3) var(--px-8) -4px color-mix(in srgb, ${A.main} 35%, transparent)` }}>
              الكل ({materials.length})
            </Button>
            {cats.map((c) => (
              <Button
                bare
                type="button"
                key={c}
                onClick={() => setCat(cat === c ? '' : c)}
                
               className="mpa-auto-12" style={{ ['--mpa-dyn-19' as string]: `var(--px-2) solid ${A.main}`, ['--mpa-dyn-23' as string]: cat === c ? A.main : 'var(--mpm-white)', ['--mpa-dyn-24' as string]: cat === c ? 'var(--mpm-white)' : A.dark, ['--mpa-dyn-25' as string]: cat === c ? `0 var(--px-6) var(--px-14) -5px color-mix(in srgb, ${A.main} 60%, transparent)` : `0 var(--px-3) var(--px-8) -4px color-mix(in srgb, ${A.main} 35%, transparent)` }}>
                {c} ({materials.filter((x) => (x.category || '') === c).length})
              </Button>
            ))}
          </div>
        )}
        <Button
          bare
          type="button"
          disabled={available.length === 0}
          onClick={() => {
            if (allChecked) {
              setMultiSel({});
            } else {
              const next: Record<string, { qty: string; unit: string }> = {};
              available.forEach((m) => { next[m.id] = multiSel[m.id] || { qty: '', unit: m.unit }; });
              setMultiSel(next);
            }
          }}
          className="w-full mb-2 px-3 py-2 dsr-control text-sm font-extrabold transition-all duration-[var(--ds-t-0p3)] flex items-center justify-center gap-2 mpa-auto-13"
          
         style={{ ['--mpa-dyn-26' as string]: allChecked ? `linear-gradient(145deg, ${A.light}, ${A.main})` : A.soft, ['--mpa-dyn-27' as string]: allChecked ? 'var(--mpm-white)' : A.main, ['--mpa-dyn-13' as string]: `var(--px-1-5) solid ${A.border}`, ['--mpa-dyn-28' as string]: available.length === 0 ? 'not-allowed' : 'pointer', ['--mpa-dyn-29' as string]: available.length === 0 ? 0.5 : 1, ['--mpa-dyn-30' as string]: allChecked ? `0 var(--px-6) var(--px-14) -6px color-mix(in srgb, ${A.main} 65%, transparent), inset 0 var(--px-1) 0 var(--mpm-white-40)` : 'none' }}>
          <CheckCircle size={16} /> {allChecked ? 'إلغاء تحديد الكل' : `تحديد الكل (${available.length})`}
        </Button>
        <div className="overflow-y-auto space-y-2.5 p-2 matpick-scroll mpa-auto-14" >
          {filtered.map((m) => {
            const isAdded = addedIds.includes(m.id);
            const sel = multiSel[m.id];
            const isSel = !!sel;
            const qtyNum = parseFloat(sel?.qty || '') || 0;
            /* معاينة التكلفة من الوحدة الحالية — وحدة غير معروفة ⇒ لا رقم، لا صفر */
            const unitRes = resolveUnit(sel?.unit || m.unit || '');
            const previewLine = resolveMaterialLine({
              quantity: qtyNum,
              price: m.price,
              factor: unitRes.known ? unitRes.factor : null,
            });
            const costPreview = previewLine.valid ? round2(previewLine.cost ?? 0) : null;
            return (
              <div key={m.id} onClick={() => toggle(m)} title={m.name}
              className={`group/mrow relative p-3 dsr-control border-2 transition-all duration-[var(--ds-t-0p3)] ${isAdded ? 'cursor-default' : 'cursor-pointer hover:-translate-y-1 hover:shadow-[0_var(--p-px-8)_var(--p-px-16)_-4px_color-mix(in_srgb,var(--mp-main,var(--mpm-violet-600))_45%,transparent)]'}`}
              style={(isAdded
                ? { background: 'linear-gradient(145deg, var(--mpm-c-ecfdf5), var(--mpm-c-d1fae5))', borderColor: 'var(--mpm-emerald-500)', boxShadow: '0 0 0 var(--p-px-3) var(--mpm-emerald-500-20)', ['--sc' as string]: 'var(--mpm-emerald-500)' }
                : isSel
                  ? { background: A.soft, borderColor: A.main, boxShadow: `0 var(--p-px-8) var(--p-px-16) -4px color-mix(in srgb, ${A.main} 45%, transparent)`, ['--sc' as string]: A.main }
                  : { background: 'var(--mpm-white)', borderColor: 'var(--mp-rowborder, var(--mpm-c-e9d5ff))', ['--sc' as string]: A.main }) as React.CSSProperties}>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0 flex-1 justify-start text-right">
                    <p className="font-black break-words mpa-auto-15"  style={{ ['--mpa-dyn-31' as string]: isAdded ? 'var(--mpm-emerald-800)' : 'var(--mp-text, var(--mpm-c-1e1b4b))' }}>{m.name}</p>
                    <span className="grid place-items-center w-7 h-7 shrink-0 dsr-pill text-[color:var(--sys-surface)] shadow-md transition-all duration-[var(--ds-t-0p3)]"
                      style={isAdded
                        ? { background: 'var(--mpm-emerald-500)', boxShadow: '0 var(--p-px-4) var(--p-px-10) -3px var(--mpm-emerald-500-80)' }
                  : isSel
                    ? { background: A.main, boxShadow: `0 var(--p-px-4) var(--p-px-10) -3px color-mix(in srgb, ${A.main} 80%, transparent)`, transform: 'scale(1.1)' }
                    : { background: 'var(--mpm-white)', border: `var(--p-px-2) solid ${A.border}`, boxShadow: 'none' }}>
                      {(isAdded || isSel) && <CheckCircle size={16} strokeWidth={3} />}
                    </span>
                  </div>
                  <span className="font-black whitespace-nowrap text-sm px-3 py-1.5 dsr-chip text-[color:var(--sys-surface)] shrink-0 inline-flex items-center gap-1.5 mpa-auto-16"  style={{ ['--mpa-dyn-32' as string]: isAdded ? 'var(--mpm-emerald-500)' : `linear-gradient(145deg, ${A.light}, ${A.main})`, ['--mpa-dyn-33' as string]: isAdded ? '0 var(--px-3) var(--px-8) -2px var(--mpm-emerald-500-70)' : `0 var(--px-4) var(--px-12) -4px color-mix(in srgb, ${A.main} 65%, transparent), inset 0 var(--px-1) 0 var(--mpm-white-40)` }}>
                    <Stable><MoneyAmount plain value={m.price} accent={isAdded ? MP_COLORS.emerald500 : A.main} /></Stable>
                    <span  className="mpa-auto-17">/</span>
                    <span>{m.unit}</span>
                  </span>
                </div>
                {isAdded && <p className="text-xs font-extrabold text-[color:var(--c-green-700)] mt-1.5 flex items-center justify-center gap-1 text-center">✓ مضافة بالفعل في التركيبة</p>}
                {showQtyEditor && isSel && !isAdded && (
                  <div className="flex items-center gap-2 mt-2.5 pt-2.5 mpa-auto-18"  onClick={(e) => e.stopPropagation()} style={{ ['--mpa-dyn-34' as string]: `var(--px-1-5) dashed ${A.border}` }}>
                    <div  className="mpa-auto-19">
                      <TextField
                        plain
                        type="text" inputMode="decimal" dir="ltr" placeholder="الكمية"
                        value={sel.qty}
                        onChange={(v) => setMultiSel((prev) => ({ ...prev, [m.id]: { ...prev[m.id], qty: v.replace(/[^0-9.]/g, '') } }))}
                        className="w-full text-center font-black dsr-chip outline-none transition-all duration-[var(--ds-t-0p3)] mpa-auto-20"
                        
                       style={{ ['--mpa-dyn-35' as string]: `var(--px-2) solid ${A.border}`, ['--mpa-dyn-36' as string]: A.text, ['--mpa-dyn-11' as string]: 'var(--mpm-white)', ['--mpa-dyn-37' as string]: `0 var(--px-4) var(--px-12) -4px color-mix(in srgb, ${A.main} 35%, transparent)` }} />
                    </div>
                    <div className="shrink-0 mpa-auto-21" >
                      <UnitMenu
                        value={sel.unit}
                        options={unitOptions}
                        accent={A}
                        onChange={(v) => setMultiSel((prev) => ({ ...prev, [m.id]: { ...prev[m.id], unit: v } }))}
                      />
                    </div>
                    <span className="text-xs font-black whitespace-nowrap px-2.5 py-2 dsr-chip mpa-auto-22"  style={{ ['--mpa-dyn-11' as string]: 'var(--mpm-white)', ['--mpa-dyn-14' as string]: `linear-gradient(145deg, ${A.light}, ${A.main})`, ['--mpa-dyn-38' as string]: `0 var(--px-4) var(--px-12) -4px color-mix(in srgb, ${A.main} 65%, transparent), inset 0 var(--px-1) 0 var(--mpm-white-40)` }}>
                      = {costPreview === null
                        ? <span title={`الوحدة «${sel?.unit || m.unit || 'بدون وحدة'}» غير معروفة — التكلفة غير متاحة`}>—</span>
                        : <Stable><MoneyAmount plain value={costPreview} accent={A.main} /></Stable>}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div className="p-4 text-center text-sm font-semibold mpa-auto-23"  style={{ ['--mpa-dyn-39' as string]: 'var(--text-muted)' }}>لا توجد مواد خام — أضفها في قسم المواد الخام أولاً</div>
          )}
        </div>
      </div>
    </BlockRenderer>
  );
}

interface CreatorData {
  name: string;
  unit: string;
  price: string;
}

interface MaterialCreatorModalProps {
  title?: string;
  subtitle?: string;
  hint?: string;
  unitOptions: UnitOption[];
  initialUnit?: string;
  saving?: boolean;
  accent?: Partial<PickerAccent>;
  onClose: () => void;
  onSave: (data: CreatorData) => void;
}

/** نافذة إضافة خامة جديدة — نفس هوية نافذة الاختيار */
export function MaterialCreatorModal({
  title = 'إضافة خامة جديدة',
  subtitle = 'أدخل بيانات الخامة الجديدة',
  hint = 'سيتم حفظ الخامة في قسم المواد الخام لتظهر بعد ذلك في القائمة.',
  unitOptions,
  initialUnit = '',
  saving = false,
  accent: accentProp,
  onClose,
  onSave,
}: MaterialCreatorModalProps) {
  const A: PickerAccent = { ...DEFAULT_ACCENT, ...(accentProp || {}) };
  const [name, setName] = useState('');
  const [unit, setUnit] = useState(initialUnit || unitOptions[0]?.value || '');
  const [price, setPrice] = useState('');
  const valid = name.trim().length > 0;

  return (
    <BlockRenderer
      id="overlay"
      variant="dialog"
      isOpen
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      icon={Plus}
      size="md"
      className="form-tinted matpick-modal"
      accent={{ main: A.main, light: A.light, soft: A.soft }}
      footer={
        <>
          <HeaderActionButton
            label={saving ? 'يتم الحفظ...' : 'إضافة'}
            icon={<Save size={20} />}
            color={A.main}
            colorLight={A.soft}
            index={0}
            onClick={() => valid && onSave({ name: name.trim(), unit, price })}
            disabled={!valid || saving}
          />
          <HeaderActionButton
            label="إلغاء"
            icon={<X size={20} />}
            color={MP_COLORS.red600}
            colorLight={MP_COLORS.red200}
            index={1}
            onClick={onClose}
          />
        </>
      }
    >
      <div className="matpick" style={{ ['--mp-main' as string]: A.main, ['--mp-light' as string]: A.light, ['--mp-dark' as string]: A.dark, ['--mp-border' as string]: A.border, ['--mp-soft' as string]: A.soft, ['--mp-rowborder' as string]: A.border, ['--mp-track' as string]: A.border, ['--mp-text' as string]: A.text } as React.CSSProperties}>
        <div className="space-y-3">
          <Field label={<>اسم الخامة</>} required>
            <TextField
              bare
              placeholder="اسم الخامة"
              value={name}
              onChange={setName}
              autoFocus
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={<>الوحدة</>}>
              <UnitMenu
                value={unit}
                options={unitOptions}
                accent={A}
                onChange={setUnit}
              />
            </Field>
            <Field label={<>السعر</>}>
              <TextField
                bare
                placeholder="السعر"
                inputMode="decimal" lang="en" dir="ltr"
                value={price}
                onChange={(v) => setPrice(v.replace(/[^0-9.]/g, ''))}
              />
            </Field>
          </div>
          <p className="text-xs font-bold mpa-auto-24"  style={{ ['--mpa-dyn-40' as string]: A.main }}>{hint}</p>
        </div>
      </div>
    </BlockRenderer>
  );
}
