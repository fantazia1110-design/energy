'use client';

/**
 * مزود واحد للتنسيق: يقرأ إعدادات الأرقام/العملة/الوحدات ويعيد دوال التنسيق الموحّدة.
 * استخدمه في أي مكوّن بدل toFixed/toLocaleString/Intl أو كتابة رمز العملة يدويًا.
 * يشترك في SettingsContext فيُعاد رسم المكوّن عند تغيير إعداد الأرقام (بلا تغيير في الشكل الحالي).
 */
import { useSettings } from '@/components/providers/SettingsProvider';
import { formatNumber, formatWeight, formatDigits, getProgramCurrencySymbol, getProgramCurrencyName } from '@/lib/number-format';
import { formatMoney, formatMoneyLean, formatPercent, formatDate, formatTime, formatDateTime, formatQty, unitSymbol, currencySymbol } from '@/lib/display-format';

export function useFormat() {
  const { numberFormatConfig, numberLocale } = useSettings();
  return {
    /** إعدادات الأرقام الحالية (للقراءة فقط) */
    numberFormat: numberFormatConfig,
    numberLocale,
    number: formatNumber,
    weight: formatWeight,
    digits: formatDigits,
    money: formatMoney,
    moneyLean: formatMoneyLean,
    percent: formatPercent,
    date: formatDate,
    time: formatTime,
    dateTime: formatDateTime,
    qty: formatQty,
    unitSymbol,
    currencySymbol,
    programCurrencySymbol: getProgramCurrencySymbol,
    programCurrencyName: getProgramCurrencyName,
  } as const;
}
