'use client';
import { tableActionKind } from './table/actionKinds';
import { P } from '../system/palette';

import React from 'react';
import Link from 'next/link';

/**
 * Canonical Button primitive family — execution lives in one place only.
 *
 * `Button` / `ActionButton` / `HeaderActionButton` are thin typed wrappers around
 * the single `ButtonPrimitive` below. The `mode` prop selects the family branch;
 * every branch keeps the exact markup, inline styles and classNames of the
 * original implementation so no consumer's visuals change.
 *
 * Hover/idle لهذه الأزرار انتقل إلى src/design/motion.css — لا useState ولا أنماط
 * حركة مكتوبة هنا؛ كل مدة/منحنى/رفع يُقرأ من --ds-* (src/design/tokens.css).
 */

export type ActionTone = 'primary' | 'save' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

/* قوالب الأزرار الخاصة: back = رجوع، row = إجراء صف جدول، save = حفظ، bar = شريط عرض، hero = زر البانر */
type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'outline' | 'ghost' | 'danger' | 'success' | 'back' | 'row' | 'save' | 'bar' | 'hero';
type ButtonSize = 'sm' | 'md' | 'lg';
type HeaderVariant = 'solid' | 'ghost' | 'danger';
type ButtonMode = 'standard' | 'action' | 'header';

/** المواصفات الموحّدة لعائلة الأزرار — كل خصائص الفروع في مكان واحد. */
interface ButtonPrimitiveProps {
  mode: ButtonMode;
  children?: React.ReactNode;
  onClick?: ((e: React.MouseEvent<HTMLButtonElement>) => void) | (() => void);
  href?: string;
  type?: 'button' | 'submit' | 'reset';
  variant?: ButtonVariant | HeaderVariant;
  size?: ButtonSize;
  icon?: React.ReactNode;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  className?: string;
  bare?: boolean;
  style?: React.CSSProperties;
  title?: string;
  ariaLabel?: string;
  role?: string;
  ariaSelected?: boolean;
  ariaExpanded?: boolean;
  ariaPressed?: boolean | 'mixed';
  ariaCurrent?: 'page' | 'step' | 'location' | 'date' | 'time' | 'true' | 'false' | boolean;
  tabIndex?: number;
  buttonRef?: React.Ref<HTMLButtonElement>;
  ariaHasPopup?: 'menu' | 'listbox' | 'tree' | 'grid' | 'dialog' | boolean;
  ariaControls?: string;
  onKeyDown?: React.KeyboardEventHandler<HTMLButtonElement>;
  onMouseDown?: React.MouseEventHandler<HTMLButtonElement>;
  onMouseUp?: React.MouseEventHandler<HTMLButtonElement>;
  onPointerDown?: React.PointerEventHandler<HTMLButtonElement>;
  dataAttrs?: Record<string, string | undefined>;
  /** فرع ActionButton */
  tone?: ActionTone;
  /** فرع HeaderActionButton */
  label?: string;
  color?: string;
  colorLight?: string;
  index?: number;
  active?: boolean;
  iconOnly?: boolean;
  gradient?: boolean;
  gradientIcon?: boolean;
}

/** الأزرار دي بتاخد الصنف الموحّد بتاعها (btn-save / btn-cancel)
    عشان تشترك في نفس الحجم والتأثيرات مع كل أزرار البرنامج. */
const TONE_CLASS: Partial<Record<ActionTone, string>> = {
  save: 'btn-save',
  danger: 'btn-cancel',
};

const TONE_COLORS: Record<ActionTone, string> = {
  /* حفظ = لون الوحدة (--sc) وإلا لون الموقع الموحّد */
  save: 'var(--sc, var(--btn-save-fallback, var(--btn-primary, var(--p-2563eb))))',
  primary: 'var(--btn-primary, var(--p-2563eb))',
  success: 'var(--btn-success, var(--p-16a34a))',
  warning: 'var(--btn-warning, var(--p-d97706))',
  danger: 'var(--btn-danger, var(--p-dc2626))',
  info: 'var(--btn-info, var(--p-0891b2))',
  neutral: 'var(--btn-neutral, var(--p-475569))',
};

