'use client';

import { DATE_FORMAT_EVENT } from '@/lib/display-format';
import { hydrateSettingsFromServer } from '@/lib/settings-sync';
import {
  lastRatesRefreshAt,
  refresh as refreshCurrencies,
  refreshCurrencyRatesFromServer,
} from '@/lib/currencies';
import { initUnits } from '@/lib/measurement-units';
import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  DEFAULT_NUMBER_FORMAT,
  getNumberFormat,
  getNumberLocale,
  initNumberFormat,
  setNumberFormat as persistNumberFormat,
  setNumberLocale as persistNumberLocale,
  type NumberFormatConfig,
  type NumberLocale,
} from '@/lib/number-format';
import {
  DEFAULT_MATERIAL_NAME_DISPLAY,
  getMaterialNameDisplay,
  initMaterialNameDisplay,
  setMaterialNameDisplay as persistMaterialNameDisplay,
  type MaterialNameDisplayConfig,
  type MaterialNameField,
} from '@/lib/material-name-display';

interface SettingsContextValue {
  numberLocale: NumberLocale;
  setNumberLocale: (locale: NumberLocale) => void;
  numberFormatConfig: NumberFormatConfig;
  updateNumberFormat: (partial: Partial<NumberFormatConfig>) => void;
  /** الحقول التي تظهر في عمود اسم المادة الخام */
  materialNameFields: MaterialNameField[];
  setMaterialNameFields: (fields: MaterialNameField[]) => void;
  toggleMaterialNameField: (field: MaterialNameField, enabled: boolean) => void;
  /** إعادة البناء الكاملة بالقيمة (تُستخدم في إعادة التركيب) */
  materialNameDisplayConfig: MaterialNameDisplayConfig;
}

const SettingsContext = createContext<SettingsContextValue>({
  numberLocale: 'en-US',
  setNumberLocale: () => {},
  numberFormatConfig: DEFAULT_NUMBER_FORMAT,
  updateNumberFormat: () => {},
  materialNameFields: DEFAULT_MATERIAL_NAME_DISPLAY.fields,
  setMaterialNameFields: () => {},
  toggleMaterialNameField: () => {},
  materialNameDisplayConfig: DEFAULT_MATERIAL_NAME_DISPLAY,
});

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [numberLocale, setNumberLocaleState] = useState<NumberLocale>('en-US');
  const [numberFormatConfig, setNumberFormatConfigState] = useState<NumberFormatConfig>(DEFAULT_NUMBER_FORMAT);
  const [materialNameDisplayConfig, setMaterialNameDisplayState] = useState<MaterialNameDisplayConfig>(
    DEFAULT_MATERIAL_NAME_DISPLAY
  );
  const [version, setVersion] = useState(0);

  useEffect(() => {
    initNumberFormat();
    initMaterialNameDisplay();
    // مصدر الحقيقة = قاعدة البيانات: لو الخادم فيه قيم تحل محل قيم الجهاز ثم نعيد قراءة الوحدات ونعيد الرسم
    void hydrateSettingsFromServer().then((changed) => {
      if (changed.length === 0) return;
      initNumberFormat();
      initMaterialNameDisplay();
      initUnits();
      refreshCurrencies();
      window.dispatchEvent(new Event('bravo:currency-changed'));
      setNumberFormatConfigState(getNumberFormat());
      setNumberLocaleState(getNumberLocale());
      setMaterialNameDisplayState({ fields: [...getMaterialNameDisplay().fields] });
      setVersion((v) => v + 1);
    });
    const cfg = getNumberFormat();
    const loc = getNumberLocale();
    const names = getMaterialNameDisplay();
    Promise.resolve().then(() => {
      setNumberFormatConfigState(cfg);
      setNumberLocaleState(loc);
      setMaterialNameDisplayState({ fields: [...names.fields] });
      //Values are SSR-rendered with the default settings (the server has no localStorage),
      // so if the saved settings differ from the default, the tree is rebuilt once
      // to ensure every number/money/unit on every page is shown with the saved settings.
      const differs =
        cfg.digits !== DEFAULT_NUMBER_FORMAT.digits ||
        cfg.decimals !== DEFAULT_NUMBER_FORMAT.decimals ||
        cfg.decimalSeparator !== DEFAULT_NUMBER_FORMAT.decimalSeparator ||
        cfg.thousandsSeparator !== DEFAULT_NUMBER_FORMAT.thousandsSeparator;
      const namesDiffer =
        names.fields.length !== DEFAULT_MATERIAL_NAME_DISPLAY.fields.length ||
        names.fields.some((f, i) => f !== DEFAULT_MATERIAL_NAME_DISPLAY.fields[i]);
      if (differs || namesDiffer) {
        const t = window.setTimeout(() => setVersion((v) => v + 1), 0);
        return () => window.clearTimeout(t);
      }
    });
  }, []);

  useEffect(() => {
    const onFormat = () => setVersion((v) => v + 1);
    window.addEventListener(DATE_FORMAT_EVENT, onFormat);
    return () => window.removeEventListener(DATE_FORMAT_EVENT, onFormat);
  }, []);

  /* تحديث أسعار العملات تلقائيًا في الخلفية حتى وشاشة العملات مقفولة:
     عند فتح التطبيق إذا مرّ أكثر من ساعة على آخر تحديث، ثم فحص كل 15 دقيقة */
  useEffect(() => {
    const STALE_MS = 60 * 60 * 1000;
    const tick = () => {
      if (Date.now() - lastRatesRefreshAt() >= STALE_MS) void refreshCurrencyRatesFromServer();
    };
    const first = window.setTimeout(tick, 4000);
    const iv = window.setInterval(tick, 15 * 60 * 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(iv);
    };
  }, []);

  const applyChange = () => {
    setNumberLocaleState(getNumberLocale());
    setVersion((v) => v + 1);
  };

  const setNumberLocale = (locale: NumberLocale) => {
    persistNumberLocale(locale);
    applyChange();
  };

  const updateNumberFormat = (partial: Partial<NumberFormatConfig>) => {
    const next = persistNumberFormat(partial);
    setNumberFormatConfigState(next);
    applyChange();
  };

  const setMaterialNameFields = (fields: MaterialNameField[]) => {
    const next = persistMaterialNameDisplay({ fields });
    setMaterialNameDisplayState({ fields: [...next.fields] });
    applyChange();
  };

  const toggleMaterialNameField = (field: MaterialNameField, enabled: boolean) => {
    const current = getMaterialNameDisplay().fields;
    setMaterialNameFields(enabled ? [...current, field] : current.filter((f) => f !== field));
  };

  return (
    <SettingsContext.Provider
      value={{
        numberLocale,
        setNumberLocale,
        numberFormatConfig,
        updateNumberFormat,
        materialNameFields: materialNameDisplayConfig.fields,
        setMaterialNameFields,
        toggleMaterialNameField,
        materialNameDisplayConfig,
      }}
    >
      <span key={version}  className="setp-auto-1">
        {children}
      </span>
    </SettingsContext.Provider>
  );
}

export function useSettings(): SettingsContextValue {
  return useContext(SettingsContext);
}
