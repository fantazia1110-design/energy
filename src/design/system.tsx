'use client';
/* ═══ system المركزي — ملفات مدموجة في system.tsx (بانر باسم كل ملف أصلي). ═══ */

import { P } from '@/design/palette/shared';
import { UI_FONTS, AR_FONTS, EN_FONTS, FR_FONTS, fontByLang, NUM_FONTS, UI_FONT_PRESETS, NUM_FONT_PRESETS, uiFontById, numFontById, studioFontsHref, toArabicIndic } from '@/lib/core';
export { UI_FONTS, AR_FONTS, EN_FONTS, FR_FONTS, fontByLang, NUM_FONTS, UI_FONT_PRESETS, NUM_FONT_PRESETS, uiFontById, numFontById, studioFontsHref, toArabicIndic };
import { DEFAULT_UI_FONT, DEFAULT_AR_FONT, DEFAULT_EN_FONT, DEFAULT_FR_FONT, DEFAULT_NUM_FONT } from '@/lib/core';
export { DEFAULT_UI_FONT, DEFAULT_AR_FONT, DEFAULT_EN_FONT, DEFAULT_FR_FONT, DEFAULT_NUM_FONT };
import { DEFAULT_SETTINGS_SPECS, countEngineSettings, settingsOfEngine, THEME_PRESETS, THEME_BY_ID, DEFAULT_THEME_ID } from '@/lib/core';
export { DEFAULT_SETTINGS_SPECS, countEngineSettings, settingsOfEngine, THEME_PRESETS, THEME_BY_ID, DEFAULT_THEME_ID };
import { POLICY_KEY, LEGACY_POLICY_KEY, CHANGELOG_KEY, THEMING_KEY, VIEW_PREFS_KEY, CONTROL_EVENT, DEFAULT_RADIUS_PX, policyBool, policyDefaultViewMode, policyUploadMaxMb, policyCompressionQuality, policyPageSize, isOverridden, buildDefaultPolicy, mergePolicy, readPolicy, readValue, logChange, readChangeLog, writePolicy, setSetting, resetEnginePolicy, resetAllPolicy, readSectionTheming, writeSectionTheming, applyPolicy, applySectionTheming, FONTS_KEY, readFontSelection, applyFontSelection, writeFontSelection } from '@/lib/core';
export { POLICY_KEY, LEGACY_POLICY_KEY, CHANGELOG_KEY, THEMING_KEY, VIEW_PREFS_KEY, CONTROL_EVENT, DEFAULT_RADIUS_PX, policyBool, policyDefaultViewMode, policyUploadMaxMb, policyCompressionQuality, policyPageSize, isOverridden, buildDefaultPolicy, mergePolicy, readPolicy, readValue, logChange, readChangeLog, writePolicy, setSetting, resetEnginePolicy, resetAllPolicy, readSectionTheming, writeSectionTheming, applyPolicy, applySectionTheming, FONTS_KEY, readFontSelection, applyFontSelection, writeFontSelection };
export type { ChangeLogEntry, FontSelection } from '@/lib/core';
import type { ChangeLogEntry, FontSelection } from '@/lib/core';
export { P };
import { Banknote, Barcode, Boxes, Calendar, CalendarClock, Check, CircleDollarSign, Clock, CreditCard, Dot, Hash, Image as ImageIcon, Landmark, Layers, Link2, ListFilter, type LucideIcon, Mail, MapPin, Palette, Percent, Phone, Ruler, Scale, Shapes, StickyNote, Tag, ToggleLeft, Truck, Type, User, Wallet, Warehouse } from 'lucide-react';
import { Modal } from '@/design/primitives';
import { FieldIcon } from '@/design/primitives';
import React from 'react';
import { ColorField, ControlCenter, NumberField } from '@/design/control';
import { ActionButton, AutoGrowTextarea, Badge, Button, ButtonLink, Card, CardShell, Chips, ColorFamilies, ColorSwatches, ConfirmDialog, CurrencyBadge, DataTable, DateTimePicker, DeleteConfirm, EmptyState, Field, FilterBar, FormCard, FormFooter, FormTabs, HeaderActionButton, HeaderImportExport, MeasureField, MoneyAmount, RMCode, RMMoney, RMStatusPill, RMTableCard, SearchField, Select, Skeleton, Stable, StatCard, StatusBadge, SupplierCard, Table, TextField, Textarea, ToastProvider, UnitBadge, UnitSelect, type ActionTone, useToast } from '@/design/primitives';

export type PaletteKey = keyof typeof P;

/* ═════════ src/design/system/control/specs.ts (مدمج) ═════════ */
/**
 * BRAVO — المواصفة القياسية لكل محركات الإعدادات (10 محركات / 54 إعدادًا).
 *
 * لا تُكتب قيم ألوان أو مقاسات في الشاشات: كل إعداد يُقرأ من هنا.
 * ترتيب هذه المصفوفة هو ترتيب الظهور في شاشة التحكم المركزي.
 */

export const ENGINES: EngineSpec[] = [
  {
    id: 'layout',
    labelAr: 'محرك التخطيط',
    labelEn: 'Layout Engine',
    descriptionAr: 'طي القائمة، كثافة الواجهة، اتساع اللوحات، وشريط الهاتف السفلي.',
    icon: 'LayoutDashboard',
    accent: 'engine-layout',
  },
  {
    id: 'theme',
    labelAr: 'محرك الثيمات والألوان',
    labelEn: 'Theme Engine',
    descriptionAr: 'الثيم العام للمنصة، ألوان الأقسام الستة، حجم الخط العام، وتوضيح النصوص العالي.',
    icon: 'Palette',
    accent: 'engine-theme',
  },
  {
    id: 'animation',
    labelAr: 'محرك الحركة',
    labelEn: 'Animation Engine',
    descriptionAr: 'انتقالات الصفحات، التحويم، الضغط، التوهج، والتكبير السلس.',
    icon: 'Sparkles',
    accent: 'engine-animation',
  },
  {
    id: 'visual_effects',
    labelAr: 'محرك المؤثرات البصرية',
    labelEn: 'Visual Effects',
    descriptionAr: 'الزجاجية، ظلال العمق، التدرجات المحيطة، واستدارة الزوايا.',
    icon: 'Blend',
    accent: 'engine-visual',
  },
  {
    id: 'table_grid',
    labelAr: 'محرك الجداول والشبكات',
    labelEn: 'Table & Grid',
    descriptionAr: 'وضع العرض الافتراضي، تثبيت الرؤوس، حجم الصفحة، والتحديد المتعدد.',
    icon: 'Table2',
    accent: 'engine-table',
  },
  {
    id: 'media',
    labelAr: 'محرك الصور والوسائط',
    labelEn: 'Media Engine',
    descriptionAr: 'حد الرفع، جودة الضغط، وتخزين أيقونات البرنامج العامة فقط.',
    icon: 'Image',
    accent: 'engine-media',
  },
  {
    id: 'localization',
    labelAr: 'محرك اللغات والتوطين',
    labelEn: 'Localization',
    descriptionAr: 'اللغة واتجاه الصفحة، شكل الأرقام، والدولة الافتراضية.',
    icon: 'Globe',
    accent: 'engine-localization',
  },
  {
    id: 'currency_units',
    labelAr: 'محرك العملات والوحدات',
    labelEn: 'Currency & Units',
    descriptionAr: 'العملة الأساسية، المزامنة التلقائية للصرف، شكل ولمعان شارات العملات، وخانات المبالغ.',
    icon: 'Coins',
    accent: 'engine-currency',
  },
  {
    id: 'permissions_workflow',
    labelAr: 'محرك الصلاحيات وسير العمل',
    labelEn: 'Workflow Engine',
    descriptionAr: 'الوضع المحاسبي، الترحيل التلقائي، اعتماد الجودة، وتسجيل تعارضات العمل دون إنترنت.',
    icon: 'GitBranch',
    accent: 'engine-workflow',
  },
  {
    id: 'security_backup',
    labelAr: 'محرك الأمان والنسخ الاحتياطي',
    labelEn: 'Security & Backup',
    descriptionAr: 'صلاحية الجلسة، عدد الأجهزة، منع المشاركة، والنسخ المشفّر.',
    icon: 'ShieldCheck',
    accent: 'engine-security',
  },
];

/** لون كل محرك (اسم توكن CSS) — يُقرأ من control.css. */
export const ENGINE_ACCENT_VARS: Record<EngineId, string> = {
  layout: 'var(--ct-engine-layout)',
  theme: 'var(--ct-engine-theme)',
  animation: 'var(--ct-engine-animation)',
  visual_effects: 'var(--ct-engine-visual)',
  table_grid: 'var(--ct-engine-table)',
  media: 'var(--ct-engine-media)',
  localization: 'var(--ct-engine-localization)',
  currency_units: 'var(--ct-engine-currency)',
  permissions_workflow: 'var(--ct-engine-workflow)',
  security_backup: 'var(--ct-engine-security)',
};

export { Button, ButtonLink, ActionButton, HeaderActionButton } from '@/design/primitives';
export { Card, CardShell, FormCard, FormFooter, StatCard, RMTableCard } from '@/design/primitives';
export { Badge, StatusBadge, RMStatusPill, CurrencyBadge, UnitBadge } from '@/design/primitives';
export { TextField as Input, TextField as TextField } from '@/design/primitives';
export { Select as Select } from '@/design/primitives';
export { NumberField as NumberField } from '@/design/primitives';
export { AutoGrowTextarea as AutoGrowTextarea } from '@/design/primitives';
export { DataTable as DataTable } from '@/design/primitives';
export { Modal as Modal } from '@/design/primitives';
export { Field } from '@/design/primitives';
export { FieldIcon as FieldIcon } from '@/design/primitives';
export { ConfirmDialog } from '@/design/primitives';
export { DeleteConfirm as DeleteConfirm } from '@/design/primitives';
export { ToastProvider as ToastProvider, useToast } from '@/design/primitives';
export { FormTabs as Tabs } from '@/design/primitives';
export { Sidebar } from '@/components/shell';
export { PageHeader } from '@/components/shell';
/* ═════════ src/design/registry.ts (مدمج) ═════════ */
/** Stable IDs for the canonical BRAVO design-system surface. */
export const DESIGN_COMPONENT_IDS = [
  'button',
  'action-button',
  'header-action-button',
  'card',
  'form-card',
  'stat-card',
  'table-card',
  'badge',
  'status-badge',
  'currency-badge',
  'unit-badge',
  'text',
  'field',
  'text-input',
  'number-input',
  'money-input',
  'measure-input',
  'select',
  'unit-select',
  'date-input',
  'datetime-input',
  'toggle',
  'checkbox',
  'textarea',
  'color-input',
  'color-swatches',
  'color-families',
  'search-field',
  'chips',
  'chip',
  'skeleton',
  'progress',
  'alert',
  'filter-bar',
  'filter-chips',
  'toast',
  'data-table',
  'text-cell',
  'code-cell',
  'money-cell',
  'measure-cell',
  'status-cell',
  'actions-cell',
  'modal',
  'confirm-dialog',
  'delete-confirm',
  'feedback',
  'empty-state',
] as const;