/** Explicit amber actions share the reference header treatment everywhere. */
/**
 * لون النص فوق لون الزر نفسه (لا لون القسم): زر موف داخل قسم فاتح
 * كان ياخد --sc-on غامق من القسم فيبان أسود على موف. يُحسب من
 * لون الزر الفعلي ويُكتب --sc-on على الزر نفسه فيرثه قالب 38.
 */
function onColorFor(color: string): string {
  const m = /#([0-9a-f]{6})\b/i.exec(color) ?? /--p-([0-9a-f]{6})\b/i.exec(color);
  if (!m) return P['ffffff'];
  const n = parseInt(m[1], 16);
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.62 ? P['0f172a'] ?? '#0f172a' : P['ffffff'];
}

function isAmberAction(color: string): boolean {
  return [P['d97706'], P['b45309'], P['f59e0b'], 'var(--ds-flat-amber)', 'var(--ds-flat-amber-action)'].includes(color);
}

/** التنفيذ الوحيد لكل أزرار العائلة — الفروع لا تُكرَّر في ملفات أخرى. */
function ButtonPrimitive({
  mode,
  children,
  onClick,
  href,
  type,
  variant,
  size,
  icon,
  loading = false,
  disabled = false,
  fullWidth = false,
  className = '',
  bare = false,
  style,
  title,
  ariaLabel,
  role,
  ariaSelected,
  ariaExpanded,
  ariaPressed,
  ariaCurrent,
  tabIndex,
  buttonRef,
  ariaHasPopup,
  ariaControls,
  onKeyDown,
  onMouseDown,
  onMouseUp,
  onPointerDown,
  dataAttrs,
  tone = 'neutral',
  label = '',
  color = '',
  colorLight = '',
  index = 0,
  active = false,
  iconOnly = false,
  gradient = false,
  gradientIcon = false,
}: ButtonPrimitiveProps) {
  /* ── فرع الأزرار الإجرائية (ActionButton) ── */
  if (mode === 'action') {
    const actionColor = TONE_COLORS[tone];
    const toneClass = TONE_CLASS[tone];
    const cls = ['rm-action-btn', toneClass, className].filter(Boolean).join(' ');
    return (
      <button
        type={type ?? 'button'}
        title={title}
        onClick={onClick}
        disabled={disabled}
        className={cls}
        style={{ background: actionColor, ['--ui-action-tone' as string]: actionColor, ['--btn-c' as string]: actionColor } as React.CSSProperties}
      >
        {children}
      </button>
    );
  }

  /* ── فرع أزرار الترويسة (HeaderActionButton) ── */
  if (mode === 'header') {
    const shine = (
      <span
        className="hdr-shine"
        aria-hidden
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'var(--ds-shine-gradient)', pointerEvents: 'none', zIndex: 1 }}
      />
    );

    const headerVariant = (variant ?? 'solid') as HeaderVariant;
    if (headerVariant === 'ghost' || headerVariant === 'danger') {
      const isDanger = headerVariant === 'danger';
      const accent = isDanger ? P['dc2626'] : color;
      const compactStyle: React.CSSProperties = {
        animationDelay: `${0.05 + index * 0.06}s`,
        animationFillMode: 'backwards',
        padding: iconOnly ? 'var(--p-rem-0-5)' : 'var(--p-rem-0-5) var(--p-rem-0-95)',
        fontSize: 'var(--p-rem-0-88)',
        fontWeight: 700,
        lineHeight: 1,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.55 : 1,
        position: 'relative',
        ['--hdr-accent' as string]: accent,
        ['--ui-action-tone' as string]: accent,
        /* لون التأثير = لون الزر نفسه: ظل/هافر/تركيز أحمر لزر الخطر،
           ولا يورث لون القسم (كان زر إلغاء أحمر بظل أزرق). */
        ['--btn-c' as string]: accent,
        ['--btn-own' as string]: accent,
        ['--sc-on' as string]: onColorFor(accent),
      } as React.CSSProperties;
      const compactProps = {
        'data-amber-action': !isDanger && isAmberAction(color) ? 'true' : undefined,
        className: [
          'hdr-action-btn', 'hdr-action-btn--compact',
          isDanger ? 'hdr-action-btn--danger' : '',
          'group relative inline-flex items-center gap-1.5 dsr-pill overflow-hidden animate-slide-up shrink-0',
        ].filter(Boolean).join(' '),
        style: compactStyle,
        title: label,
        'aria-label': ariaLabel ?? label,
        'aria-expanded': ariaExpanded,
        'aria-controls': ariaControls,
        ['data-active' as string]: active ? 'true' : undefined,
      };
      const compactContent = (
        <>
          {shine}
          <span className="hdr-mini-icon" style={{ display: 'inline-flex', flexShrink: 0, position: 'relative', zIndex: 2 }}>{icon}</span>
          {!iconOnly && <span className="hdr-action-label" style={{ position: 'relative', zIndex: 2 }}>{label}</span>}
        </>
      );
      if (href) return <Link href={href} {...compactProps} aria-disabled={disabled || undefined} tabIndex={disabled ? -1 : undefined} onClick={disabled ? event=>event.preventDefault() : undefined}>{compactContent}</Link>;
      return <button type={type ?? 'button'} disabled={disabled} onClick={onClick} {...compactProps}>{compactContent}</button>;
    }

    const content = (
      <>
        {shine}
        <div className="hdr-solid-icon w-9 h-9 dsr-chip flex items-center justify-center shadow-lg shrink-0" style={{ background: gradientIcon ? `linear-gradient(145deg, ${colorLight}, ${color})` : 'var(--ds-color-white)', position: 'relative', zIndex: 2, flexShrink: 0, color: gradientIcon ? 'var(--ds-color-white)' : color }}>
          {icon}
        </div>
        <div style={{ position: 'relative', zIndex: 2 }}>
          <span className="hdr-action-label" style={{ fontWeight: 700, fontSize: 'var(--rem-0-95)' }}>{label}</span>
        </div>
      </>
    );

    const commonProps = {
      'data-amber-action': isAmberAction(color) ? 'true' : undefined,
      className: 'hdr-action-btn hdr-action-btn--solid group relative flex items-center gap-2 p-2 dsr-control overflow-hidden animate-slide-up shrink-0',
      style: {
        animationDelay: `${0.1 + index * 0.1}s`,
        animationFillMode: 'backwards' as const,
        background: gradient ? `linear-gradient(145deg, ${colorLight}, ${color})` : color,
        border: 'var(--p-px-1-5) solid var(--p-rgba-255-255-255-0-45)',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.55 : 1,
        color: P['ffffff'],
        ['--hdr-accent' as string]: color,
        ['--ui-action-tone' as string]: color,
        /* نفس القاعدة لأزرار الترويسة الملوّنة: التأثير من لون الزر،
           فزر الإلغاء الأحمر في أذيال النوافذ ياخد ظل وهافر أحمر. */
        ['--btn-c' as string]: color,
        ['--btn-own' as string]: color,
        ['--sc-on' as string]: onColorFor(color),
      } as React.CSSProperties,
      'aria-label': ariaLabel ?? label,
      'aria-expanded': ariaExpanded,
      'aria-controls': ariaControls,
    };

    if (href) return <Link href={href} {...commonProps} aria-disabled={disabled || undefined} tabIndex={disabled ? -1 : undefined} onClick={disabled ? event=>event.preventDefault() : undefined}>{content}</Link>;
    return <button type={type ?? 'button'} disabled={disabled} onClick={onClick} {...commonProps}>{content}</button>;
  }

  /* ── الفرع القياسي (Button) ── */
  if (bare) {
    /* قالب الزر: لو اتحدد variant في الوضع bare نفس الصنف الموحّد يتركّب هنا
       (btn + btn-variant + btn-size) بدل ما الصفحة تكتبه يدويًا في className. */
    const bareVariantCls: Record<string, string> = {
      primary: 'btn btn-primary', secondary: 'btn btn-secondary', tertiary: 'btn btn-secondary',
      outline: 'btn btn-outline', ghost: 'btn btn-ghost', danger: 'btn btn-danger', success: 'btn btn-success',
      back: 'btn-back', row: 'rm-action-btn', save: 'btn btn-primary btn-save', bar: 'pp-pres-bar-btn', hero: 'hw-btn',
    };
    const bareCls = variant && bareVariantCls[variant as string]
      ? [bareVariantCls[variant as string], size === 'sm' ? 'btn-sm' : size === 'lg' ? 'btn-lg' : '', className].filter(Boolean).join(' ')
      : className;
    return (
      <button
        ref={buttonRef}
        type={type}
        data-table-action={variant === 'row' || className.includes('rm-action-btn') ? tableActionKind(title || ariaLabel, children) : undefined}
        className={bareCls || undefined}
        style={style}
        title={title}
        aria-label={ariaLabel}
        role={role}
        aria-selected={ariaSelected}
        aria-expanded={ariaExpanded}
        aria-pressed={ariaPressed}
        aria-current={ariaCurrent}
        aria-haspopup={ariaHasPopup}
        aria-controls={ariaControls}
        tabIndex={tabIndex}
        disabled={disabled}
        onClick={onClick}
        onKeyDown={onKeyDown}
        onMouseDown={onMouseDown}
        onMouseUp={onMouseUp}
        onPointerDown={onPointerDown}
        {...dataAttrs}
      >
        {children}
      </button>
    );
  }
  const variantCls: Record<string, string> = {
    primary: 'btn-primary',
    secondary: 'btn-secondary',
    tertiary: 'btn-secondary',
    outline: 'btn-outline',
    ghost: 'btn-ghost',
    danger: 'btn-danger',
    success: 'btn-success',
  };
  const sizeCls = size === 'sm' ? 'btn-sm' : size === 'lg' ? 'btn-lg' : '';
  const base = `btn ${(variantCls[variant ?? 'primary'] ?? '')} ${sizeCls}${fullWidth ? ' w-full' : ''} ${className}`.trim();
  const off = disabled || loading;
  const cls = `${base}${off ? ' opacity-60 cursor-not-allowed' : ''}`;
  const content = (
    <>
      {icon && <span className="inline-flex shrink-0">{icon}</span>}
      <span className="inline-flex items-center gap-2">{children}</span>
      {loading && <span className="loading-spinner" aria-hidden />}
    </>
  );
  if (href && !off) return <a href={href} className={cls} aria-disabled={off}>{content}</a>;
  return (
    <button type={type ?? 'button'} className={cls} disabled={off} onClick={onClick} aria-busy={loading || undefined}>
      {content}
    </button>
  );
}

