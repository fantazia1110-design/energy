'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { CardShell } from '@/design/primitives/Card';
import { Button } from '@/design/primitives/Button';
import SearchField from '@/design/primitives/field/SearchField';
import ColorPickerField from '@/design/primitives/field/ColorPickerField';
import { PALETTE_USAGE } from '@/design/system/palette-usage';
import { P, type PaletteKey } from '@/design/system/palette';
import {
  applyColorSource, clearColorSource, loadColorSource, saveColorSource, type ColorSourceOverrides,
} from '@/lib/color-source';
import SettingsCardHead from './SettingsCardHead';

/** بيحوّل قيمة اللوحة لصيغة منتقي اللون (ست خانات) أو null لو فيها شفافية. */
function hexOf(value: string | undefined): string | null {
  if (!value) return null;
  const v = value.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(v)) return v;
  if (/^#[0-9a-f]{3}$/.test(v)) return `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}`;
  return null;
}

/**
 * قسم «مصدر اللون» في الإعدادات.
 * بيقرأ من اللوحة الوحيدة (palette.css) مباشرة، وبيكتب على نفس التوكنات،
 * فأي تغيير هنا بينزل على كل الأقسام اللي بتستهلك التوكن ده.
 */
export function ColorSourceSection() {
  const [overrides, setOverrides] = useState<ColorSourceOverrides>({});
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string>(PALETTE_USAGE[0]?.key ?? '');
  const [msg, setMsg] = useState('');
  const [themeOwned, setThemeOwned] = useState<string[]>([]);

  useEffect(() => {
    /* قراءة التخزين المحلي وتطبيق التوكنات تتم بعد أول رسم (ميكروتاسك) حتى يطابق
       السيرفر والعميل، وبلا كتابة حالة متزامنة داخل الـeffect. */
    queueMicrotask(() => {
      const stored = loadColorSource();
      setOverrides(stored);
      applyColorSource(stored);
    });
  }, []);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return PALETTE_USAGE;
    return PALETTE_USAGE.filter((u) => u.key.includes(q) || u.semantics.some((s) => s.includes(q)));
  }, [query]);

  const row = PALETTE_USAGE.find((u) => u.key === selected) ?? PALETTE_USAGE[0];

  /* أسماء دلالية بيكتبها محرك الثيم على :root بقيمة مباشرة، فبتتغلّب على اللوحة
     لحد ما الثيم نفسه يتغيّر. بنقولها للمستخدم بدل ما نفاجئه. */
  useEffect(() => {
    if (typeof document === 'undefined') return;
    let alive = true;
    /* قراءة ما كتبه محرك الثيم على :root بعد الرسم — ميكروتاسك، ومفيش setState متزامن */
    queueMicrotask(() => {
      if (!alive) return;
      const target = PALETTE_USAGE.find((u) => u.key === selected) ?? PALETTE_USAGE[0];
      if (!target) return;
      const root = document.documentElement;
      const owned = target.semantics.filter((name) => root.style.getPropertyValue(name).trim() !== '');
      setThemeOwned((prev) => (prev.join('|') === owned.join('|') ? prev : owned));
    });
    return () => {
      alive = false;
    };
  }, [selected, overrides]);
  const base = row ? hexOf(P[row.key as PaletteKey]) : null;
  const current = row ? overrides[row.key] ?? base ?? '' : '';
  const changed = Object.keys(overrides).length;

  const setToken = (key: string, value: string) => {
    const next = { ...overrides, [key]: value };
    setOverrides(next);
    applyColorSource(next);
    setMsg(saveColorSource(next) ? 'اتحفظ واتطبق على كل الأقسام' : 'مقدرتش أحفظ محليًا');
  };

  const resetToken = (key: string) => {
    const next = { ...overrides };
    delete next[key];
    setOverrides(next);
    applyColorSource(next);
    saveColorSource(next);
    setMsg('رجع لأصل اللوحة');
  };

  const resetAll = () => {
    clearColorSource();
    setOverrides({});
    setMsg('كل الألوان رجعت للوحة الأصلية');
  };

  return (
    <CardShell data-testid="color-source-section">
      <SettingsCardHead title="مصدر اللون الواحد" />
      <div className="card-body space-y-4">
        <p className="text-sm opacity-80">
          كل لون في البرنامج بيخرج من لوحة واحدة. التوكنات اللي تحت هي اللي الطبقات الدلالية بتشاور عليها،
          وتغيير أي واحدة هنا بينزل فورًا على كل الأقسام اللي بتستخدمها.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <SearchField value={query} onChange={setQuery} placeholder="دوّر بتوكن أو باسم دلالي…" />
          <span className="text-xs opacity-70">{rows.length} من {PALETTE_USAGE.length} توكن · متغيّر: {changed}</span>
          <Button variant="outline" onClick={resetAll}>إرجاع الكل للوحة</Button>
          {msg ? <span className="text-xs font-bold">{msg}</span> : null}
        </div>

        {row ? (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-sm" dir="ltr">{`--p-${row.key}`}</span>
              <span className="text-xs opacity-70" dir="ltr">{overrides[row.key] ?? P[row.key as PaletteKey]}</span>
              <Button variant="outline" onClick={() => resetToken(row.key)}>إرجاع التوكن</Button>
            </div>
            {base ? (
              <ColorPickerField
                key={row.key}
                value={current}
                onChange={(v) => setToken(row.key, v)}
                ariaLabel={`لون التوكن ${row.key}`}
              />
            ) : (
              <p className="text-xs opacity-70">التوكن ده فيه شفافية، فتعديله محتاج قيمة rgba كاملة — من اللوحة مباشرة.</p>
            )}
            <p className="text-xs opacity-70" dir="ltr">{row.semantics.join(' · ')}</p>
            {themeOwned.length > 0 ? (
              <p className="text-xs opacity-80">
                الأسماء دي بيغطيها الثيم النشط دلوقتي ({themeOwned.join(' · ')})، فتغيير التوكن مش هيظهر فيها لحد ما الثيم يتغيّر.
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {rows.map((u) => (
            <Button
              key={u.key}
              variant={u.key === row?.key ? 'primary' : 'outline'}
              onClick={() => setSelected(u.key)}
            >
              <span className="font-mono text-xs" dir="ltr">{`--p-${u.key}`}</span>
            </Button>
          ))}
        </div>
      </div>
    </CardShell>
  );
}

export default ColorSourceSection;
