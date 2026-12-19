'use client';
import React from 'react';
import Field from './Field';

/** Props for the canonical text control. */
export interface TextFieldProps {
  label?: React.ReactNode;
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  readOnly?: boolean;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  name?: string;
  id?: string;
  type?: string;
  required?: boolean;
  className?: string;
  /** عنصر التحكم فقط بدون Field — للاستخدام داخل Field موجود بالفعل */
  bare?: boolean;
  /** لا يضيف صنف .input — للحقول ذات التنسيق الخاص (جداول التكلفة) */
  plain?: boolean;
  /** قيمة ابتدائية لحقل غير مُتحكَّم به (شاشات المعاينة) */
  defaultValue?: string | number;
  dir?: 'rtl' | 'ltr' | 'auto';
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  autoComplete?: string;
  /** للأنواع الرقمية: أقل قيمة/خطوة الزيادة كما في <input> الأصلي */
  min?: number | string;
  max?: number | string;
  step?: number | string;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  /** ربط عنصر <datalist> للاقتراحات */
  list?: string;
  /** لغة المحتوى — تُمرَّر للعنصر كما هي (en للكود/الأرقام) */
  lang?: string;
  /** تسمية للقارئ الصوتي عند غياب label مرئي */
  ariaLabel?: string;
  /** وصف إضافي للقارئ الصوتي (id لعنصر نصي) */
  ariaDescribedBy?: string;
  /** تجاوز aria-invalid يدويًا (عندما لا يكون الخطأ عبر error) */
  ariaInvalid?: boolean;
  /** حالة قراءة صريحة للقارئ الصوتي (مفيدة عند تعطيل التبويب على حقل للقراءة فقط) */
  ariaReadOnly?: boolean;
  /** ترتيب التنقل بالتبويب — -1 يمنع الوصول بالتبويب مع إبقاء الحقل مقروءًا */
  tabIndex?: number;
  /** معرّف اختبار (data-testid) — للاستخدام في اختبارات E2E فقط */
  testId?: string;
  onBlur?: () => void;
  onFocus?: () => void;
  /** مرجع للعنصر نفسه (للتحكم في التحديد/التمركز) */
  inputRef?: React.Ref<HTMLInputElement>;
  /** تلميح يظهر عند الوقوف على الحقل */
  title?: string;
  /** إعدادات التصحيح التلقائي في المتصفح */
  autoCorrect?: string;
  /** إعدادات الكتابة التلقائية للأحرف الكبيرة */
  autoCapitalize?: string;
  /** منع مديري كلمات المرور من تعبئة الحقل */
  dataLpIgnore?: boolean;
  /** وسم نوع النموذج لمنع التعبئة التلقائية */
  dataFormType?: string;
  onKeyDown?: React.KeyboardEventHandler<HTMLInputElement>;
  autoFocus?: boolean;
  spellCheck?: boolean;
  /** نمط سطري للعنصر نفسه فقط (عرض/محاذاة) — لا ألوان */
  style?: React.CSSProperties;
}

/** Text Field مركزي: label + hint + error + required عبر Field. */
export default function TextField({
  label,
  value,
  onChange,
  placeholder,
  disabled,
  readOnly,
  hint,
  error,
  name,
  id,
  type = 'text',
  required,
  className,
  bare = false,
  plain = false,
  defaultValue,
  dir,
  inputMode,
  autoComplete,
  min,
  max,
  minLength,
  step,
  maxLength,
  pattern,
  list,
  lang,
  ariaLabel,
  ariaDescribedBy,
  ariaInvalid,
  ariaReadOnly,
  tabIndex,
  testId,
  onBlur,
  onFocus,
  inputRef,
  title,
  autoCorrect,
  autoCapitalize,
  dataLpIgnore,
  dataFormType,
  onKeyDown,
  autoFocus,
  spellCheck,
  style,
}: TextFieldProps) {
  const isSearch = type === 'search' || /ابحث|بحث|دوّر|دور في/.test(`${placeholder ?? ''} ${ariaLabel ?? ''}`) || /(?:search-input|header-search-input|matpick-search)/.test(className ?? '');
  const control = (
    <input
      data-search-control={isSearch ? 'true' : undefined}
      ref={inputRef}
      id={id}
      title={title}
      autoCorrect={autoCorrect}
      autoCapitalize={autoCapitalize}
      data-lpignore={dataLpIgnore ? 'true' : undefined}
      data-form-type={dataFormType}
      className={plain ? (className ?? '') : `input${className ? ` ${className}` : ''}`}
      type={type}
      value={value === undefined && defaultValue !== undefined ? undefined : value ?? ''}
      defaultValue={value === undefined && defaultValue !== undefined ? defaultValue : undefined}
      placeholder={placeholder}
      disabled={disabled}
      readOnly={readOnly}
      name={name}
      required={required}
      dir={dir}
      inputMode={inputMode}
      autoComplete={autoComplete}
      min={min}
      max={max}
      minLength={minLength}
      step={step}
      maxLength={maxLength}
      pattern={pattern}
      list={list}
      lang={lang}
      aria-label={ariaLabel ?? (isSearch && !label ? placeholder : undefined)}
      aria-invalid={ariaInvalid ?? (error ? true : undefined)}
      aria-describedby={ariaDescribedBy}
      aria-readonly={ariaReadOnly}
      tabIndex={tabIndex}
      data-testid={testId}
      onBlur={onBlur}
      onFocus={onFocus}
      onKeyDown={onKeyDown}
      autoFocus={autoFocus}
      spellCheck={spellCheck}
      style={style}
      onChange={(e) => onChange?.(e.target.value)}
    />
  );

  if (bare) return control;

  return (
    <Field label={label} htmlFor={id} error={error} hint={hint} required={required}>
      {control}
    </Field>
  );
}
