'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePortalPopup } from '@/design/primitives/overlay/usePortalPopup';
import { useFocusTrap } from '@/design/primitives/overlay/useFocusTrap';
import { Calendar, Check, ChevronLeft, ChevronRight, Clock, XCircle } from 'lucide-react';

/**
 * منتقي التاريخ/الوقت الموحّد لكل الفورمات
 * ===========================================
 * نافذة منبثقة احترافية (بنفس أسلوب القوائم المنبثقة في التطبيق)
 * تتلقّن لونها من لون الفورم (‎--sc) تلقائيًا — أي الفورم اللي فتحها.
 *
 * الأوضاع:
 *   mode="date"     → تاريخ فقط         (القيمة: yyyy-mm-dd)
 *   mode="datetime" → تاريخ + وقت        (القيمة: yyyy-mm-ddTHH:MM)
 *   mode="time"     → وقت فقط            (القيمة: HH:MM)
 *
 * - نص dd/mm/yyyy بيتسند نوعي (يُقبل الكتابة اليدوية للأيام والأشهر).
 * - كل الأرقام tabular-nums عشان كل الأرقام تظهر كاملة ومتساوية.
 */

export type DateTimePickerMode = 'date' | 'datetime' | 'time';

const AR_MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
];
/* بداية الأسبوع السبت — المعتاد في التقويم العربي */
const AR_WEEKDAYS = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
const AR_WEEKDAYS_SHORT = ['سبت', 'أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة'];

const pad2 = (n: number) => String(n).padStart(2, '0');

/** تحويل 24 ساعة → 12 ساعة + فترة (ص/م) */
const to12Hour = (hh: number) => {
  const h24 = ((hh % 24) + 24) % 24;
  const meridiem: 'ص' | 'م' = h24 < 12 ? 'ص' : 'م';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return { h12, meridiem };
};
/** (12 ساعة + فترة) → 24 ساعة */
const to24Hour = (h12: number, meridiem: 'ص' | 'م') =>
  meridiem === 'ص' ? (h12 === 12 ? 0 : h12) : h12 === 12 ? 12 : h12 + 12;
/** mm:hh م — عرض الوقت بترتيب (دقيقة:ساعة) حسب واجهة الاختيار */
const format12 = (hh: number, mm: number) => {
  const { h12, meridiem } = to12Hour(hh);
  return `${pad2(mm)}:${pad2(h12)} ${meridiem}`;
};

interface ParsedValue {
  y: number;
  m: number; // 0-based
  d: number;
  hh: number;
  mm: number;
}

function parseIso(value?: string): ParsedValue | null {
  if (!value) return null;
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{1,2}):(\d{2}))?/);
  if (!m) return null;
  const y = +m[1];
  const mo = +m[2] - 1;
  const d = +m[3];
  if (!Number.isFinite(y) || mo < 0 || mo > 11 || d < 1 || d > 31) return null;
  const hh = m[4] != null ? Math.min(23, Math.max(0, +m[4])) : 0;
  const mm = m[5] != null ? Math.min(59, Math.max(0, +m[5])) : 0;
  /* رفض التواريخ المستحيلة مثل 31/02 */
  const check = new Date(y, mo, d);
  if (check.getFullYear() !== y || check.getMonth() !== mo || check.getDate() !== d) return null;
  return { y, m: mo, d, hh, mm };
}

const toIsoDate = (p: ParsedValue) => `${p.y}-${pad2(p.m + 1)}-${pad2(p.d)}`;
const toIso = (p: ParsedValue, mode: DateTimePickerMode) =>
  mode === 'date' ? toIsoDate(p) : `${toIsoDate(p)}T${pad2(p.hh)}:${pad2(p.mm)}`;
const isoToTime = (v?: string) => {
  const p = parseIso(v);
  return p ? format12(p.hh, p.mm) : '';
};

/** dd/mm/yyyy → مكونات (مع التحقق) */
function parseDisplayDate(text: string): { y: number; m: number; d: number } | null {
  const m = text.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const d = +m[1];
  const mo = +m[2] - 1;
  const y = +m[3];
  if (!Number.isFinite(y) || mo < 0 || mo > 11 || d < 1 || d > 31 || y < 1900 || y > 2100) return null;
  const check = new Date(y, mo, d);
  if (check.getFullYear() !== y || check.getMonth() !== mo || check.getDate() !== d) return null;
  return { y, m: mo, d };
}