/** Button مركزي — يغطي Primary/Secondary/Tertiary/Outline/Ghost/Danger/Success + Icon/Loading/Disabled. */
export function Button({
  children,
  onClick,
  href,
  type,
  variant,
  size = 'md',
  icon,
  loading = false,
  disabled = false,
  fullWidth = false,
  className = '',
  bare = false,
  style,
  title,
  ariaLabel,
  role,
  ariaSelected,
  ariaExpanded,
  ariaPressed,
  ariaCurrent,
  tabIndex,
  buttonRef,
  ariaHasPopup,
  ariaControls,
  onKeyDown,
  onMouseDown,
  onMouseUp,
  onPointerDown,
  dataAttrs,
}: {
  children?: React.ReactNode;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  href?: string;
  type?: 'button' | 'submit' | 'reset';
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  className?: string;
  /**
   * وضع مطابق للزر الأصلي: يمرّر className/style/aria كما هي بلا أصناف btn.
   * للترحيل التدريجي للأزرار المكتوبة يدويًا مع الحفاظ على الشكل حرفيًا.
   */
  bare?: boolean;
  style?: React.CSSProperties;
  title?: string;
  ariaLabel?: string;
  role?: string;
  ariaSelected?: boolean;
  ariaExpanded?: boolean;
  ariaPressed?: boolean | 'mixed';
  ariaCurrent?: 'page' | 'step' | 'location' | 'date' | 'time' | 'true' | 'false' | boolean;
  tabIndex?: number;
  /** مرجع للزر نفسه (عند الحاجة لقياس/تمركز قائمة) */
  buttonRef?: React.Ref<HTMLButtonElement>;
  /** نوع القائمة المنبثقة من الزر */
  ariaHasPopup?: 'menu' | 'listbox' | 'tree' | 'grid' | 'dialog' | boolean;
  /** معرّف العنصر الذي يتحكم به الزر */
  ariaControls?: string;
  onKeyDown?: React.KeyboardEventHandler<HTMLButtonElement>;
  onMouseDown?: React.MouseEventHandler<HTMLButtonElement>;
  onMouseUp?: React.MouseEventHandler<HTMLButtonElement>;
  onPointerDown?: React.PointerEventHandler<HTMLButtonElement>;
  /** خصائص data-* إضافية تُمرّر كما هي في الوضع bare */
  dataAttrs?: Record<string, string | undefined>;
}) {
  return (
    <ButtonPrimitive
      mode="standard"
      onClick={onClick}
      href={href}
      type={type}
      variant={variant}
      size={size}
      icon={icon}
      loading={loading}
      disabled={disabled}
      fullWidth={fullWidth}
      className={className}
      bare={bare}
      style={style}
      title={title}
      ariaLabel={ariaLabel}
      role={role}
      ariaSelected={ariaSelected}
      ariaExpanded={ariaExpanded}
      ariaPressed={ariaPressed}
      ariaCurrent={ariaCurrent}
      tabIndex={tabIndex}
      buttonRef={buttonRef}
      ariaHasPopup={ariaHasPopup}
      ariaControls={ariaControls}
      onKeyDown={onKeyDown}
      onMouseDown={onMouseDown}
      onMouseUp={onMouseUp}
      onPointerDown={onPointerDown}
      dataAttrs={dataAttrs}
    >
      {children}
    </ButtonPrimitive>
  );
}