export type ComponentId = (typeof DESIGN_COMPONENT_IDS)[number];
export type DesignComponentId = ComponentId;

/**
 * Component IDs used by a section, grouped by their UI responsibility.
 * This contract intentionally contains IDs only; implementations stay in the
 * central registry and are never imported from section metadata.
 */
export interface SectionComponentUsage {
  readonly boxes: readonly ComponentId[];
  readonly buttons: readonly ComponentId[];
  readonly tables: readonly ComponentId[];
  readonly badges: readonly ComponentId[];
  readonly forms: readonly ComponentId[];
}

export interface ComponentRegistryEntry {
  readonly implementationPath: `src/${string}`;
  readonly variants: readonly string[];
  readonly states: readonly string[];
}

type ComponentRegistry = { readonly [K in ComponentId]: ComponentRegistryEntry };

/** Metadata only: unified primitives live in src/design/primitives; legacy
 *  src/components/ui paths remain as compatibility facades. */
export const COMPONENT_REGISTRY = {
  button: {
    implementationPath: 'src/design/primitives/Button.tsx',
    variants: ['primary', 'secondary', 'tertiary', 'outline', 'ghost', 'danger', 'success'],
    states: ['default', 'hover', 'focus', 'active', 'disabled', 'loading'],
  },
  'action-button': {
    implementationPath: 'src/design/primitives/Button.tsx',
    variants: ['primary', 'save', 'success', 'warning', 'danger', 'info', 'neutral'],
    states: ['default', 'hover', 'focus', 'disabled'],
  },
  'header-action-button': {
    implementationPath: 'src/design/primitives/Button.tsx',
    variants: ['solid', 'ghost', 'danger'],
    states: ['default', 'hover', 'active', 'disabled', 'icon-only', 'gradient'],
  },
  card: {
    implementationPath: 'src/design/primitives/Card.tsx',
    variants: ['default', 'accented'],
    states: ['default', 'header', 'footer'],
  },
  'form-card': {
    implementationPath: 'src/design/primitives/Card.tsx',
    variants: ['default', 'accented'],
    states: ['default', 'header', 'footer'],
  },
  'stat-card': {
    implementationPath: 'src/design/primitives/Card.tsx',
    variants: ['default', 'gradient-icon'],
    states: ['default', 'hover', 'trend', 'subtitle'],
  },
  'table-card': {
    implementationPath: 'src/design/primitives/Card.tsx',
    variants: ['default'],
    states: ['default', 'loading', 'empty'],
  },
  badge: {
    implementationPath: 'src/design/primitives/Badge.tsx',
    variants: ['neutral', 'blue', 'indigo', 'green', 'amber', 'orange', 'red'],
    states: ['default', 'hover'],
  },
  'status-badge': {
    implementationPath: 'src/design/primitives/Badge.tsx',
    variants: ['neutral', 'blue', 'indigo', 'green', 'test-amber', 'amber', 'orange', 'red', 'custom'],
    states: ['default', 'known', 'unknown'],
  },
  'currency-badge': {
    implementationPath: 'src/design/primitives/Badge.tsx',
    variants: ['xs', 'sm', 'md'],
    states: ['default', 'hover', 'accented'],
  },
  'unit-badge': {
    implementationPath: 'src/design/primitives/Badge.tsx',
    variants: ['xs', 'sm', 'md'],
    states: ['default', 'hover', 'accented'],
  },
  text: {
    implementationPath: 'src/design/primitives/field/TextField.tsx',
    variants: ['text'],
    states: ['default', 'focus', 'error', 'disabled', 'read-only'],
  },
  field: {
    implementationPath: 'src/design/primitives/field/Field.tsx',
    variants: ['default'],
    states: ['default', 'required', 'hint', 'error'],
  },
  'text-input': {
    implementationPath: 'src/design/primitives/field/TextField.tsx',
    variants: ['text', 'email', 'password', 'tel', 'url'],
    states: ['default', 'focus', 'error', 'disabled', 'read-only'],
  },
  'number-input': {
    implementationPath: 'src/design/primitives/field/NumberField.tsx',
    variants: ['decimal'],
    states: ['default', 'focus', 'error', 'disabled', 'read-only'],
  },
  'money-input': {
    implementationPath: 'src/design/primitives/field/MeasureField.tsx',
    variants: ['currency'],
    states: ['default', 'focus', 'error', 'disabled', 'read-only'],
  },
  'measure-input': {
    implementationPath: 'src/design/primitives/field/MeasureField.tsx',
    variants: ['unit'],
    states: ['default', 'focus', 'error', 'disabled', 'read-only'],
  },
  select: {
    implementationPath: 'src/design/primitives/field/Select.tsx',
    variants: ['default', 'searchable'],
    states: ['default', 'open', 'selected', 'error', 'disabled', 'read-only'],
  },
  'unit-select': {
    implementationPath: 'src/design/primitives/field/UnitSelect.tsx',
    variants: ['xs', 'sm', 'md'],
    states: ['default', 'open', 'selected', 'disabled'],
  },
  'date-input': {
    implementationPath: 'src/design/primitives/field/DateTimePicker.tsx',
    variants: ['date'],
    states: ['default', 'open', 'selected', 'error', 'disabled', 'read-only'],
  },
  'datetime-input': {
    implementationPath: 'src/design/primitives/field/DateTimePicker.tsx',
    variants: ['datetime'],
    states: ['default', 'open', 'selected', 'error', 'disabled', 'read-only'],
  },
  toggle: {
    implementationPath: 'src/design/primitives/field/ChoiceFields.tsx',
    variants: ['default'],
    states: ['checked', 'unchecked', 'focus', 'disabled', 'read-only'],
  },
  checkbox: {
    implementationPath: 'src/design/primitives/field/ChoiceFields.tsx',
    variants: ['default', 'indeterminate'],
    states: ['checked', 'unchecked', 'indeterminate', 'focus', 'disabled', 'read-only'],
  },
  textarea: {
    implementationPath: 'src/design/primitives/field/Textarea.tsx',
    variants: ['default', 'auto-grow'],
    states: ['default', 'focus', 'error', 'disabled', 'read-only'],
  },
  'color-input': {
    implementationPath: 'src/design/primitives/field/ColorField.tsx',
    variants: ['default', 'with-presets'],
    states: ['default', 'focus', 'error', 'disabled'],
  },
  'color-swatches': {
    implementationPath: 'src/design/primitives/field/ColorSwatches.tsx',
    variants: ['default', 'quality'],
    states: ['default', 'selected', 'focus', 'disabled'],
  },
  'color-families': {
    implementationPath: 'src/design/primitives/field/ColorFamilies.tsx',
    variants: ['default'],
    states: ['default', 'selected', 'hover'],
  },
  'search-field': {
    implementationPath: 'src/design/primitives/field/SearchField.tsx',
    variants: ['instant', 'debounced'],
    states: ['default', 'focus', 'error', 'disabled'],
  },
  chips: {
    implementationPath: 'src/design/primitives/Chips.tsx',
    variants: ['single', 'multiple'],
    states: ['default', 'active', 'focus', 'disabled'],
  },
  chip: {
    implementationPath: 'src/design/primitives/Chips.tsx',
    variants: ['default', 'with-count', 'with-icon'],
    states: ['default', 'active', 'focus', 'disabled'],
  },
  skeleton: {
    implementationPath: 'src/design/primitives/feedback/Skeleton.tsx',
    variants: ['block', 'text-lines'],
    states: ['loading'],
  },
  progress: {
    implementationPath: 'src/design/primitives/feedback/Progress.tsx',
    variants: ['sm', 'md', 'lg'],
    states: ['default', 'with-label', 'with-value'],
  },
  alert: {
    implementationPath: 'src/design/primitives/feedback/Feedback.tsx',
    variants: ['success', 'warning', 'error', 'info'],
    states: ['default', 'with-title', 'with-action'],
  },
  'filter-bar': {
    implementationPath: 'src/design/primitives/FilterBar.tsx',
    variants: ['default', 'with-search', 'with-reset'],
    states: ['default', 'active'],
  },
  'filter-chips': {
    implementationPath: 'src/design/primitives/FilterBar.tsx',
    variants: ['single', 'multiple'],
    states: ['default', 'active', 'disabled'],
  },
  toast: {
    implementationPath: 'src/design/primitives/feedback/Toast.tsx',
    variants: ['success', 'error', 'info', 'warning'],
    states: ['visible', 'dismissed'],
  },
  'data-table': {
    implementationPath: 'src/design/primitives/table/DataTable.tsx',
    variants: ['default', 'loading', 'empty', 'paginated'],
    states: ['default', 'row-hover', 'selected', 'loading', 'empty'],
  },
  'text-cell': {
    implementationPath: 'src/design/primitives/Table.tsx',
    variants: ['default'],
    states: ['default'],
  },
  'code-cell': {
    implementationPath: 'src/design/primitives/Table.tsx',
    variants: ['default'],
    states: ['default', 'hover'],
  },
  'money-cell': {
    implementationPath: 'src/design/primitives/Text.tsx',
    variants: ['xs', 'sm', 'md'],
    states: ['default', 'hover', 'accented'],
  },
  'measure-cell': {
    implementationPath: 'src/design/primitives/Badge.tsx',
    variants: ['xs', 'sm', 'md'],
    states: ['default', 'hover', 'accented'],
  },
  'status-cell': {
    implementationPath: 'src/design/primitives/Badge.tsx',
    variants: ['neutral', 'blue', 'indigo', 'green', 'test-amber', 'amber', 'orange', 'red', 'custom'],
    states: ['known', 'unknown'],
  },
  'actions-cell': {
    implementationPath: 'src/design/primitives/Table.tsx',
    variants: ['default', 'end'],
    states: ['default', 'focus', 'disabled'],
  },
  modal: {
    implementationPath: 'src/design/primitives/overlay/Modal.tsx',
    variants: ['default', 'danger', 'dark', 'card-header'],
    states: ['open', 'closed'],
  },
  'confirm-dialog': {
    implementationPath: 'src/design/primitives/overlay/Dialogs.tsx',
    variants: ['default', 'danger', 'warning'],
    states: ['open', 'closed', 'loading'],
  },
  'delete-confirm': {
    implementationPath: 'src/design/primitives/overlay/DeleteConfirm.tsx',
    variants: ['default'],
    states: ['open', 'closed', 'deleting'],
  },
  feedback: {
    implementationPath: 'src/design/primitives/feedback/Feedback.tsx',
    variants: ['info', 'success', 'warning', 'error'],
    states: ['inline', 'loading', 'permission', 'offline'],
  },
  'empty-state': {
    implementationPath: 'src/design/primitives/feedback/EmptyState.tsx',
    variants: ['default'],
    states: ['empty', 'with-description', 'with-action'],
  },
} satisfies ComponentRegistry;