const displayFromParts = (p: ParsedValue | null) => (p ? `${pad2(p.d)}/${pad2(p.m + 1)}/${p.y}` : '');

export interface DateTimePickerProps {
  id?: string;
  name?: string;
  value?: string;
  onChange?: (v: string) => void;
  mode?: DateTimePickerMode;
  /** @deprecated استخدم mode="datetime" — مدعوم للتوافق مع withTime */
  withTime?: boolean;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  ariaLabel?: string;
  /** حدود دنيا/عليا بصيغة ISO (yyyy-mm-dd أو yyyy-mm-ddTHH:MM) */
  min?: string;
  max?: string;
  /** sm = نسخة مضغوطة للخلايا الضيقة (height ‎var(--p-rem-2-25)) */
  size?: 'md' | 'sm';
}

export default function DateTimePicker({
  id,
  name,
  value,
  onChange,
  mode,
  withTime,
  placeholder,
  disabled,
  required,
  className,
  ariaLabel,
  min,
  max,
  size = 'md',
}: DateTimePickerProps) {
  const resolvedMode: DateTimePickerMode = mode ?? (withTime ? 'datetime' : 'date');
  const withTimeMode = resolvedMode !== 'date';
  const timeOnly = resolvedMode === 'time';

  const { open, setOpen, coords, wrapRef, triggerRef, popupRef } = usePortalPopup({
    estimatedHeight: resolvedMode === 'datetime' ? 500 : resolvedMode === 'date' ? 440 : 300,
    margin: 8,
    align: 'center',
    fitViewport: true,
    edgePadding: 8,
    inset: 16,
    hasMaxWidth: true,
    maxWidthSource: 'width',
    expandToContent: false,
    globalEscape: false,
    getMinWidth: () => (timeOnly ? 288 : 324),
  });
  /* التركيز داخل النافذة، Escape للإغلاق، واستعادة التركيز لزر/حقل المنتقي. */
  useFocusTrap(open, popupRef, () => setOpen(false));

  const selected = parseIso(value);
  const today = new Date();
  const [view, setView] = useState<{ y: number; m: number }>(
    () => (selected ? { y: selected.y, m: selected.m } : { y: today.getFullYear(), m: today.getMonth() }),
  );
  const [text, setText] = useState<string>(() => displayFromParts(parseIso(value)));
  const [invalid, setInvalid] = useState(false);
  /* مزامنة مع القيمة الخارجية — نمط "التعديل أثناء الرسمة" بدل effect */
  const [lastValue, setLastValue] = useState(value);
  if (value !== lastValue) {
    setLastValue(value);
    setText(displayFromParts(parseIso(value)));
    setInvalid(false);
  }
  const [vars, setVars] = useState<Record<string, string>>({});
  const hourColRef = useRef<HTMLDivElement>(null);
  const minuteColRef = useRef<HTMLDivElement>(null);

  /* عند فتح النافذة: مرّر للوقت المحدد (التموضع ولون الفورم في toggle) */
  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => {
      // Scroll only the time lists, never the form/page behind the portal.
      for (const column of [hourColRef.current, minuteColRef.current]) {
        const item = column?.querySelector<HTMLElement>('.dtp-time-item.selected');
        if (column && item) {
          column.scrollTop += item.getBoundingClientRect().top - column.getBoundingClientRect().top
            - (column.clientHeight - item.offsetHeight) / 2;
        }
      }
    }, 0);
    return () => window.clearTimeout(t);
  }, [open]);

  const inRange = (p: ParsedValue) => {
    const iso = toIso(p, resolvedMode);
    if (min && iso < (resolvedMode === 'date' ? min.slice(0, 10) : min)) return false;
    if (max && iso > (resolvedMode === 'date' ? max.slice(0, 10) : max)) return false;
    return true;
  };

  const commit = (p: ParsedValue | null, closePopup = false) => {
    onChange?.(p ? toIso(p, resolvedMode) : '');
    if (closePopup) setOpen(false);
  };

  const pickDay = (y: number, m: number, d: number) => {
    const base: ParsedValue = selected ? { ...selected, y, m, d } : { y, m, d, hh: 0, mm: 0 };
    if (!inRange(base)) return;
    if (resolvedMode === 'date') commit(base, true);
    else commit(base);
  };

  const pickTime = (hh: number, mm: number) => {
    const base: ParsedValue = selected
      ? { ...selected, hh, mm }
      : { y: today.getFullYear(), m: today.getMonth(), d: today.getDate(), hh, mm };
    if (!inRange(base)) return;
    commit(base);
  };

  const goToday = () => {
    const now = new Date();
    const base: ParsedValue = {
      y: now.getFullYear(),
      m: now.getMonth(),
      d: now.getDate(),
      hh: now.getHours(),
      mm: now.getMinutes(),
    };
    if (!inRange(base)) return;
    commit(base, resolvedMode === 'date');
  };

  const clear = () => {
    onChange?.('');
    setOpen(false);
  };

  /* ---- الكتابة اليدوية (تاريخ فقط): أرقام وفواصل تلقائية dd/mm/yyyy ---- */
  const onType = (rawInput: string) => {
    const raw = rawInput.replace(/[^\d]/g, '').slice(0, 8);
    let out = raw;
    if (raw.length >= 5) out = `${raw.slice(0, 2)}/${raw.slice(2, 4)}/${raw.slice(4)}`;
    else if (raw.length >= 3) out = `${raw.slice(0, 2)}/${raw.slice(2)}`;
    setText(out);
    const parsed = parseDisplayDate(out);
    if (parsed) {
      setInvalid(false);
      const hh = selected?.hh ?? 0;
      const mm = selected?.mm ?? 0;
      commit({ ...parsed, hh, mm });
    } else {
      setInvalid(out.length === 10);
    }
  };

  const onTextBlur = () => {
    /* عند الخروج من الحقل: إرجاع النص لآخر قيمة صالحة */
    setText(displayFromParts(parseIso(value)));
    setInvalid(false);
  };

  /* ---- بناء شبكة الأيام (42 خلية) ---- */
  const cells: Array<{ day: number; outside: boolean; y: number; m: number }> = [];
  if (!timeOnly) {
    const firstWeekday = (new Date(view.y, view.m, 1).getDay() + 1) % 7; // السبت=0
    const daysInMonth = new Date(view.y, view.m + 1, 0).getDate();
    const prevDays = new Date(view.y, view.m, 0).getDate();
    for (let i = 0; i < 42; i += 1) {
      if (i < firstWeekday) {
        cells.push({ day: prevDays - firstWeekday + i + 1, outside: true, y: view.y, m: view.m - 1 });
      } else if (i < firstWeekday + daysInMonth) {
        cells.push({ day: i - firstWeekday + 1, outside: false, y: view.y, m: view.m });
      } else {
        cells.push({ day: i - firstWeekday - daysInMonth + 1, outside: true, y: view.y, m: view.m + 1 });
      }
    }
  }

  const isSelectedCell = (c: (typeof cells)[number]) => {
    if (!selected) return false;
    const cy = c.m < 0 ? c.y - 1 : c.m > 11 ? c.y + 1 : c.y;
    const cm = ((c.m % 12) + 12) % 12;
    return selected.y === cy && selected.m === cm && selected.d === c.day;
  };
  const isTodayCell = (c: (typeof cells)[number]) => {
    const cy = c.m < 0 ? c.y - 1 : c.m > 11 ? c.y + 1 : c.y;
    const cm = ((c.m % 12) + 12) % 12;
    return today.getFullYear() === cy && today.getMonth() === cm && today.getDate() === c.day;
  };
  const cellDisabled = (c: (typeof cells)[number]) => {
    const y = c.m < 0 ? c.y - 1 : c.m > 11 ? c.y + 1 : c.y;
    const m = ((c.m % 12) + 12) % 12;
    return !inRange({ y, m, d: c.day, hh: 0, mm: 0 });
  };

  const prevMonth = () => setView((v) => {
    const d = new Date(v.y, v.m - 1, 1);
    return { y: d.getFullYear(), m: d.getMonth() };
  });
  const nextMonth = () => setView((v) => {
    const d = new Date(v.y, v.m + 1, 1);
    return { y: d.getFullYear(), m: d.getMonth() };
  });

  const selectedHh = selected?.hh ?? 0;
  const selectedMm = selected?.mm ?? 0;
  const hours12 = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  const minutes = Array.from({ length: 60 }, (_, i) => i);
  const selectedH12 = selectedHh % 12 === 0 ? 12 : selectedHh % 12;
  const selectedMeridiem = to12Hour(selectedHh).meridiem;

  const displayText = (() => {
    if (timeOnly) return isoToTime(value);
    const d = displayFromParts(selected);
    if (resolvedMode === 'datetime') return selected ? `${d} · ${format12(selected.hh, selected.mm)}` : '';
    return d;
  })();

  const resolvedPlaceholder = placeholder ?? (timeOnly ? '00:05 م' : resolvedMode === 'datetime' ? 'dd/mm/yyyy · 00:05 ص' : 'dd/mm/yyyy');

  const toggle = () => {
    if (disabled) return;
    if (!open) {
      /* افتح: انقل العرض للشهر المحدد + انسخ لون الفورم إلى الـpopup (portal خارج التسلسل) */
      setText(displayFromParts(parseIso(value)));
      const p = parseIso(value);
      if (p) setView({ y: p.y, m: p.m });
      const el = triggerRef.current;
      if (el) {
        const cs = getComputedStyle(el);
        setVars({
          '--sc': cs.getPropertyValue('--sc').trim(),
          '--sc-light': cs.getPropertyValue('--sc-light').trim(),
          '--sc-soft': cs.getPropertyValue('--sc-soft').trim(),
        });
      }
    }
    setOpen((o) => !o);
  };

  const aria = ariaLabel ?? (timeOnly ? 'الوقت' : resolvedMode === 'datetime' ? 'التاريخ والوقت' : 'التاريخ');

  const popup =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            className="dtp-popup"
            dir="rtl"
            ref={popupRef}
            role="dialog"
            aria-modal="true"
            aria-label={aria}
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: coords.width || (timeOnly ? 288 : 324),
              maxWidth: coords.maxW || undefined,
              ...vars,
            }}
          >
            {!timeOnly && (
              <>
                <div className="dtp-head">
                  <button type="button" className="dtp-nav" onClick={nextMonth} aria-label="الشهر التالي">
                    <ChevronLeft size={18} strokeWidth={2.5} />
                  </button>
                  <div className="dtp-title">
                    <span>{AR_MONTHS[view.m]}</span>
                    <span className="dtp-title-year">{view.y}</span>
                  </div>
                  <button type="button" className="dtp-nav" onClick={prevMonth} aria-label="الشهر السابق">
                    <ChevronRight size={18} strokeWidth={2.5} />
                  </button>
                </div>
                <div className="dtp-week" aria-hidden="true">
                  {AR_WEEKDAYS.map((w, i) => (
                    <span key={w} title={w}>{AR_WEEKDAYS_SHORT[i]}</span>
                  ))}
                </div>
                <div className="dtp-grid" role="grid">
                  {cells.map((c, i) => {
                    const selectedCell = isSelectedCell(c);
                    const todayCell = isTodayCell(c);
                    const dis = cellDisabled(c);
                    const cls = [
                      'dtp-day',
                      c.outside ? 'outside' : '',
                      selectedCell ? 'selected' : '',
                      todayCell ? 'today' : '',
                    ].filter(Boolean).join(' ');
                    return (
                      <button
                        key={`${c.y}-${c.m}-${c.day}-${i}`}
                        type="button"
                        role="gridcell"
                        className={cls}
                        disabled={dis}
                        aria-selected={selectedCell}
                        onClick={() => {
                          const y = c.m < 0 ? c.y - 1 : c.m > 11 ? c.y + 1 : c.y;
                          const m = ((c.m % 12) + 12) % 12;
                          pickDay(y, m, c.day);
                        }}
                      >
                        {c.day}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

                {withTimeMode && (
              <div className="dtp-time">
                <div className="dtp-time-head">
                  <span className="dtp-time-label"><Clock size={13} strokeWidth={2.5} /> الوقت</span>
                  <span className="dtp-time-chip" dir="ltr">{format12(selectedHh, selectedMm)}</span>
                </div>
                <div className="dtp-time-col-labels" aria-hidden="true" dir="ltr">
                  <span>الدقيقة</span>
                  <span className="dtp-time-col-sep-spacer" />
                  <span>الساعة</span>
                  <span className="dtp-time-meridiem-spacer" />
                </div>
                <div className="dtp-time-cols" dir="ltr">
                  <div className="dtp-time-col" ref={minuteColRef} role="listbox" aria-label="الدقيقة">
                    {minutes.map((mi) => (
                      <button
                        key={mi}
                        type="button"
                        role="option"
                        aria-selected={mi === selectedMm}
                        className={`dtp-time-item${mi === selectedMm ? ' selected' : ''}`}
                        onClick={() => pickTime(selectedHh, mi)}
                      >
                        {pad2(mi)}
                      </button>
                    ))}
                  </div>
                  <div className="dtp-time-col-sep" aria-hidden="true">:</div>
                  <div className="dtp-time-col" ref={hourColRef} role="listbox" aria-label="الساعة (12 ساعة)">
                    {hours12.map((h) => (
                      <button
                        key={h}
                        type="button"
                        role="option"
                        aria-selected={h === selectedH12}
                        className={`dtp-time-item${h === selectedH12 ? ' selected' : ''}`}
                        onClick={() => pickTime(to24Hour(h, selectedMeridiem), selectedMm)}
                      >
                        {pad2(h)}
                      </button>
                    ))}
                  </div>
                  <div className="dtp-meridiem-col" role="listbox" aria-label="صباحًا أم مساءً">
                    {(['ص', 'م'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        role="option"
                        aria-selected={m === selectedMeridiem}
                        className={`dtp-meridiem-item${m === selectedMeridiem ? ' selected' : ''}`}
                        onClick={() => pickTime(to24Hour(selectedH12, m), selectedMm)}
                      >
                        {m === 'ص' ? 'صباحًا' : 'مساءً'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="dtp-foot">
              <button type="button" className="dtp-btn dtp-btn-ghost" onClick={clear}>
                <XCircle size={14} strokeWidth={2.5} /> مسح
              </button>
              <div className="dtp-foot-end">
                <button type="button" className="dtp-btn dtp-btn-outline" onClick={goToday}>
                  اليوم
                </button>
                <button type="button" className="dtp-btn dtp-btn-solid" onClick={() => setOpen(false)}>
                  <Check size={15} strokeWidth={3} /> تم
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <div ref={wrapRef} className={`dtp-wrap${disabled ? ' is-disabled' : ''}${className ? ` ${className}` : ''}`}>
      <div
        ref={(el) => {
          /* مرساة التموضع = الكبسولة كاملة (مش بس زر الأيقونة) */
          (triggerRef as unknown as React.MutableRefObject<HTMLElement | null>).current = el;
        }}
        className={`dtp-capsule${size === 'sm' ? ' dtp-capsule-sm' : ''}${open ? ' open' : ''}`}
      >
        {resolvedMode === 'date' ? (
          <input
            id={id}
            name={name}
            type="text"
            className={`dtp-input${invalid ? ' dtp-input-invalid' : ''}`}
            inputMode="numeric"
            dir="ltr"
            autoComplete="off"
            placeholder={resolvedPlaceholder}
            aria-label={aria}
            aria-invalid={invalid || undefined}
            disabled={disabled}
            required={required}
            value={text}
            onChange={(e) => onType(e.target.value)}
            onBlur={onTextBlur}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setOpen(false);
              if (e.key === 'Enter') {
                e.preventDefault();
                setOpen(false);
              }
            }}
          />
        ) : (
          <input
            id={id}
            name={name}
            type="text"
            className="dtp-input"
            dir="ltr"
            readOnly
            autoComplete="off"
            placeholder={resolvedPlaceholder}
            aria-label={aria}
            disabled={disabled}
            required={required}
            value={displayText}
            onClick={toggle}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
                e.preventDefault();
                toggle();
              }
            }}
          />
        )}
        <button
          type="button"
          className="dtp-iconbtn"
          onClick={toggle}
          disabled={disabled}
          aria-label={aria}
          aria-expanded={open}
          aria-haspopup="dialog"
        >
          {timeOnly ? <Clock size={18} strokeWidth={2.1} /> : <Calendar size={18} strokeWidth={2.1} />}
        </button>
      </div>
      {popup}
    </div>
  );
}