interface ActionButtonProps {
  children: React.ReactNode;
  tone?: ActionTone;
  title?: string;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  type?: 'button' | 'submit';
  disabled?: boolean;
  className?: string;
}

export function ActionButton({
  children,
  tone = 'neutral',
  title,
  onClick,
  type = 'button',
  disabled,
  className = '',
}: ActionButtonProps) {
  return (
    <ButtonPrimitive
      mode="action"
      tone={tone}
      title={title}
      onClick={onClick}
      type={type}
      disabled={disabled}
      className={className}
    >
      {children}
    </ButtonPrimitive>
  );
}

export function HeaderActionButton({
  label,
  icon,
  color,
  colorLight,
  index,
  onClick,
  href,
  variant = 'solid',
  active = false,
  iconOnly = false,
  disabled = false,
  gradient = false,
  gradientIcon = false,
  type,
  ariaExpanded,
  ariaControls,
  ariaLabel,
}: {
  label: string;
  icon: React.ReactNode;
  color: string;
  colorLight: string;
  index: number;
  onClick?: () => void;
  href?: string;
  variant?: 'solid' | 'ghost' | 'danger';
  active?: boolean;
  iconOnly?: boolean;
  disabled?: boolean;
  gradient?: boolean;
  /** أيقونة الزر بمربع متدرّج بدل الأبيض */
  gradientIcon?: boolean;
  type?: 'button' | 'submit' | 'reset';
  ariaExpanded?: boolean;
  ariaControls?: string;
  ariaLabel?: string;
}) {
  return (
    <ButtonPrimitive
      mode="header"
      label={label}
      icon={icon}
      color={color}
      colorLight={colorLight}
      index={index}
      onClick={onClick}
      href={href}
      variant={variant}
      active={active}
      iconOnly={iconOnly}
      disabled={disabled}
      gradient={gradient}
      gradientIcon={gradientIcon}
      type={type}
      ariaExpanded={ariaExpanded}
      ariaControls={ariaControls}
      ariaLabel={ariaLabel}
    />
  );
}

/** ButtonLink: نفس قالب الزر لكن رابط (next/link) — الصفحات ما تكتبش className="btn ..." يدويًا. */
export function ButtonLink({
  href,
  variant = 'primary',
  size,
  className = '',
  children,
  ...rest
}: Omit<React.ComponentProps<typeof Link>, 'href' | 'className'> & {
  href: string;
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const v: Record<string, string> = {
    primary: 'btn btn-primary', secondary: 'btn btn-secondary', outline: 'btn btn-outline',
    ghost: 'btn btn-ghost', danger: 'btn btn-danger', success: 'btn btn-success',
    back: 'btn-back', row: 'rm-action-btn', save: 'btn btn-primary btn-save', bar: 'pp-pres-bar-btn', hero: 'hw-btn',
  };
  const cls = [v[variant], size === 'sm' ? 'btn-sm' : size === 'lg' ? 'btn-lg' : '', className].filter(Boolean).join(' ');
  return <Link href={href} className={cls} data-table-action={variant === 'row' ? tableActionKind(rest.title, children) : undefined} {...rest}>{children}</Link>;
}