export function getComponentRegistryEntry(id: ComponentId): ComponentRegistryEntry {
  return COMPONENT_REGISTRY[id];
}

/* ═══ جرد مكوّنات الأقسام — مدمج هنا (سجل مكوّنات واحد) ═══ */
/* AUTO-GENERATED — متولّد من الكود نفسه.
 * المصدر: scripts/gen_registry.py
 * بيشمول الاستيرادات غير المباشرة (view → sub-components → ui).
 * عدّله من هناك مش من هنا.
 */

export interface InventoryComponent {
  name: string;
  file: string;
  shared: boolean;
}

export interface SectionInventory {
  key: string;
  label: string;
  views: string[];
  components: InventoryComponent[];
  /** مستخدم في القسم ومعمول له قالب */
  noTemplate: string[];
  /** مكتوب في التمبليت بس مش مستخدم فعليًا في القسم */
  orphanTemplate: string[];
}

export const SECTION_COMPONENT_INVENTORY: Record<string, SectionInventory> = {
  'academy': {
    key: 'academy',
    label: 'الأكاديمية',
    views: [
      'AcademyView.tsx',
    ],
    components: [
      { name: 'CurrencyBadge', file: 'src/components/ui/CurrencyBadge.tsx', shared: true },
      { name: 'StatusBadge', file: 'src/components/ui/StatusBadge.tsx', shared: true },
      { name: 'RMCode', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMMoney', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMStatusPill', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMTableCard', file: 'src/components/ui/rm-table.tsx', shared: false },
    ],
    noTemplate: [

    ],
    orphanTemplate: [
      'HeaderActionButton',
      'HeaderImportExport',
      'SectionHeaderBar',
    ],
  },
  'books': {
    key: 'books',
    label: 'الكتب',
    views: [
      'BooksView.tsx',
    ],
    components: [
      { name: 'CurrencyBadge', file: 'src/components/ui/CurrencyBadge.tsx', shared: true },
      { name: 'StatCard', file: 'src/components/ui/StatCard.tsx', shared: true },
      { name: 'StatusBadge', file: 'src/components/ui/StatusBadge.tsx', shared: true },
      { name: 'RMCode', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMMoney', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMStatusPill', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMTableCard', file: 'src/components/ui/rm-table.tsx', shared: false },
    ],
    noTemplate: [

    ],
    orphanTemplate: [
      'HeaderActionButton',
      'HeaderImportExport',
      'SectionHeaderBar',
    ],
  },
  'category-manager': {
    key: 'category-manager',
    label: 'category-manager',
    views: [
      'CategoryManagerView.tsx',
    ],
    components: [
      { name: 'CurrencyBadge', file: 'src/components/ui/CurrencyBadge.tsx', shared: true },
      { name: 'DeleteConfirm', file: 'src/components/ui/DeleteConfirm.tsx', shared: true },
      { name: 'HeaderActionButton', file: 'src/components/ui/HeaderActionButton.tsx', shared: true },
      { name: 'Modal', file: 'src/components/ui/Modal.tsx', shared: true },
      { name: 'StatusBadge', file: 'src/components/ui/StatusBadge.tsx', shared: true },
      { name: 'RMCode', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMMoney', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMStatusPill', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMTableCard', file: 'src/components/ui/rm-table.tsx', shared: false },
    ],
    noTemplate: [
      'CurrencyBadge',
      'DeleteConfirm',
      'HeaderActionButton',
      'Modal',
      'StatusBadge',
      'RMCode',
      'RMMoney',
      'RMStatusPill',
      'RMTableCard',
    ],
    orphanTemplate: [

    ],
  },
  'currencies-manager': {
    key: 'currencies-manager',
    label: 'currencies-manager',
    views: [
      'CurrenciesManagerView.tsx',
    ],
    components: [
      { name: 'DeleteConfirm', file: 'src/components/ui/DeleteConfirm.tsx', shared: true },
      { name: 'Modal', file: 'src/components/ui/Modal.tsx', shared: true },
      { name: 'Select', file: 'src/components/ui/Select.tsx', shared: true },
      { name: 'StatCard', file: 'src/components/ui/StatCard.tsx', shared: true },
    ],
    noTemplate: [
      'DeleteConfirm',
      'Modal',
      'Select',
      'StatCard',
    ],
    orphanTemplate: [

    ],
  },
  'customers': {
    key: 'customers',
    label: 'العملاء',
    views: [
      'CustomersView.tsx',
    ],
    components: [
      { name: 'CurrencyBadge', file: 'src/components/ui/CurrencyBadge.tsx', shared: true },
      { name: 'DataTable', file: 'src/design/primitives/table/DataTable.tsx', shared: true },
      { name: 'DeleteConfirm', file: 'src/components/ui/DeleteConfirm.tsx', shared: true },
      { name: 'HeaderActionButton', file: 'src/components/ui/HeaderActionButton.tsx', shared: true },
      { name: 'HeaderImportExport', file: 'src/design/primitives/HeaderImportExport.tsx', shared: true },
      { name: 'Modal', file: 'src/components/ui/Modal.tsx', shared: true },
      { name: 'MoneyAmount', file: 'src/components/ui/MoneyAmount.tsx', shared: true },
      { name: 'Select', file: 'src/components/ui/Select.tsx', shared: true },
      { name: 'StatCard', file: 'src/components/ui/StatCard.tsx', shared: true },
      { name: 'StatusBadge', file: 'src/components/ui/StatusBadge.tsx', shared: true },
      { name: 'RMCode', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMMoney', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMStatusPill', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMTableCard', file: 'src/components/ui/rm-table.tsx', shared: false },
    ],
    noTemplate: [

    ],
    orphanTemplate: [
      'SectionHeaderBar',
    ],
  },
  'dashboard': {
    key: 'dashboard',
    label: 'لوحة التحكم',
    views: [

    ],
    components: [
    ],
    noTemplate: [

    ],
    orphanTemplate: [
      'HeaderActionButton',
      'HeaderImportExport',
      'SectionHeaderBar',
    ],
  },
  'debts': {
    key: 'debts',
    label: 'الديون',
    views: [
      'DebtsCollectDetailView.tsx',
      'DebtsCollectView.tsx',
      'DebtsView.tsx',
    ],
    components: [
      { name: 'CurrencyBadge', file: 'src/components/ui/CurrencyBadge.tsx', shared: true },
      { name: 'DataTable', file: 'src/design/primitives/table/DataTable.tsx', shared: true },
      { name: 'DeleteConfirm', file: 'src/components/ui/DeleteConfirm.tsx', shared: true },
      { name: 'HeaderActionButton', file: 'src/components/ui/HeaderActionButton.tsx', shared: true },
      { name: 'HeaderImportExport', file: 'src/design/primitives/HeaderImportExport.tsx', shared: true },
      { name: 'Modal', file: 'src/components/ui/Modal.tsx', shared: true },
      { name: 'MoneyAmount', file: 'src/components/ui/MoneyAmount.tsx', shared: true },
      { name: 'Select', file: 'src/components/ui/Select.tsx', shared: true },
      { name: 'StatCard', file: 'src/components/ui/StatCard.tsx', shared: true },
      { name: 'RMCode', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMMoney', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMStatusPill', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMTableCard', file: 'src/components/ui/rm-table.tsx', shared: false },
    ],
    noTemplate: [

    ],
    orphanTemplate: [
      'SectionHeaderBar',
    ],
  },
  'expenses': {
    key: 'expenses',
    label: 'المصروفات',
    views: [
      'ExpenseForm.tsx',
      'ExpensesView.tsx',
    ],
    components: [
      { name: 'CurrencyBadge', file: 'src/components/ui/CurrencyBadge.tsx', shared: true },
      { name: 'DataTable', file: 'src/design/primitives/table/DataTable.tsx', shared: true },
      { name: 'DeleteConfirm', file: 'src/components/ui/DeleteConfirm.tsx', shared: true },
      { name: 'Field', file: 'src/components/ui/Field.tsx', shared: true },
      { name: 'FormCard', file: 'src/components/ui/FormCard.tsx', shared: true },
      { name: 'FormTabs', file: 'src/design/primitives/FormTabs.tsx', shared: true },
      { name: 'HeaderActionButton', file: 'src/components/ui/HeaderActionButton.tsx', shared: true },
      { name: 'HeaderImportExport', file: 'src/design/primitives/HeaderImportExport.tsx', shared: true },
      { name: 'Modal', file: 'src/components/ui/Modal.tsx', shared: true },
      { name: 'MoneyAmount', file: 'src/components/ui/MoneyAmount.tsx', shared: true },
      { name: 'Select', file: 'src/components/ui/Select.tsx', shared: true },
      { name: 'StatCard', file: 'src/components/ui/StatCard.tsx', shared: true },
      { name: 'StatusBadge', file: 'src/components/ui/StatusBadge.tsx', shared: true },
      { name: 'RMCode', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMMoney', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMStatusPill', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMTableCard', file: 'src/components/ui/rm-table.tsx', shared: false },
    ],
    noTemplate: [

    ],
    orphanTemplate: [
      'SectionHeaderBar',
    ],
  },
  'formula-lab': {
    key: 'formula-lab',
    label: 'تكلفة وتسعير الطلبية',
    views: [
      'FormulaLabView.tsx',
    ],
    components: [
      { name: 'CurrencyBadge', file: 'src/components/ui/CurrencyBadge.tsx', shared: true },
      { name: 'HeaderActionButton', file: 'src/components/ui/HeaderActionButton.tsx', shared: true },
      { name: 'Modal', file: 'src/components/ui/Modal.tsx', shared: true },
      { name: 'MoneyAmount', file: 'src/components/ui/MoneyAmount.tsx', shared: true },
      { name: 'Select', file: 'src/components/ui/Select.tsx', shared: true },
      { name: 'UnitSelect', file: 'src/components/ui/UnitSelect.tsx', shared: true },
    ],
    noTemplate: [

    ],
    orphanTemplate: [
      'HeaderImportExport',
      'SectionHeaderBar',
    ],
  },
  'formulas': {
    key: 'formulas',
    label: 'التركيبات',
    views: [
      'FormulaDetailView.tsx',
      'FormulaFormView/view.tsx',
      'FormulasView.tsx',
    ],
    components: [
      { name: 'CurrencyBadge', file: 'src/components/ui/CurrencyBadge.tsx', shared: true },
      { name: 'DeleteConfirm', file: 'src/components/ui/DeleteConfirm.tsx', shared: true },
      { name: 'FormCard', file: 'src/components/ui/FormCard.tsx', shared: true },
      { name: 'HeaderActionButton', file: 'src/components/ui/HeaderActionButton.tsx', shared: true },
      { name: 'HeaderImportExport', file: 'src/design/primitives/HeaderImportExport.tsx', shared: true },
      { name: 'Modal', file: 'src/components/ui/Modal.tsx', shared: true },
      { name: 'MoneyAmount', file: 'src/components/ui/MoneyAmount.tsx', shared: true },
      { name: 'Select', file: 'src/components/ui/Select.tsx', shared: true },
      { name: 'StatCard', file: 'src/components/ui/StatCard.tsx', shared: true },
      { name: 'StatusBadge', file: 'src/components/ui/StatusBadge.tsx', shared: true },
      { name: 'AutoGrowTextarea', file: 'src/components/ui/AutoGrowTextarea.tsx', shared: false },
      { name: 'RMCode', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMMoney', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMStatusPill', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMTableCard', file: 'src/components/ui/rm-table.tsx', shared: false },
    ],
    noTemplate: [

    ],
    orphanTemplate: [
      'LinesNoteCard',
      'MaterialCreatorModal',
      'MaterialPickerModal',
      'MethodStepsCard',
      'SectionHeaderBar',
    ],
  },
  'inventory': {
    key: 'inventory',
    label: 'المخزون',
    views: [
      'InventoryView.tsx',
    ],
    components: [
      { name: 'CurrencyBadge', file: 'src/components/ui/CurrencyBadge.tsx', shared: true },
      { name: 'DataTable', file: 'src/design/primitives/table/DataTable.tsx', shared: true },
      { name: 'DeleteConfirm', file: 'src/components/ui/DeleteConfirm.tsx', shared: true },
      { name: 'HeaderActionButton', file: 'src/components/ui/HeaderActionButton.tsx', shared: true },
      { name: 'HeaderImportExport', file: 'src/design/primitives/HeaderImportExport.tsx', shared: true },
      { name: 'Modal', file: 'src/components/ui/Modal.tsx', shared: true },
      { name: 'MoneyAmount', file: 'src/components/ui/MoneyAmount.tsx', shared: true },
      { name: 'Select', file: 'src/components/ui/Select.tsx', shared: true },
      { name: 'StatCard', file: 'src/components/ui/StatCard.tsx', shared: true },
      { name: 'StatusBadge', file: 'src/components/ui/StatusBadge.tsx', shared: true },
      { name: 'UnitBadge', file: 'src/design/primitives/UnitBadge.tsx', shared: true },
      { name: 'RMCode', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMMoney', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMStatusPill', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMTableCard', file: 'src/components/ui/rm-table.tsx', shared: false },
    ],
    noTemplate: [

    ],
    orphanTemplate: [
      'SectionHeaderBar',
    ],
  },
  'invoices': {
    key: 'invoices',
    label: 'الفواتير',
    views: [
      'InvoicesView.tsx',
    ],
    components: [
      { name: 'CurrencyBadge', file: 'src/components/ui/CurrencyBadge.tsx', shared: true },
      { name: 'DataTable', file: 'src/design/primitives/table/DataTable.tsx', shared: true },
      { name: 'DeleteConfirm', file: 'src/components/ui/DeleteConfirm.tsx', shared: true },
      { name: 'HeaderActionButton', file: 'src/components/ui/HeaderActionButton.tsx', shared: true },
      { name: 'HeaderImportExport', file: 'src/design/primitives/HeaderImportExport.tsx', shared: true },
      { name: 'Modal', file: 'src/components/ui/Modal.tsx', shared: true },
      { name: 'MoneyAmount', file: 'src/components/ui/MoneyAmount.tsx', shared: true },
      { name: 'Select', file: 'src/components/ui/Select.tsx', shared: true },
      { name: 'StatCard', file: 'src/components/ui/StatCard.tsx', shared: true },
      { name: 'StatusBadge', file: 'src/components/ui/StatusBadge.tsx', shared: true },
      { name: 'RMCode', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMMoney', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMStatusPill', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMTableCard', file: 'src/components/ui/rm-table.tsx', shared: false },
    ],
    noTemplate: [

    ],
    orphanTemplate: [
      'SectionHeaderBar',
    ],
  },
  'pricing-drafts': {
    key: 'pricing-drafts',
    label: 'pricing-drafts',
    views: [
      'PricingDraftsView.tsx',
    ],
    components: [
    ],
    noTemplate: [

    ],
    orphanTemplate: [

    ],
  },
  'production': {
    key: 'production',
    label: 'التصنيع',
    views: [
      'ProductionView.tsx',
    ],
    components: [
      { name: 'CurrencyBadge', file: 'src/components/ui/CurrencyBadge.tsx', shared: true },
      { name: 'DataTable', file: 'src/design/primitives/table/DataTable.tsx', shared: true },
      { name: 'DeleteConfirm', file: 'src/components/ui/DeleteConfirm.tsx', shared: true },
      { name: 'HeaderActionButton', file: 'src/components/ui/HeaderActionButton.tsx', shared: true },
      { name: 'HeaderImportExport', file: 'src/design/primitives/HeaderImportExport.tsx', shared: true },
      { name: 'Modal', file: 'src/components/ui/Modal.tsx', shared: true },
      { name: 'MoneyAmount', file: 'src/components/ui/MoneyAmount.tsx', shared: true },
      { name: 'Select', file: 'src/components/ui/Select.tsx', shared: true },
      { name: 'StatCard', file: 'src/components/ui/StatCard.tsx', shared: true },
      { name: 'StatusBadge', file: 'src/components/ui/StatusBadge.tsx', shared: true },
      { name: 'UnitBadge', file: 'src/design/primitives/UnitBadge.tsx', shared: true },
      { name: 'RMCode', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMMoney', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMStatusPill', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMTableCard', file: 'src/components/ui/rm-table.tsx', shared: false },
    ],
    noTemplate: [

    ],
    orphanTemplate: [
      'SectionHeaderBar',
    ],
  },
  'products': {
    key: 'products',
    label: 'المنتجات',
    views: [
      'ProductDetailView.tsx',
      'ProductsView.tsx',
    ],
    components: [
      { name: 'CurrencyBadge', file: 'src/components/ui/CurrencyBadge.tsx', shared: true },
      { name: 'DeleteConfirm', file: 'src/components/ui/DeleteConfirm.tsx', shared: true },
      { name: 'HeaderActionButton', file: 'src/components/ui/HeaderActionButton.tsx', shared: true },
      { name: 'HeaderImportExport', file: 'src/design/primitives/HeaderImportExport.tsx', shared: true },
      { name: 'Modal', file: 'src/components/ui/Modal.tsx', shared: true },
      { name: 'MoneyAmount', file: 'src/components/ui/MoneyAmount.tsx', shared: true },
      { name: 'Select', file: 'src/components/ui/Select.tsx', shared: true },
      { name: 'StatCard', file: 'src/components/ui/StatCard.tsx', shared: true },
      { name: 'StatusBadge', file: 'src/components/ui/StatusBadge.tsx', shared: true },
      { name: 'RMCode', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMMoney', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMStatusPill', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMTableCard', file: 'src/components/ui/rm-table.tsx', shared: false },
    ],
    noTemplate: [

    ],
    orphanTemplate: [
      'SectionHeaderBar',
    ],
  },
  'raw-materials': {
    key: 'raw-materials',
    label: 'المواد الخام',
    views: [
      'RawMaterialDetailsView.tsx',
      'RawMaterialForm/view.tsx',
      'RawMaterialPricesView.tsx',
      'RawMaterialsView/view.tsx',
    ],
    components: [
      { name: 'CurrencyBadge', file: 'src/components/ui/CurrencyBadge.tsx', shared: true },
      { name: 'DataTable', file: 'src/design/primitives/table/DataTable.tsx', shared: true },
      { name: 'DeleteConfirm', file: 'src/components/ui/DeleteConfirm.tsx', shared: true },
      { name: 'FormCard', file: 'src/components/ui/FormCard.tsx', shared: true },
      { name: 'FormTabs', file: 'src/design/primitives/FormTabs.tsx', shared: true },
      { name: 'HeaderActionButton', file: 'src/components/ui/HeaderActionButton.tsx', shared: true },
      { name: 'HeaderImportExport', file: 'src/design/primitives/HeaderImportExport.tsx', shared: true },
      { name: 'MeasureField', file: 'src/components/ui/MeasureField.tsx', shared: true },
      { name: 'Modal', file: 'src/components/ui/Modal.tsx', shared: true },
      { name: 'MoneyAmount', file: 'src/components/ui/MoneyAmount.tsx', shared: true },
      { name: 'SectionHeaderBar', file: 'src/components/shell/SectionHeaderBar.tsx', shared: true },
      { name: 'Select', file: 'src/components/ui/Select.tsx', shared: true },
      { name: 'StatCard', file: 'src/components/ui/StatCard.tsx', shared: true },
      { name: 'StatusBadge', file: 'src/components/ui/StatusBadge.tsx', shared: true },
      { name: 'UnitBadge', file: 'src/design/primitives/UnitBadge.tsx', shared: true },
      { name: 'UnitSelect', file: 'src/components/ui/UnitSelect.tsx', shared: true },
      { name: 'RMCode', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMMoney', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMStatusPill', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMTableCard', file: 'src/components/ui/rm-table.tsx', shared: false },
    ],
    noTemplate: [

    ],
    orphanTemplate: [
      'FormFooter',
    ],
  },
  'reports': {
    key: 'reports',
    label: 'التقارير',
    views: [
      'ReportsView.tsx',
    ],
    components: [
      { name: 'CurrencyBadge', file: 'src/components/ui/CurrencyBadge.tsx', shared: true },
      { name: 'HeaderActionButton', file: 'src/components/ui/HeaderActionButton.tsx', shared: true },
      { name: 'MoneyAmount', file: 'src/components/ui/MoneyAmount.tsx', shared: true },
      { name: 'StatCard', file: 'src/components/ui/StatCard.tsx', shared: true },
    ],
    noTemplate: [

    ],
    orphanTemplate: [
      'HeaderImportExport',
      'SectionHeaderBar',
    ],
  },
  'sales': {
    key: 'sales',
    label: 'المبيعات',
    views: [
      'SalesView.tsx',
    ],
    components: [
      { name: 'CurrencyBadge', file: 'src/components/ui/CurrencyBadge.tsx', shared: true },
      { name: 'DataTable', file: 'src/design/primitives/table/DataTable.tsx', shared: true },
      { name: 'DeleteConfirm', file: 'src/components/ui/DeleteConfirm.tsx', shared: true },
      { name: 'HeaderActionButton', file: 'src/components/ui/HeaderActionButton.tsx', shared: true },
      { name: 'HeaderImportExport', file: 'src/design/primitives/HeaderImportExport.tsx', shared: true },
      { name: 'Modal', file: 'src/components/ui/Modal.tsx', shared: true },
      { name: 'MoneyAmount', file: 'src/components/ui/MoneyAmount.tsx', shared: true },
      { name: 'Select', file: 'src/components/ui/Select.tsx', shared: true },
      { name: 'StatCard', file: 'src/components/ui/StatCard.tsx', shared: true },
      { name: 'StatusBadge', file: 'src/components/ui/StatusBadge.tsx', shared: true },
      { name: 'UnitBadge', file: 'src/design/primitives/UnitBadge.tsx', shared: true },
      { name: 'RMCode', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMMoney', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMStatusPill', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMTableCard', file: 'src/components/ui/rm-table.tsx', shared: false },
    ],
    noTemplate: [

    ],
    orphanTemplate: [
      'SectionHeaderBar',
    ],
  },
  'settings': {
    key: 'settings',
    label: 'الإعدادات',
    views: [
      'SettingsView.tsx',
    ],
    components: [
      { name: 'DeleteConfirm', file: 'src/components/ui/DeleteConfirm.tsx', shared: true },
      { name: 'Modal', file: 'src/components/ui/Modal.tsx', shared: true },
      { name: 'Select', file: 'src/components/ui/Select.tsx', shared: true },
      { name: 'StatCard', file: 'src/components/ui/StatCard.tsx', shared: true },
    ],
    noTemplate: [

    ],
    orphanTemplate: [
      'HeaderActionButton',
      'HeaderImportExport',
      'SectionHeaderBar',
    ],
  },
  'suppliers': {
    key: 'suppliers',
    label: 'الموردون',
    views: [
      'SupplierDetailsView.tsx',
      'SuppliersForm.tsx',
      'SuppliersView.tsx',
    ],
    components: [
      { name: 'CurrencyBadge', file: 'src/components/ui/CurrencyBadge.tsx', shared: true },
      { name: 'DeleteConfirm', file: 'src/components/ui/DeleteConfirm.tsx', shared: true },
      { name: 'Field', file: 'src/components/ui/Field.tsx', shared: true },
      { name: 'FormCard', file: 'src/components/ui/FormCard.tsx', shared: true },
      { name: 'FormTabs', file: 'src/design/primitives/FormTabs.tsx', shared: true },
      { name: 'HeaderActionButton', file: 'src/components/ui/HeaderActionButton.tsx', shared: true },
      { name: 'HeaderImportExport', file: 'src/design/primitives/HeaderImportExport.tsx', shared: true },
      { name: 'Modal', file: 'src/components/ui/Modal.tsx', shared: true },
      { name: 'MoneyAmount', file: 'src/components/ui/MoneyAmount.tsx', shared: true },
      { name: 'Select', file: 'src/components/ui/Select.tsx', shared: true },
      { name: 'StatCard', file: 'src/components/ui/StatCard.tsx', shared: true },
      { name: 'StatusBadge', file: 'src/components/ui/StatusBadge.tsx', shared: true },
      { name: 'SupplierCard', file: 'src/design/primitives/card/SupplierCard.tsx', shared: true },
      { name: 'RMCode', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMMoney', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMStatusPill', file: 'src/components/ui/rm-table.tsx', shared: false },
      { name: 'RMTableCard', file: 'src/components/ui/rm-table.tsx', shared: false },
    ],
    noTemplate: [

    ],
    orphanTemplate: [
      'FormFooter',
      'SectionHeaderBar',
    ],
  },
  'units-manager': {
    key: 'units-manager',
    label: 'units-manager',
    views: [
      'UnitsManagerView.tsx',
    ],
    components: [
      { name: 'DeleteConfirm', file: 'src/components/ui/DeleteConfirm.tsx', shared: true },
      { name: 'Modal', file: 'src/components/ui/Modal.tsx', shared: true },
      { name: 'Select', file: 'src/components/ui/Select.tsx', shared: true },
      { name: 'StatCard', file: 'src/components/ui/StatCard.tsx', shared: true },
    ],
    noTemplate: [
      'DeleteConfirm',
      'Modal',
      'Select',
      'StatCard',
    ],
    orphanTemplate: [

    ],
  },
};

export const SECTION_INVENTORY_KEYS = Object.keys(SECTION_COMPONENT_INVENTORY);

export interface SectionInventoryTotals {
  sections: number; components: number; shared: number;
  bespoke: number; missingTemplate: number; orphanTemplate: number;
}

export const SECTION_INVENTORY_TOTALS: SectionInventoryTotals = (() => {
  let components = 0, shared = 0, missingTemplate = 0, orphanTemplate = 0;
  for (const inv of Object.values(SECTION_COMPONENT_INVENTORY)) {
    components += inv.components.length;
    shared += inv.components.filter((c) => c.shared).length;
    missingTemplate += inv.noTemplate.length;
    orphanTemplate += inv.orphanTemplate.length;
  }
  return {
    sections: Object.keys(SECTION_COMPONENT_INVENTORY).length,
    components, shared, bespoke: components - shared,
    missingTemplate, orphanTemplate,
  };
})();

/* ═════════ src/design/system/Alert.tsx (مدمج) ═════════ */
/**
 * التنبيه (Alert) — الشكل الوحيد لأي رسالة حالة داخل الصفحة.
 * كل الأنماط من system.css (.sys-alert*) وكل القيم من tokens.css.
 */
export type AlertTone = 'info' | 'success' | 'warning' | 'danger' | 'neutral';

export function Alert({
  tone = 'neutral',
  title,
  children,
  icon,
  action,
  className = '',
}: {
  tone?: AlertTone;
  title?: React.ReactNode;
  children?: React.ReactNode;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`sys-alert${tone !== 'neutral' ? ` sys-alert--${tone}` : ''}${className ? ` ${className}` : ''}`}
      role={tone === 'danger' ? 'alert' : 'status'}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      <div className="min-w-0 flex-1">
        {title && <p className="font-extrabold text-[length:var(--sys-fs-14)]">{title}</p>}
        {children && <div className="leading-6">{children}</div>}
      </div>
      {action}
    </div>
  );
}

/* ═════════ src/design/system/FormModal.tsx (مدمج) ═════════ */
/**
 * قالب نافذة الفورم الواحد — أي نافذة إدخال في البرنامج تبنى من هنا:
 * نافذة + بانر القسم + شبكة الحقول + صف الأزرار في الفوتر.
 *
 * نفس الشكل بالحرف لكل النوافذ: نفس الهيدر، نفس الأيقونة، نفس المسافات
 * (من form-system.css)، ونفس مكان الأزرار — فالصفحة ما بتكتبش أي كلاس شكل.
 *
 * مثال:
 *   <FormModal isOpen={open} onClose={close} title="إضافة صنف تعبئة"
 *              subtitle="الاسم والوحدة والسعة" icon={Package}
 *              footer={<><SaveButton/><CancelButton/></>}>
 *     <Field label="الاسم" required><TextField bare .../></Field>
 *   </FormModal>
 */
export function FormModal({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  size = 'lg',
  footer,
  children,
  className = 'form-tinted',
  columns = 2,
}: {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: React.ReactNode;
  icon?: LucideIcon;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  columns?: 1 | 2;
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      icon={icon}
      size={size}
      className={className}
      footer={footer}
    >
      <div className={`grid grid-cols-1 ${columns === 2 ? 'md:grid-cols-2' : ''}`}>{children}</div>
    </Modal>
  );
}

/* ═════════ src/design/system/FormPage.tsx (مدمج) ═════════ */
/**
 * قالب صفحة الفورم الواحد — أي صفحة إدخال في البرنامج تبنى من هنا:
 * <form> + كارت الفورم (بانر القسم) + شبكة الحقول + صف الأزرار.
 *
 * الشكل كله من src/design/system/form-system.css، فالصفحة ما بتكتبش
 * لا مقاس ولا لون ولا كلاسات مسافات بنفسها.
 *
 * مثال:
 *   <FormPage title="بيانات العميل" subtitle="..." icon={User} onSubmit={save}
 *             progress={<FormProgress done={1} total={1} />}
 *             footer={<FormFooter align="start"><SaveButton/><CancelButton/></FormFooter>}>
 *     <Field label="كود العميل"><TextField bare .../></Field>
 *     ...
 *   </FormPage>
 */
export function FormPage({
  title,
  subtitle,
  icon,
  progress,
  actions,
  footer,
  above,
  below,
  grid = true,
  onSubmit,
  children,
  className,
  columns = 2,
}: {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: LucideIcon;
  /** شريحة تقدّم الحقول — عادةً <FormProgress done total /> */
  progress?: React.ReactNode;
  /** نفس المعنى باسم الهيدر القديم (actions) لتسهيل الاستبدال */
  actions?: React.ReactNode;
  /** صف الأزرار — <FormFooter> بالزراير */
  footer?: React.ReactNode;
  /** حاجة فوق الكارت جوه الفورم (مثلًا تبويبات <FormTabs>) */
  above?: React.ReactNode;
  /** حاجة تحت الكارت جوه الفورم (مثلًا كارت ملخص) */
  below?: React.ReactNode;
  /** true: الحقول جوه شبكة القالب. false: الصفحة عندها شبكتها بنفسها */
  grid?: boolean;
  onSubmit?: React.FormEventHandler<HTMLFormElement>;
  children: React.ReactNode;
  className?: string;
  /** عدد أعمدة الحقول على الديسكتوب */
  columns?: 1 | 2;
}) {
  return (
    <form onSubmit={onSubmit} className={className}>
      {above}
      <FormCard title={title} subtitle={subtitle} icon={icon} actions={progress ?? actions} footer={footer}>
        {grid ? (
          <div className={columns === 2 ? 'form-grid-2' : 'form-grid-1'}>
            {children}
          </div>
        ) : (
          children
        )}
      </FormCard>
      {below}
    </form>
  );
}

/**
 * شريحة تقدّم الحقول — الشكل الوحيد لشريحة التقدّم في كل الفورمات.
 * بتقرأ نسبتها من (done/total) بدل ما كل صفحة تحسبها وتحط متغير CSS بنفسها.
 */
export function FormProgress({
  done,
  total,
  label = 'اكتمال البيانات',
  title = 'نسبة الحقول المطلوبة المكتملة',
  check = false,
}: {
  done: number;
  total: number;
  label?: string;
  /** شرح الشريحة عند المرور عليها */
  title?: string;
  /** علامة صح لما الحقول المطلوبة تكتمل (بس في الصفحات اللي كانت كده) */
  check?: boolean;
}) {
  const safeTotal = total > 0 ? total : 1;
  const percent = Math.max(0, Math.min(100, Math.round((done / safeTotal) * 100)));
  return (
    <span className="form-head-progress" title={title}>
      {check && done >= safeTotal ? <Check size={15} strokeWidth={3.5} /> : null}
      {label} {done}/{total}
      <span className="fp-bar">
        <span className="fp-fill" style={{ width: `${percent}%` }} />
      </span>
    </span>
  );
}


/**
 * شريط أزرار الصفحة — للفورمات اللي فيها أكتر من كارت.
 * بيفضل تحت آخر كارت، بنفس شكل فوتر الفورم بالظبط.
 *
 * مثال:
 *   <FormActionBar>
 *     <SaveButton />
 *     <CancelButton />
 *   </FormActionBar>
 */
export function FormActionBar({
  children,
  note,
  className,
}: {
  children: React.ReactNode;
  /** سطر شرح فوق الأزرار (اختياري) */
  note?: React.ReactNode;
  className?: string;
}) {
  return (
    <CardShell className={`card-body form-action-bar${className ? ` ${className}` : ''}`}>
      {note ? <div className="form-action-note">{note}</div> : null}
      <FormFooter align="start">{children}</FormFooter>
    </CardShell>
  );
}

/* ═════════ src/design/system/control/types.ts (مدمج) ═════════ */
/**
 * BRAVO — أنواع محرك الإعدادات المركزي (Central Control Engine).
 *
 * هذا الملف جزء من `src/design/system` — المصدر الوحيد المسموح فيه بالقيم
 * الخام. كل شاشة/مكوّن يقرأ من هنا ولا يكتب لونًا أو مقاسًا بنفسه.
 */

/** معرّفات المحركات العشرة. */
export type EngineId =
  | 'layout'
  | 'theme'
  | 'animation'
  | 'visual_effects'
  | 'table_grid'
  | 'media'
  | 'localization'
  | 'currency_units'
  | 'permissions_workflow'
  | 'security_backup';

/** نوع قيمة الإعداد. */
export type SettingType = 'boolean' | 'select' | 'number' | 'color' | 'text';

/** خيار قائمة اختيار. */
export interface SettingOption {
  value: string;
  labelAr: string;
  labelEn?: string;
}

/** تعريف إعداد واحد — يُخزَّن في `DEFAULT_SETTINGS_SPECS`. */
export interface SettingSpec {
  engine: EngineId;
  /** المفتاح الفريد داخل المحرك (مثال: `density`). */
  key: string;
  labelAr: string;
  labelEn: string;
  type: SettingType;
  defaultValue: string | number | boolean;
  /** هل الإعداد مفعّل افتراضيًا (مفتاح تفعيل مستقل عن القيمة). */
  defaultEnabled: boolean;
  hintAr?: string;
  options?: SettingOption[];
  min?: number;
  max?: number;
  /** لاحقة القيمة في العرض (%, ms, h ...). */
  unitAr?: string;
}

/** تعريف محرك واحد. */
export interface EngineSpec {
  id: EngineId;
  labelAr: string;
  labelEn: string;
  descriptionAr: string;
  /** أيقونة lucide بالاسم — تُترجم في المكوّن حتى يبقى المصدر بلا React. */
  icon: string;
  accent: string;
}

/** حالة إعداد مخزّنة: القيمة + مفتاح التفعيل. */
export interface SettingState {
  value: string | number | boolean;
  enabled: boolean;
}

/** سياسة الواجهة الكاملة كما تُحفظ في localStorage / جدول settings. */
export type UiPolicy = Record<EngineId, Record<string, SettingState>>;

/** نمط الثيم (داكن/فاتح). */
export type ThemeMode = 'dark' | 'light';

/** ثيم فاخر من الثيمات الستة. */
export interface ThemePreset {
  id: string;
  nameAr: string;
  nameEn: string;
  mode: ThemeMode;
  bgBase: string;
  bgSurface: string;
  bgElevated: string;
  accent: string;
  accentSecondary: string;
  /** درجة أغمق من التمييز — اختيارية (للثيم الافتراضي المطابق لهوية البرنامج الحالية) */
  accentDeep?: string;
  /** اللون الثانوي الدلالي (نجاح/تأكيد) — اختياري */
  secondary?: string;
  textPrimary: string;
  textSecondary: string;
  border: string;
}

/** هوية لونية لقسم واحد من أقسام النظام الـ 17.
 *  لون واحد فقط (`accent`) — أي درجة تانية بتتحسب وقت الحاجة من نفس اللون،
 *  مفيش bright/deep/alt متعرّفة يدويًا (قرار: لون واحد لكل قسم). */
export interface SectionTheme {
  id: string;
  nameAr: string;
  nameEn: string;
  /** المسار الرئيسي الذي يفعّل هذا القسم. */
  route: string;
  /** بادئات إضافية تنتمي لنفس القسم. */
  aliases: string[];
  /** اللون الرسمي للقسم (من لوحة --p-*). */
  accent: string;
  /** أيقونة lucide بالاسم. */
  icon: string;
}

/** خيار خط. */
export interface FontOption {
  id: string;
  labelAr: string;
  labelEn: string;
  /** عائلة الخط الكاملة كما تُكتب في CSS. */
  stack: string;
  /** قيمة tracking الافتراضية للأرقام. */
  tracking: string;
  /** اسم العائلة على Google Fonts (فارغ = لا يحتاج تحميلًا). */
  google: string;
}

/** لغة الواجهة. */
export type UiLanguage = 'ar' | 'en' | 'fr';

/* ═════════ src/design/system/control/runtime-defaults.ts (مدمج) ═════════ */
/**
 * BRAVO — القيم الافتراضية لإعدادات المحرك التي تُقرأ وقت التشغيل (خادم/بروكسي/سكربتات).
 *
 * مصدرها الوحيد هو `specs.ts` — نفس القيم الافتراضية حرفيًا (54 إعدادًا).
 * الملف عديم التبعيات عمدًا حتى يستورده `src/proxy.ts` (بدون قاعدة بيانات)
 * ومسار `/api/v1/control/runtime` معًا.
 */

export const DEFAULT_POLICY_VALUES = {
  /** security_backup.apiRateLimitPerMin */
  apiRateLimitPerMin: 240,
  /** security_backup.autoBackupFrequency */
  autoBackupFrequency: 'daily' as 'hourly' | 'daily' | 'weekly',
  /** security_backup.encryptBackupsAes256 */
  encryptBackupsAes256: true,
  /** media.syncImagesOffline */
  syncImagesOffline: true,
} as const;

/** الفاصل الزمني بين اللقطات الكاملة (مللي ثانية) مقابل تكرار النسخ في المحرك. */
export const BACKUP_FREQUENCY_MS: Record<'hourly' | 'daily' | 'weekly', number> = {
  hourly: 60 * 60 * 1000,
  daily: 24 * 60 * 60 * 1000,
  weekly: 7 * 24 * 60 * 60 * 1000,
};

/* ═════════ src/design/system/control/sections.ts (مدمج) ═════════ */
/**
 * BRAVO — الهوية اللونية الكاملة لأقسام النظام الـ 17.
 *
 * كل قسم له: لون رئيسي + لون مضيء + لون غامق + لون ثانوي + خلفية كاملة.
 * هذه هي «الخريطة الواحدة» التي كانت مفقودة: أي صفحة تعرف قسمها من مسارها،
 * فتأخذ لوحتها كاملة (تدرجات + هالة + شبكة نقطية + لون تمييز) من هنا فقط.
 */
export const SECTION_THEMES: SectionTheme[] = [
  {
    id: 'dashboard', nameAr: 'لوحة القيادة', nameEn: 'Dashboard', route: '/', aliases: ['/dashboard'],
    accent: P['d97706'], icon: 'LayoutDashboard',
  },
  {
    id: 'formulations', nameAr: 'التركيبات الصناعية', nameEn: 'Formulations', route: '/formulas', aliases: ['/formulations'],
    accent: P['7c3aed'], icon: 'Beaker',
  },
  {
    id: 'costing', nameAr: 'حاسبة التكاليف', nameEn: 'Costing', route: '/formula-lab', aliases: ['/costing'],
    accent: P['ea580c'], icon: 'Calculator',
  },
  {
    id: 'inventory', nameAr: 'المواد والمخازن', nameEn: 'Inventory', route: '/inventory', aliases: ['/warehouses', '/raw-materials', '/products'],
    accent: P['059669'], icon: 'Boxes',
  },
  {
    id: 'manufacturing', nameAr: 'التصنيع والإنتاج', nameEn: 'Manufacturing', route: '/production', aliases: ['/packaging'],
    accent: P['e11d48'], icon: 'Factory',
  },
  {
    id: 'qc', nameAr: 'مراقبة الجودة', nameEn: 'Quality Control', route: '/qc', aliases: ['/quality'],
    accent: P['0891b2'], icon: 'BadgeCheck',
  },
  {
    id: 'purchasing', nameAr: 'المشتريات', nameEn: 'Purchasing', route: '/purchases', aliases: ['/suppliers'],
    accent: P['4f46e5'], icon: 'ShoppingCart',
  },
  {
    id: 'sales', nameAr: 'المبيعات والفواتير', nameEn: 'Sales', route: '/sales', aliases: ['/invoices', '/debts'],
    accent: P['0284c7'], icon: 'ReceiptText',
  },
  {
    id: 'pos', nameAr: 'نقطة البيع والكاشير', nameEn: 'POS', route: '/pos', aliases: ['/cashier'],
    accent: P['16a34a'], icon: 'ScanBarcode',
  },
  {
    id: 'partners', nameAr: 'العملاء والموردون', nameEn: 'Partners', route: '/customers', aliases: ['/partners'],
    accent: P['db2777'], icon: 'Users',
  },
  {
    id: 'accounting', nameAr: 'المحاسبة وشجرة الحسابات', nameEn: 'Accounting', route: '/accounting', aliases: ['/expenses'],
    accent: P['2563eb'], icon: 'Scale',
  },
  {
    id: 'reports', nameAr: 'التقارير والأرباح', nameEn: 'Reports', route: '/reports', aliases: [],
    accent: P['0d9488'], icon: 'BarChart3',
  },
  {
    id: 'courses', nameAr: 'الكورسات والكتب', nameEn: 'Courses & Books', route: '/academy', aliases: ['/books'],
    accent: P['b47806'], icon: 'GraduationCap',
  },
  {
    id: 'control_plane', nameAr: 'إدارة العملاء والتراخيص', nameEn: 'Control Plane', route: '/control-plane', aliases: ['/control'],
    accent: P['c026d3'], icon: 'ServerCog',
  },
  {
    id: 'sync_center', nameAr: 'المزامنة ووضع Offline', nameEn: 'Sync Center', route: '/sync', aliases: ['/sync-center'],
    accent: P['4d7c0f'], icon: 'RefreshCw',
  },
  {
    id: 'update_center', nameAr: 'مركز التحديثات', nameEn: 'Update Center', route: '/updates', aliases: ['/update-center'],
    accent: P['dc2626'], icon: 'DownloadCloud',
  },
  {
    id: 'settings', nameAr: 'التحكم المركزي', nameEn: 'Control & Settings', route: '/settings', aliases: ['/control-center'],
    accent: P['475569'], icon: 'SlidersHorizontal',
  },
];

/** فهرس سريع بالمعرّف. */
export const SECTION_THEME_BY_ID: Record<string, SectionTheme> = Object.fromEntries(
  SECTION_THEMES.map((s) => [s.id, s]),
);

/** قسم «العالَم» التي تُلوّن لوحة القيادة تلقائيًا. */
export const WORLD_SECTIONS: Record<string, SectionTheme> = {
  detergents: {
    id: 'detergents', nameAr: 'عالم المنظفات', nameEn: 'Detergents', route: '/detergents', aliases: [],
    accent: P['2563eb'], icon: 'Droplets',
  },
};

/** القسم صاحب «العالَم» — تُستخدم في لوحة القيادة. */
export const WORLD_IDS = Object.keys(WORLD_SECTIONS);

function matches(pathname: string, baseish: string): boolean {
  if (baseish === '/') return pathname === '/';
  return pathname === baseish || pathname.startsWith(`${baseish}/`);
}

/**
 * استخراج قسم الصفحة من المسار.
 * الأولوية: أطول بادئة تطابق (حتى لا يسرق `/sales` صفحة `/sales/returns/x` بشكل خاطئ).
 */
export function sectionIdFromPathname(pathname: string): string {
  const clean = (pathname || '/').split('?')[0].replace(/\/+$/, '') || '/';
  const world = clean.split('/').filter(Boolean)[0];
  if (world && WORLD_SECTIONS[world]) {
    const rest = clean.slice(world.length + 1) || '/';
    const inner = sectionIdFromPath(rest);
    return inner === 'dashboard' ? world : inner;
  }
  return sectionIdFromPath(clean);
}

function sectionIdFromPath(clean: string): string {
  let best: { id: string; len: number } = { id: 'dashboard', len: 0 };
  for (const theme of SECTION_THEMES) {
    const candidates = [theme.route, ...theme.aliases];
    for (const c of candidates) {
      if (!matches(clean, c)) continue;
      if (c.length > best.len) best = { id: theme.id, len: c.length };
    }
  }
  return best.id;
}

/**
 * لون القسم مع تكيّف لوحة القيادة مع العالَم النشط:
 * لو الصفحة لوحة قيادة و`activeWorld` معروف، نرجع لون العالَم.
 */
export function getSectionTheme(sectionId: string, activeWorld?: string | null): SectionTheme {
  if (activeWorld && WORLD_SECTIONS[activeWorld] && sectionId === 'dashboard') return WORLD_SECTIONS[activeWorld];
  return SECTION_THEME_BY_ID[sectionId] ?? SECTION_THEME_BY_ID.dashboard;
}

/** أقسام مُعرَّفة بلا شاشة بعد — تظهر في الشبكة للمعاينة فقط. */
const NON_ROUTED = new Set(['qc', 'control_plane', 'sync_center', 'update_center']);

export function isSectionNavigable(sectionId: string): boolean {
  return !NON_ROUTED.has(sectionId);
}

/** كل الأقسام القابلة للعرض في الشبكة (17 قسمًا + 3 عوالم). */
export const ALL_SECTION_THEMES: SectionTheme[] = [...SECTION_THEMES, ...Object.values(WORLD_SECTIONS)];

/* ═════════ src/design/system/field-icons.ts (مدمج) ═════════ */
/**
 * BRAVO — أيقونة واحدة لكل نوع حقل، في كل الفورمات والنوافذ.
 *
 * الحقل بياخد أيقونته من هنا تلقائيًا (من نص الـ label حتى لو كان JSX)،
 * أو من `icon` prop لو المطوّر حب يحدد أيقونة معيّنة.
 * الشكل (صندوق 3D) واحد في كل الحالات ومصدره form-tinted-quality.css.
 */





/** القاعدة: من الأعلى تخصيصًا للأقل — أول تطابق هو اللي بيفوز. */
const RULES: ReadonlyArray<readonly [RegExp, LucideIcon]> = [
  [/باركود|barcode/i, Barcode],
  [/كود|\bcode\b|رمز|رقم/i, Hash],
  [/بريد|ايميل|إيميل|email|mail/i, Mail],
  [/هاتف|موبايل|جوال|تليفون|phone|mobile/i, Phone],
  [/عنوان|address|مدينة|مكان/i, MapPin],
  [/تاريخ الانتهاء|انتهاء|expiry/i, CalendarClock],
  [/تاريخ|date/i, Calendar],
  [/وقت|ساعة|time/i, Clock],
  [/خصم|discount/i, Percent],
  [/ضريبة|نسبة|percent|%|tax/i, Percent],
  [/سعر|تكلفة|price|cost/i, Tag],
  [/مبلغ|إجمالي|اجمالي|مدفوع|باقي|قيمة|amount|total/i, Banknote],
  [/عملة|currency/i, CircleDollarSign],
  [/حد الائتمان|ائتمان|credit/i, CreditCard],
  [/دفعة|سداد|محفظة|wallet|payment/i, Wallet],
  [/حساب|بنك|account|bank/i, Landmark],
  [/كمية|رصيد|مخزون|quantity|stock|qty/i, Boxes],
  [/وزن|weight/i, Scale],
  [/وحدة|سعة|مقاس|unit|size|capacity/i, Ruler],
  [/مستودع|مخزن|warehouse/i, Warehouse],
  [/مورد|supplier|vendor/i, Truck],
  [/عميل|customer|client/i, User],
  [/اسم|name/i, Type],
  [/حالة|status|نشط/i, ToggleLeft],
  [/ملاحظات|وصف|بيان|notes|description/i, StickyNote],
  [/تصنيف|فئة|category/i, Layers],
  [/نوع|type/i, Shapes],
  [/لون|color/i, Palette],
  [/صورة|شعار|image|logo/i, ImageIcon],
  [/رابط|لينك|link|url/i, Link2],
  [/فلتر|filter/i, ListFilter],
];

/** أيقونة نوع الحقل من نص الـ label — بترجّع أيقونة محايدة لو مفيش تطابق. */
export function fieldIconFor(label: unknown): LucideIcon {
  const text = labelText(label);
  if (text) {
    for (const [pattern, icon] of RULES) {
      if (pattern.test(text)) return icon;
    }
  }
  return Dot;
}

/** نص الـ label من أي عقدة React (نص، رقم، fragment، عنصر). */
export function labelText(node: unknown): string {
  if (typeof node === 'string') return node.trim();
  if (typeof node === 'number') return String(node);
  if (Array.isArray(node)) {
    return node.map(labelText).filter(Boolean).join(' ').trim();
  }
  if (React.isValidElement(node)) {
    const children = (node.props as { children?: unknown }).children;
    return labelText(children);
  }
  return '';
}

/** هل الـ label جواه أيقونة جاهزة (FieldIcon)؟ ساعتها منضيفش أيقونة تانية. */
export function labelHasIcon(node: unknown): boolean {
  if (Array.isArray(node)) return node.some(labelHasIcon);
  if (React.isValidElement(node)) {
    const props = node.props as { className?: unknown; children?: unknown };
    /* نفس مكوّن الأيقونة بالهوية (مش بالاسم) عشان يشتغل بعد الضغط */
    if (node.type === FieldIcon) return true;
    if (typeof props.className === 'string' && props.className.includes('field-3d-icon')) {
      return true;
    }
    return labelHasIcon(props.children);
  }
  return false;
}

/* ═════════ src/design/system/icons3d.ts (مدمج) ═════════ */
// مفاتيح عناصر التنقل → ملف الأيقونة الثلاثية الأبعاد في /images/3d (نفس أيقونات موقع المرجع)
export const ICON_3D: Record<string, string> = {
  home: 'd-home',
  dashboard: 'dashboard',
  'raw-materials': 'raw',
  suppliers: 'suppliers',
  purchases: 'purchasing',
  formulas: 'manuf',
  'formula-lab': 'calc',
  products: 'allprod',
  packaging: 'd-stock',
  production: 'newprod',
  inventory: 'stocktake',
  pos: 'd-sales',
  invoices: 'invoice',
  customers: 'd-customers',
  debts: 'debt',
  expenses: 'log',
  reports: 'reports',
  academy: 'custcode',
  books: 'books',
  accounting: 'dashboard',
  settings: 'settings',
  sales: 'd-sales',
  menu: 'users',
};

/* ═════════ src/design/system/index.ts (مدمج) ═════════ */
/**
 * BRAVO — مكتبة المكوّنات الواحدة.
 *
 * أي شاشة أو نافذة أو مكوّن جديد ياخد من هنا فقط:
 *   
 *
 * الشكل نفسه مش هنا — هو في system.css وبيقرأ tokens.css.
 * فمفيش شاشة بتكتب لون أو مقاس بنفسها، وأي تعديل في النظام
 * بيسري على كل الصفحات القديمة والجديدة في نفس اللحظة.
 */

/* ——— الأزرار: أساسي / ثانوي / حدود / شفاف / خطر / نجاح + أحجام + كل الحالات ——— */

export type { ActionTone } from '@/design/primitives';

/* ——— البطاقات: كارت، هيدر/بودي/فوتر، كارت إحصائية ——— */


/* ——— الشارات والحالات ——— */


/* ——— الحقول ——— */





/* ——— الجداول ——— */


/* ——— النوافذ والطبقات ——— */


/* ——— قوالب الفورم: الحقل، صفحة الفورم، نافذة الفورم، نافذة التأكيد ——— */







/* ——— التنبيهات والتوستات ——— */



/* ——— التبويبات ——— */


/* ——— الهيكل: السايدبار وترويسة الصفحة ——— */

/* ═════════ src/design/system/palette-usage.ts (مدمج) ═════════ */
/* مولّد آليًا من palette.css وtokens.css — لا تُعدّل يدويًا. شغّل: node scripts/gen-palette-usage.mjs */
export interface PaletteUsage {
  key: string;
  semantics: string[];
}

export const PALETTE_USAGE: PaletteUsage[] = [
  { key: '000000', semantics: ['--ds-color-black'] },
  { key: '0369a1', semantics: ['--sys-info-text'] },
  { key: '06b6d4', semantics: ['--ds-theme-skin-care'] },
  { key: '0891b2', semantics: ['--ds-theme-btn-info', '--sys-info'] },
  { key: '0f172a', semantics: ['--ds-theme-text-primary', '--sys-text'] },
  { key: '10b981', semantics: ['--ds-theme-secondary'] },
  { key: '15803d', semantics: ['--ds-theme-badge-green-border', '--ds-tone-ok-ink', '--sys-success-text'] },
  { key: '16a34a', semantics: ['--ds-theme-badge-green-bg', '--ds-theme-btn-success', '--sys-success'] },
  { key: '1d4ed8', semantics: ['--ds-color-blue-700', '--ds-info-ink'] },
  { key: '1e293b', semantics: ['--ds-theme-table-head'] },
  { key: '1e40af', semantics: ['--ds-theme-badge-blue-border'] },
  { key: '22c55e', semantics: ['--ds-theme-success'] },
  { key: '2563eb', semantics: ['--ds-color-blue-600', '--ds-primary-fallback', '--ds-theme-badge-blue-bg', '--ds-theme-btn-primary', '--ds-theme-btn-save-fallback'] },
  { key: '334155', semantics: ['--ds-ink-secondary-solid'] },
  { key: '34d399', semantics: ['--ds-theme-secondary-light'] },
  { key: '3b82f6', semantics: ['--ds-color-blue-500', '--ds-theme-raw-materials', '--ds-theme-table-selection-fallback'] },
  { key: '4338ca', semantics: ['--ds-theme-badge-indigo-border'] },
  { key: '475569', semantics: ['--ds-theme-badge-neutral-border', '--ds-theme-btn-neutral', '--ds-theme-text-secondary', '--sys-text-2'] },
  { key: '5b21b6', semantics: ['--ds-theme-primary-dark', '--sys-brand-hover'] },
  { key: '5f6f84', semantics: ['--ds-theme-text-muted'] },
  { key: '6366f1', semantics: ['--ds-theme-badge-indigo-bg'] },
  { key: '64748b', semantics: ['--ds-color-slate-500', '--ds-ink-faint', '--ds-theme-badge-neutral-bg', '--sys-text-3'] },
  { key: '6d28d9', semantics: ['--ds-color-violet-700', '--ds-nav-active', '--ds-theme-primary', '--sys-brand'] },
  { key: '78350f', semantics: ['--ds-notice-warn-ink'] },
  { key: '7c3aed', semantics: ['--ds-theme-info'] },
  { key: '86efac', semantics: ['--ds-ok-border'] },
  { key: '8b5cf6', semantics: ['--ds-theme-accent', '--ds-theme-primary-light'] },
  { key: '93c5fd', semantics: ['--ds-info-border'] },
  { key: '9a3412', semantics: ['--ds-color-amber-ink'] },
  { key: 'b45309', semantics: ['--ds-color-amber-deep', '--ds-flat-amber-action', '--ds-flat-amber-deep', '--ds-theme-badge-amber-border', '--ds-theme-badge-fallback', '--ds-theme-badge-test-amber-border', '--ds-tone-low-ink', '--sys-warning-text'] },
  { key: 'b91c1c', semantics: ['--ds-theme-badge-red-border', '--ds-tone-out-ink', '--sys-danger-text'] },
  { key: 'c2410c', semantics: ['--ds-theme-badge-orange-border'] },
  { key: 'c4b5fd', semantics: ['--ds-violet-border'] },
  { key: 'cbd5e1', semantics: ['--ds-border-print', '--ds-color-slate-300', '--sys-border-strong'] },
  { key: 'cfdff2', semantics: ['--ds-sidebar-border'] },
  { key: 'cffafe', semantics: ['--ds-theme-skin-care-bg'] },
  { key: 'd3e2f2', semantics: ['--ds-sidebar-border-strong'] },
  { key: 'd6deea', semantics: ['--ds-border-row'] },
  { key: 'd97706', semantics: ['--ds-color-amber-600', '--ds-flat-amber', '--ds-theme-badge-test-amber-bg', '--ds-theme-btn-warning', '--sys-warning'] },
  { key: 'd9e6f5', semantics: ['--ds-sidebar-border-soft'] },
  { key: 'dbe4f0', semantics: ['--ds-popup-scroll-thumb-hover'] },
  { key: 'dbeafe', semantics: ['--ds-theme-raw-materials-bg'] },
  { key: 'dc2626', semantics: ['--ds-color-red-600', '--sys-danger'] },
  { key: 'dcfce7', semantics: ['--ds-theme-success-bg', '--sys-success-soft'] },
  { key: 'e0f2fe', semantics: ['--sys-info-soft'] },
  { key: 'e2e8f0', semantics: ['--ds-theme-border', '--sys-border'] },
  { key: 'e5eaf2', semantics: ['--ds-border-row-soft'] },
  { key: 'e8eef5', semantics: ['--ds-border-soft'] },
  { key: 'e9f2fc', semantics: ['--ds-sidebar-bg-bottom'] },
  { key: 'ea580c', semantics: ['--ds-theme-badge-orange-bg'] },
  { key: 'ede9fe', semantics: ['--ds-theme-info-bg'] },
  { key: 'eef2f7', semantics: ['--ds-border-dashed-soft', '--sys-bg', '--sys-border-subtle'] },
  { key: 'eef2f8', semantics: ['--sys-surface-active'] },
  { key: 'ef4444', semantics: ['--ds-theme-error'] },
  { key: 'eff6ff', semantics: ['--ds-info-bg'] },
  { key: 'f0f4f8', semantics: ['--ds-theme-background'] },
  { key: 'f0fdf4', semantics: ['--ds-ok-bg'] },
  { key: 'f1ecfd', semantics: ['--sys-brand-soft'] },
  { key: 'f1f5f9', semantics: ['--ds-theme-table-head-bg-fallback', '--sys-surface-3'] },
  { key: 'f3f8ff', semantics: ['--ds-sidebar-bg-top'] },
  { key: 'f59e0b', semantics: ['--ds-theme-badge-amber-bg', '--ds-theme-warning'] },
  { key: 'f5f3ff', semantics: ['--ds-violet-bg'] },
  { key: 'f5f8fc', semantics: ['--sys-surface-hover'] },
  { key: 'f8fafc', semantics: ['--ds-table-row-hover', '--ds-theme-surface-hover', '--sys-surface-2'] },
  { key: 'f97316', semantics: ['--ds-theme-personal-care'] },
  { key: 'fde68a', semantics: ['--ds-color-amber-200', '--ds-notice-warn-border'] },
  { key: 'fecaca', semantics: ['--ds-color-red-200', '--ds-notice-danger-border'] },
  { key: 'fee2e2', semantics: ['--ds-theme-error-bg', '--sys-danger-soft'] },
  { key: 'fef2f2', semantics: ['--ds-notice-danger-bg'] },
  { key: 'fef3c7', semantics: ['--ds-theme-warning-bg', '--sys-warning-soft'] },
  { key: 'ffedd5', semantics: ['--ds-color-orange-100', '--ds-theme-personal-care-bg'] },
  { key: 'fff', semantics: ['--ds-surface-solid'] },
  { key: 'fff7ed', semantics: ['--ds-color-orange-50'] },
  { key: 'fffbeb', semantics: ['--ds-notice-warn-bg'] },
  { key: 'ffffff', semantics: ['--ds-badge-border-color', '--ds-color-white', '--ds-header-bg', '--ds-input-bg', '--ds-modal-bg', '--ds-nav-bg', '--ds-popup-scroll-thumb', '--ds-select-bg', '--ds-theme-badge-on', '--ds-theme-surface', '--sys-surface', '--sys-text-on-accent'] },
  { key: 'rgba-0-0-0-0-06', semantics: ['--ds-color-black-06'] },
  { key: 'rgba-0-0-0-0-35', semantics: ['--ds-color-black-35'] },
  { key: 'rgba-0-0-0-0-45', semantics: ['--ds-black-a45', '--ds-color-black-45'] },
  { key: 'rgba-0-0-0-0-55', semantics: ['--ds-black-a55'] },
  { key: 'rgba-109-40-217-0-28', semantics: ['--sys-brand-ring'] },
  { key: 'rgba-109-40-217-0-4', semantics: ['--ds-theme-primary-glow'] },
  { key: 'rgba-139-92-246-0-4', semantics: ['--ds-theme-accent-glow'] },
  { key: 'rgba-15-23-42-0-18', semantics: ['--ds-sidebar-shadow'] },
  { key: 'rgba-15-23-42-0-34', semantics: ['--ds-popup-scroll-track'] },
  { key: 'rgba-15-23-42-0-35', semantics: ['--ds-shadow-deep-color'] },
  { key: 'rgba-15-23-42-0-52', semantics: ['--sys-overlay'] },
  { key: 'rgba-2-6-23-0-5', semantics: ['--ds-modal-overlay'] },
  { key: 'rgba-220-38-38-0-55', semantics: ['--ds-red-a55'] },
  { key: 'rgba-239-68-68-0-4', semantics: ['--ds-theme-error-glow'] },
  { key: 'rgba-245-158-11-0-4', semantics: ['--ds-theme-warning-glow'] },
  { key: 'rgba-255-255-255-0-14', semantics: ['--ds-white-a14'] },
  { key: 'rgba-255-255-255-0-24', semantics: ['--ds-white-a24'] },
  { key: 'rgba-255-255-255-0-3', semantics: ['--ds-white-a3'] },
  { key: 'rgba-255-255-255-0-35', semantics: ['--ds-white-a35'] },
  { key: 'rgba-255-255-255-0-4', semantics: ['--ds-color-white-40', '--ds-white-a4'] },
  { key: 'rgba-255-255-255-0-45', semantics: ['--ds-color-white-45', '--ds-white-a45'] },
  { key: 'rgba-255-255-255-0-5', semantics: ['--ds-white-a5'] },
  { key: 'rgba-255-255-255-0-65', semantics: ['--ds-white-a65'] },
  { key: 'rgba-255-255-255-0-8', semantics: ['--ds-card-border'] },
  { key: 'rgba-255-255-255-0-88', semantics: ['--ds-white-a88'] },
  { key: 'rgba-255-255-255-0-9', semantics: ['--ds-white-a9'] },
  { key: 'rgba-34-197-94-0-4', semantics: ['--ds-theme-success-glow'] },
];
