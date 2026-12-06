'use client';

import { useEffect, useState } from 'react';
import {
  DEFAULT_UNITS as SETTINGS_DEFAULT_UNITS,
  getUnits,
  type MeasurementUnit,
} from './measurement-units';

export interface UnitOption {
  id: string;
  name: string;
  symbol: string;
}

/** القائمة الافتراضية = إعدادات وحدات القياس نفسها بنفس الترتيب بالضبط */
export const DEFAULT_UNITS: UnitOption[] = SETTINGS_DEFAULT_UNITS.map((u) => ({
  id: u.id,
  name: u.name,
  symbol: u.symbol,
}));

function unitLabel(u: UnitOption): string {
  /* الرمز فقط — هو المعروض في كل قوائم الوحدات بالبرنامج */
  return u.symbol || u.name || 'وحدة';
}

/** ترتيب الإعدادات نفسه بالضبط: ترتيب المصفوفة المحفوظة في شاشة وحدات القياس */
function orderedSettingsUnits(): UnitOption[] {
  const list: MeasurementUnit[] = getUnits();
  return list.map((u) => ({ id: u.id, name: u.name, symbol: u.symbol }));
}

/**
 * وحدات القياس من قسم الإعدادات «وحدات القياس» — المصدر الرسمي الوحيد:
 * نفس القائمة ونفس الترتيب ونفس الأسماء في كل الصفحات والأقسام،
 * وتتحدّث فورًا مع أي تعديل في الإعدادات.
 */
export function useAllUnits() {
  const [units, setUnits] = useState<UnitOption[]>(DEFAULT_UNITS);

  useEffect(() => {
    let cancelled = false;
    const sync = () => {
      if (cancelled) return;
      try {
        setUnits(orderedSettingsUnits());
      } catch {
        /* البقاء على الافتراضي */
      }
    };
    sync();
    window.addEventListener('measurement-units-updated', sync);
    window.addEventListener('storage', sync);
    return () => {
      cancelled = true;
      window.removeEventListener('measurement-units-updated', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const options = units.map((u) => ({ value: u.symbol, label: unitLabel(u) }));
  const symbols = units.map((u) => u.symbol);

  return { units, options, symbols, loaded: true };
}
