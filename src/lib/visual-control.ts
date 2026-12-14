'use client';

import { putSetting } from './client-csrf';
import { VC_COLORS } from '@/design/palette/screens/core';

/**
 * BRAVO Visual Control Engine — محرك التحكم البصري الكامل.
 * مسؤول عن: الألوان، المكونات، التصميمات، الثيمات، الظلال، الحركات،
 * Hover/Focus/Active، تخصيص الأقسام والمكونات والعناصر الفردية.
 * مستقل تمامًا عن نظام المقاسات (Adaptive Sizing) — لا يغيّر Breakpoints
 * ولا توزيع الصفحات ولا عرض الحاويات.
 */

export type VisualState =
  | 'normal' | 'hover' | 'focus' | 'focusVisible' | 'active' | 'pressed'
  | 'disabled' | 'loading' | 'selected' | 'expanded' | 'open' | 'closed'
  | 'error' | 'success' | 'warning';

export type VisualKind =
  | 'button' | 'actionButton' | 'input' | 'select' | 'popup' | 'modal'
  | 'sectionHeader' | 'table' | 'card' | 'form' | 'sidebar' | 'bottomNav'
  | 'badge' | 'tabs' | 'notification' | 'searchField' | 'iconButton'
  | 'composite' | 'stat' | 'misc';

export interface VisualKindDef {
  id: VisualKind;
  label: string;
  labelAr: string;
  /** محدّدات CSS حقيقية تطابق عناصر BRAVO الفعلية */
  selectors: string[];
  states: VisualState[];
  /** المكونات الحقيقية التابعة لهذه الفئة */
  components: { name: string; file: string }[];
  description: string;
}

export interface VisualProps {
  background?: string;
  backgroundImage?: string;
  color?: string;
  borderColor?: string;
  borderWidth?: string;
  borderStyle?: string;
  borderRadius?: string;
  borderTopLeftRadius?: string;
  borderTopRightRadius?: string;
  borderBottomLeftRadius?: string;
  borderBottomRightRadius?: string;
  outline?: string;
  boxShadow?: string;
  fontSize?: string;
  fontWeight?: string;
  fontFamily?: string;
  lineHeight?: string;
  letterSpacing?: string;
  textAlign?: string;
  textTransform?: string;
  width?: string;
  height?: string;
  minWidth?: string;
  maxWidth?: string;
  minHeight?: string;
  maxHeight?: string;
  padding?: string;
  margin?: string;
  gap?: string;
  iconSize?: string;
  iconColor?: string;
  transitionDuration?: string;
  transitionTimingFunction?: string;
  transitionProperty?: string;
  transform?: string;
  opacity?: string;
  animationName?: string;
  animationDuration?: string;
  animationTimingFunction?: string;
  animationIterationCount?: string;
  overlayColor?: string;
  placeholderColor?: string;
  shadowX?: string;
  shadowY?: string;
  shadowBlur?: string;
  shadowSpread?: string;
  shadowColor?: string;
  shadowOpacity?: string;
}

export interface LayeredVisualProps {
  normal: VisualProps;
  hover: VisualProps;
  focus: VisualProps;
  focusVisible: VisualProps;
  active: VisualProps;
  pressed: VisualProps;
  disabled: VisualProps;
  selected: VisualProps;
  open: VisualProps;
  closed: VisualProps;
  error: VisualProps;
  success: VisualProps;
  warning: VisualProps;
  loading: VisualProps;
  expanded: VisualProps;
}

export function emptyLayered(): LayeredVisualProps {
  return {
    normal: {}, hover: {}, focus: {}, focusVisible: {}, active: {}, pressed: {},
    disabled: {}, selected: {}, open: {}, closed: {}, error: {}, success: {},
    warning: {}, loading: {}, expanded: {},
  };
}

export function mergeVisualProps(...layers: Array<VisualProps | undefined>): VisualProps {
  const out: VisualProps = {};
  for (const l of layers) {
    if (!l) continue;
    for (const [k, v] of Object.entries(l)) {
      if (v !== undefined && v !== '') (out as Record<string, string>)[k] = v;
    }
  }
  return out;
}

export function mergeLayered(...layers: Array<LayeredVisualProps | undefined>): LayeredVisualProps {
  const base = emptyLayered();
  for (const l of layers) {
    if (!l) continue;
    for (const state of Object.keys(base) as VisualState[]) {
      base[state] = mergeVisualProps(base[state], (l as LayeredVisualProps)[state]);
    }
  }
  return base;
}

/** خريطة تخزين: global → section → component → instance */
export interface OverrideStore {
  global: Partial<Record<VisualKind, LayeredVisualProps>>;
  section: Record<string, Partial<Record<VisualKind, LayeredVisualProps>>>;
  component: Record<string, LayeredVisualProps>;
  instance: Record<string, LayeredVisualProps>;
}

export function emptyOverrideStore(): OverrideStore {
  return { global: {}, section: {}, component: {}, instance: {} };
}

export const OVERRIDES_STORAGE_KEY = 'bravo-visual-overrides-v1';

/* ================== الفئات العشرون ================== */

const BTN_SELECTORS = ['.btn', '.rm-action-btn', '.action-menu-trigger', 'button.btn', '.hdr-action-btn', '.hdr-io-btn'];
const ACTION_SELECTORS = ['.rm-action-btn', '.btn.btn-save', '.btn-danger', '.btn-success', '.btn-copy-solid', '.btn-red-solid', '.btn-violet-solid', '.btn-del-confirm', '.btn-del-cancel'];
const INPUT_SELECTORS = ['.input', '.fa-input', 'input.input', 'textarea.input'];
const SELECT_SELECTORS = ['.select-trigger', 'select.input', '.select-value'];
const POPUP_SELECTORS = ['.select-popup', '.action-menu-popup', '.select-trigger'];
const MODAL_SELECTORS = ['.modal', '.modal-overlay', '.modal-close'];
const HEADER_SELECTORS = ['.card-header', '.page-header-icon', '.section-header-bar', 'h1', 'h2'];
const TABLE_SELECTORS = ['.table', '.table th', '.table td', '.table-container', '.rm-table-card'];
const CARD_SELECTORS = ['.card', '.stat-card', '.form-card', '.card-body', '.card-footer'];
const FORM_SELECTORS = ['.input-group', '.input-label', '.field-addon', '.error-message', '.form-grid'];
const SIDEBAR_SELECTORS = ['.sidebar', '.section-sidebar', '.nav-item', '.sidebar-header'];
const BOTTOMNAV_SELECTORS = ['.bottom-nav', '.bottom-nav-item'];
const BADGE_SELECTORS = ['.rm-status-pill', '.badge', '.currency-badge', '.unit-badge', '.badge-primary', '.badge-success'];
const TAB_SELECTORS = ['.form-tabs', '.form-tab', '.tab-item', '.nav-item'];
const NOTIFY_SELECTORS = ['.toast-item', '.toast-container', '.toast-title', '.toast-message'];
export const SEARCH_SELECTORS = ['input[type="search"]', 'input[placeholder*="بحث"]', '.search-input', '.hdr-search-input', '.header-search-input', '.page-header-search .input', '.lab-pick-search', '.lab-search-input'];
const ICONBTN_SELECTORS = ['.btn-icon', '.icon-btn', '.modal-close', '.toast-close', '.btn-close-danger', '.hdr-io-btn', '.hdr-search-btn'];
const COMPOSITE_SELECTORS = ['.field-addon', '.input-group', '.pd-bit', '.price-entry', '.rm-restore-choice'];
const STAT_SELECTORS = ['.stat-card', '.stat-value', '.stat-label', '.stat-icon'];
const MISC_SELECTORS = ['.empty-state', '.template-block', '.scroll-btn', '.smooth-scroll'];

export const VISUAL_KINDS: VisualKindDef[] = [
  { id: 'button', label: 'Button', labelAr: 'أزرار عادية', selectors: BTN_SELECTORS, states: ['normal','hover','focus','focusVisible','active','pressed','disabled','loading','selected','expanded','open','closed'], components: [], description: 'أزرار .btn العامة' },
  { id: 'actionButton', label: 'Action Button', labelAr: 'أزرار إجراءات', selectors: ACTION_SELECTORS, states: ['normal','hover','focus','focusVisible','active','pressed','disabled','loading'], components: [{name:'ScrollButtons',file:'src/components/shell/ScrollButtons.tsx'}], description: 'أزرار إجراءات الجداول .rm-action-btn' },
  { id: 'input', label: 'Input', labelAr: 'خانات إدخال', selectors: INPUT_SELECTORS, states: ['normal','hover','focus','focusVisible','disabled','error','success','warning'], components: [{name:'Field',file:'src/design/primitives/Field.tsx'},{name:'NumberField',file:'src/design/primitives/field/NumberField.tsx'},{name:'MeasureField',file:'src/design/primitives/field/MeasureField.tsx'},{name:'AutoGrowTextarea',file:'src/design/primitives/field/AutoGrowTextarea.tsx'}], description: 'حقول .input' },
  { id: 'select', label: 'Select', labelAr: 'قوائم منسدلة', selectors: SELECT_SELECTORS, states: ['normal','hover','focus','focusVisible','disabled','error','open','closed'], components: [{name:'Select',file:'src/design/primitives/field/Select.tsx'},{name:'UnitSelect',file:'src/design/primitives/field/UnitSelect.tsx'}], description: 'قوائم .select-trigger' },
  { id: 'popup', label: 'Popup', labelAr: 'قوائم منبثقة', selectors: POPUP_SELECTORS, states: ['normal','hover','focus','open','closed','selected'], components: [{name:'ActionMenu',file:'src/design/primitives/overlay/ActionMenu.tsx'},{name:'Select',file:'src/design/primitives/field/Select.tsx'}], description: 'قوائم منبثقة' },
  { id: 'modal', label: 'Modal', labelAr: 'نوافذ وحوار', selectors: MODAL_SELECTORS, states: ['normal','hover','focus','open','closed','error'], components: [{name:'Modal',file:'src/design/primitives/overlay/Modal.tsx'},{name:'DeleteConfirm',file:'src/design/primitives/overlay/DeleteConfirm.tsx'}], description: 'نوافذ .modal' },
  { id: 'sectionHeader', label: 'Section Header', labelAr: 'رؤوس أقسام', selectors: HEADER_SELECTORS, states: ['normal','hover','selected'], components: [{name:'PageHeader',file:'src/components/shell/PageHeader.tsx'},{name:'SectionHeaderBar',file:'src/components/shell/SectionHeaderBar.tsx'}], description: 'رؤوس الأقسام' },
  { id: 'table', label: 'Table', labelAr: 'جداول', selectors: TABLE_SELECTORS, states: ['normal','hover','selected','loading','error'], components: [{name:'DataTable',file:'src/design/primitives/table/DataTable.tsx'}], description: 'جداول .table' },
  { id: 'card', label: 'Card', labelAr: 'بطاقات', selectors: CARD_SELECTORS, states: ['normal','hover','focus','selected','expanded','loading'], components: [{name:'ProductCard',file:'src/design/primitives/card/ProductCard.tsx'},{name:'SupplierCard',file:'src/design/primitives/card/SupplierCard.tsx'}], description: 'بطاقات .card' },
  { id: 'form', label: 'Form', labelAr: 'نماذج وفورم', selectors: FORM_SELECTORS, states: ['normal','hover','focus','focusVisible','disabled','error','success','warning'], components: [{name:'Field',file:'src/design/primitives/Field.tsx'}], description: 'نماذج كاملة' },
  { id: 'sidebar', label: 'Sidebar', labelAr: 'قوائم جانبية', selectors: SIDEBAR_SELECTORS, states: ['normal','hover','focus','active','selected','expanded','open','closed'], components: [{name:'Sidebar',file:'src/components/shell/Sidebar.tsx'},{name:'SectionSidebar',file:'src/components/shell/SectionSidebar.tsx'},{name:'TemplatesSidebar',file:'src/components/shell/TemplatesSidebar.tsx'}], description: 'القوائم الجانبية' },
  { id: 'bottomNav', label: 'BottomNav', labelAr: 'قوائم سفلية', selectors: BOTTOMNAV_SELECTORS, states: ['normal','hover','focus','active','selected'], components: [{name:'BottomNav',file:'src/components/shell/BottomNav.tsx'}], description: 'الشريط السفلي' },
  { id: 'badge', label: 'Badge', labelAr: 'شارات وحالة', selectors: BADGE_SELECTORS, states: ['normal','hover','focus','active','success','warning','error','selected'], components: [{name:'UnitBadge',file:'src/design/primitives/UnitBadge.tsx'}], description: 'شارات الحالة' },
  { id: 'tabs', label: 'Tabs', labelAr: 'تبويبات', selectors: TAB_SELECTORS, states: ['normal','hover','focus','selected','active','disabled'], components: [{name:'FormTabs',file:'src/design/primitives/FormTabs.tsx'}], description: 'تبويبات' },
  { id: 'notification', label: 'Notification', labelAr: 'إشعارات', selectors: NOTIFY_SELECTORS, states: ['normal','hover','success','warning','error','loading'], components: [{name:'Toast',file:'src/design/primitives/feedback/Toast.tsx'}], description: 'إشعارات Toast' },
  { id: 'searchField', label: 'Search Field', labelAr: 'حقول بحث', selectors: SEARCH_SELECTORS, states: ['normal','hover','focus','focusVisible','disabled','error'], components: [{name:'Field',file:'src/design/primitives/Field.tsx'}], description: 'حقول بحث' },
  { id: 'iconButton', label: 'IconButton', labelAr: 'أزرار أيقونات', selectors: ICONBTN_SELECTORS, states: ['normal','hover','focus','focusVisible','active','pressed','disabled'], components: [{name:'FieldIcon',file:'src/design/primitives/field/FieldIcon.tsx'},{name:'HeaderImportExport',file:'src/design/primitives/HeaderImportExport.tsx'}], description: 'أزرار أيقونات' },
  { id: 'composite', label: 'Composite', labelAr: 'عناصر مركبة', selectors: COMPOSITE_SELECTORS, states: ['normal','hover','focus','focusVisible','active','disabled','error'], components: [{name:'FieldAddon',file:'src/design/primitives/field/FieldAddon.tsx'}], description: 'عناصر مركبة' },
  { id: 'stat', label: 'Stat', labelAr: 'عرض وإحصائيات', selectors: STAT_SELECTORS, states: ['normal','hover','selected','loading','success'], components: [], description: 'إحصائيات' },
  { id: 'misc', label: 'Misc', labelAr: 'بقية العناصر', selectors: MISC_SELECTORS, states: ['normal','hover','focus','loading','error'], components: [{name:'EmptyState',file:'src/design/primitives/feedback/EmptyState.tsx'},{name:'TemplateBlockView',file:'src/design/blocks/TemplateBlockView.tsx'}], description: 'بقية العناصر المكتشفة' },
];

export function kindById(id: string): VisualKindDef | undefined {
  return VISUAL_KINDS.find((k) => k.id === id);
}

/** أقسام BRAVO الفعلية (MODULE_COLORS keys + أقسام المنتجات الثلاثة) */
export const VISUAL_SECTIONS: { id: string; label: string }[] = [
  { id: 'dashboard', label: 'لوحة التحكم' },
  { id: 'raw-materials', label: 'الخامات' },
  { id: 'suppliers', label: 'الموردون' },
  { id: 'purchases', label: 'المشتريات' },
  { id: 'formulas', label: 'التركيبات' },
  { id: 'formula-lab', label: 'معمل التركيبات' },
  { id: 'products', label: 'المنتجات' },
  { id: 'production', label: 'التصنيع' },
  { id: 'inventory', label: 'المخزون والمخازن' },
  { id: 'warehouses', label: 'المخازن' },
  { id: 'sales', label: 'المبيعات والفواتير' },
  { id: 'invoices', label: 'الفواتير' },
  { id: 'customers', label: 'العملاء والحسابات' },
  { id: 'debts', label: 'الديون' },
  { id: 'expenses', label: 'المصروفات' },
  { id: 'reports', label: 'التقارير' },
  { id: 'books', label: 'الكتب والكورسات' },
  { id: 'academy', label: 'الأكاديمية' },
  { id: 'packaging', label: 'التعبئة' },
  { id: 'pos', label: 'نقطة البيع' },
  { id: 'settings', label: 'الإعدادات' },
  { id: 'detergents', label: 'المنظفات' },
  { id: 'cosmetics', label: 'مستحضرات التجميل' },
  { id: 'perfumes', label: 'العطور' },
  { id: 'global', label: 'البرنامج كاملاً (عام)' },
];

/** كل المكونات المرتبطة فعليًا (32 في المكتبات الحالية) */
export const VISUAL_COMPONENTS: { id: string; name: string; kind: VisualKind; file: string }[] = [
  { id: 'cmp-action-menu', name: 'ActionMenu', kind: 'popup', file: 'src/design/primitives/overlay/ActionMenu.tsx' },
  { id: 'cmp-bottom-nav', name: 'BottomNav', kind: 'bottomNav', file: 'src/components/shell/BottomNav.tsx' },
  { id: 'cmp-scroll-buttons', name: 'ScrollButtons', kind: 'actionButton', file: 'src/components/shell/ScrollButtons.tsx' },
  { id: 'cmp-form-tabs', name: 'FormTabs', kind: 'tabs', file: 'src/design/primitives/FormTabs.tsx' },
  { id: 'cmp-field', name: 'Field', kind: 'input', file: 'src/design/primitives/Field.tsx' },
  { id: 'cmp-field-addon', name: 'FieldAddon', kind: 'composite', file: 'src/design/primitives/field/FieldAddon.tsx' },
  { id: 'cmp-field-icon', name: 'FieldIcon', kind: 'iconButton', file: 'src/design/primitives/field/FieldIcon.tsx' },
  { id: 'cmp-number-field', name: 'NumberField', kind: 'input', file: 'src/design/primitives/field/NumberField.tsx' },
  { id: 'cmp-measure-field', name: 'MeasureField', kind: 'input', file: 'src/design/primitives/field/MeasureField.tsx' },
  { id: 'cmp-autogrow', name: 'AutoGrowTextarea', kind: 'input', file: 'src/design/primitives/field/AutoGrowTextarea.tsx' },
  { id: 'cmp-header-import', name: 'HeaderImportExport', kind: 'iconButton', file: 'src/design/primitives/HeaderImportExport.tsx' },
  { id: 'cmp-select', name: 'Select', kind: 'select', file: 'src/design/primitives/field/Select.tsx' },
  { id: 'cmp-unit-select', name: 'UnitSelect', kind: 'select', file: 'src/design/primitives/field/UnitSelect.tsx' },
  { id: 'cmp-modal', name: 'Modal', kind: 'modal', file: 'src/design/primitives/overlay/Modal.tsx' },
  { id: 'cmp-delete-confirm', name: 'DeleteConfirm', kind: 'modal', file: 'src/design/primitives/overlay/DeleteConfirm.tsx' },
  { id: 'cmp-data-table', name: 'DataTable', kind: 'table', file: 'src/design/primitives/table/DataTable.tsx' },
  { id: 'cmp-product-card', name: 'ProductCard', kind: 'card', file: 'src/design/primitives/card/ProductCard.tsx' },
  { id: 'cmp-supplier-card', name: 'SupplierCard', kind: 'card', file: 'src/design/primitives/card/SupplierCard.tsx' },
  { id: 'cmp-empty-state', name: 'EmptyState', kind: 'misc', file: 'src/design/primitives/feedback/EmptyState.tsx' },
  { id: 'cmp-template-block', name: 'TemplateBlockView', kind: 'misc', file: 'src/design/blocks/TemplateBlockView.tsx' },
  { id: 'cmp-unit-badge', name: 'UnitBadge', kind: 'badge', file: 'src/design/primitives/UnitBadge.tsx' },
  { id: 'cmp-country-flag', name: 'CountryFlag', kind: 'iconButton', file: 'src/design/primitives/CountryFlag.tsx' },
  { id: 'cmp-section-sidebar', name: 'SectionSidebar', kind: 'sidebar', file: 'src/components/shell/SectionSidebar.tsx' },
  { id: 'cmp-sidebar', name: 'Sidebar', kind: 'sidebar', file: 'src/components/shell/Sidebar.tsx' },
  { id: 'cmp-templates-sidebar', name: 'TemplatesSidebar', kind: 'sidebar', file: 'src/components/shell/TemplatesSidebar.tsx' },
  { id: 'cmp-page-header', name: 'PageHeader', kind: 'sectionHeader', file: 'src/components/shell/PageHeader.tsx' },
  { id: 'cmp-section-header-bar', name: 'SectionHeaderBar', kind: 'sectionHeader', file: 'src/components/shell/SectionHeaderBar.tsx' },
  { id: 'cmp-app-shell', name: 'AppShell', kind: 'misc', file: 'src/components/shell/AppShell.tsx' },
  { id: 'cmp-section-page', name: 'SectionPage', kind: 'sectionHeader', file: 'src/components/shell/SectionPage.tsx' },
  { id: 'cmp-smooth-scroll', name: 'SmoothScroll', kind: 'misc', file: 'src/components/shell/SmoothScroll.tsx' },
  { id: 'cmp-stable-span', name: 'StableSpan', kind: 'misc', file: 'src/design/primitives/StableSpan.tsx' },
  { id: 'cmp-toast', name: 'Toast', kind: 'notification', file: 'src/design/primitives/feedback/Toast.tsx' },
];

/* ================== 20 قالبًا مستقلًا لكل فئة ================== */

export interface VisualTemplate {
  id: string;
  name: string;
  kind: VisualKind;
  /** خصائص الحالة الطبيعية + hover/active */
  layered: LayeredVisualProps;
  description: string;
  /** هل يختلف عن الباقين بصريًا (للتحقق البرمجي) */
  signature: string;
}

function L(normal: VisualProps, hover: VisualProps = {}, active: VisualProps = {}, focusVisible: VisualProps = {}): LayeredVisualProps {
  const e = emptyLayered();
  e.normal = normal;
  e.hover = hover;
  e.active = active;
  e.pressed = active;
  e.focusVisible = focusVisible;
  e.focus = focusVisible;
  return e;
}

/** 20 وصفات حقيقية مختلفة: لون/تدرج/حد/ظل/انحناء/إضاءة.
 * مبدأ الحفاظ على التأثيرات: Hover/Activity يبدلان السطح/النص فقط — لا يحذفان
 * الرفعة/اللمعان/الظل الأساسيين، حتى تظل التأثيرات موجودة في كل شيء. */
const RECIPES: { name: string; desc: string; layered: LayeredVisualProps }[] = [
  { name: 'مصمت كلاسيكي', desc: 'خلفية صلبة + ظل متوسط', layered: L({ background: 'var(--ds-primary)', color: `${VC_COLORS.hex_ffffff}`, borderRadius: 'var(--p-rem-0-75)', borderWidth: 'var(--p-px-2)', borderColor: `${VC_COLORS.hex_1e40af}`, boxShadow: `0 var(--p-px-8) var(--p-px-20) -6px ${VC_COLORS.rgb_0_0_0_0_25}` }, { background: `${VC_COLORS.hex_1d4ed8}` }, { background: `${VC_COLORS.hex_1e3a8a}` }) },
  { name: 'حدود شفافة', desc: 'خلفية بيضاء + حد ملوّن', layered: L({ background: `${VC_COLORS.hex_ffffff}`, color: 'var(--ds-primary)', borderWidth: 'var(--p-px-2)', borderColor: 'var(--ds-primary)', borderStyle: 'solid', borderRadius: 'var(--p-rem-0-75)', boxShadow: 'none' }, { background: `${VC_COLORS.hex_eff6ff}`, color: `${VC_COLORS.hex_1d4ed8}` }, { background: `${VC_COLORS.hex_dbeafe}` }) },
  { name: 'ناعم فاتح', desc: 'خلفية فاتحة + نص ملوّن', layered: L({ background: `${VC_COLORS.hex_dbeafe}`, color: `${VC_COLORS.hex_1e40af}`, borderRadius: 'var(--p-px-9999)', borderWidth: 'var(--p-px-1)', borderColor: 'transparent', boxShadow: 'none' }, { background: `${VC_COLORS.hex_bfdbfe}` }, { background: `${VC_COLORS.hex_93c5fd}` }) },
  { name: 'تدرج خطي', desc: 'تدرج سماوي→أزرق', layered: L({ backgroundImage: `linear-gradient(135deg, ${VC_COLORS.hex_38bdf8}, var(--ds-primary))`, color: `${VC_COLORS.hex_ffffff}`, borderRadius: 'var(--p-rem-1)', borderWidth: 'var(--p-px-1)', borderColor: 'transparent', boxShadow: `0 var(--p-px-10) var(--p-px-28) -8px ${VC_COLORS.rgb_37_99_235_0_5}` }, { background: 'var(--ds-primary)' }, { background: `${VC_COLORS.hex_1e3a8a}` }) },
  { name: 'زجاجي', desc: 'خلفية بيضاء شفافة + blur', layered: L({ background: `${VC_COLORS.rgb_255_255_255_0_55}`, color: 'var(--ds-text-primary)', borderWidth: 'var(--p-px-1)', borderColor: `${VC_COLORS.rgb_255_255_255_0_8}`, borderRadius: 'var(--p-rem-1-25)', boxShadow: `0 var(--p-px-8) var(--p-px-32) -8px ${VC_COLORS.rgb_0_0_0_0_18}` }, { background: `${VC_COLORS.rgb_255_255_255_0_75}` }, { background: `${VC_COLORS.rgb_255_255_255_0_85}` }) },
  { name: 'نيومورفيك', desc: 'ظل مزدوج بارز وغائر', layered: L({ background: `${VC_COLORS.hex_e8eef5}`, color: `${VC_COLORS.hex_334155}`, borderRadius: 'var(--p-rem-1)', borderWidth: 'var(--p-px-0)', borderColor: 'transparent', boxShadow: `var(--p-px-6) var(--p-px-6) var(--p-px-12) ${VC_COLORS.rgb_163_177_198_0_5}, -6px -6px var(--p-px-12) ${VC_COLORS.rgb_255_255_255_0_9}` }, { boxShadow: `inset var(--p-px-4) var(--p-px-4) var(--p-px-8) ${VC_COLORS.rgb_163_177_198_0_5}, inset -4px -4px var(--p-px-8) ${VC_COLORS.rgb_255_255_255_0_9}` }, { boxShadow: `inset var(--p-px-6) var(--p-px-6) var(--p-px-12) ${VC_COLORS.rgb_163_177_198_0_6}, inset -6px -6px var(--p-px-12) ${VC_COLORS.rgb_255_255_255_0_9}` }) },
  { name: 'مرتفع مرح', desc: 'رفع كبير + ظل عميق', layered: L({ background: 'var(--ds-primary-light)', color: `${VC_COLORS.hex_ffffff}`, borderRadius: 'var(--p-rem-1-5)', borderWidth: 'var(--p-px-2)', borderColor: `${VC_COLORS.hex_5b21b6}`, boxShadow: `0 var(--p-px-12) var(--p-px-28) -8px ${VC_COLORS.rgb_124_58_237_0_45}`, transitionDuration: '0.35s' }, { background: 'var(--ds-primary-dark)', boxShadow: `0 var(--p-px-16) var(--p-px-36) -10px ${VC_COLORS.rgb_124_58_237_0_55}` }, { background: `${VC_COLORS.hex_5b21b6}` }) },
  { name: 'أدنى حد', desc: 'بدون خلفية أو ظل', layered: L({ background: 'transparent', color: `${VC_COLORS.hex_475569}`, borderRadius: 'var(--p-rem-0-5)', borderWidth: 'var(--p-px-0)', borderColor: 'transparent', boxShadow: 'none' }, { background: `${VC_COLORS.hex_f1f5f9}`, color: 'var(--ds-text-primary)' }, { background: `${VC_COLORS.hex_e2e8f0}` }) },
  { name: 'توهج نيون', desc: 'توهج خارجي بلون العنصر', layered: L({ background: 'var(--ds-text-primary)', color: `${VC_COLORS.hex_22d3ee}`, borderRadius: 'var(--p-rem-0-75)', borderWidth: 'var(--p-px-2)', borderColor: `${VC_COLORS.hex_22d3ee}`, boxShadow: `0 0 var(--p-px-18) ${VC_COLORS.rgb_34_211_238_0_55}, 0 0 var(--p-px-42) ${VC_COLORS.rgb_34_211_238_0_25}` }, { boxShadow: `0 0 var(--p-px-26) ${VC_COLORS.rgb_34_211_238_0_8}, 0 0 var(--p-px-60) ${VC_COLORS.rgb_34_211_238_0_4}` }, { boxShadow: `0 0 var(--p-px-8) ${VC_COLORS.rgb_34_211_238_0_4}` }) },
  { name: 'حبة دواء', desc: 'انحناء كامل Pill', layered: L({ background: `${VC_COLORS.hex_059669}`, color: `${VC_COLORS.hex_ffffff}`, borderRadius: 'var(--p-px-9999)', borderWidth: 'var(--p-px-2)', borderColor: `${VC_COLORS.hex_047857}`, boxShadow: `0 var(--p-px-6) var(--p-px-16) -4px ${VC_COLORS.rgb_5_150_105_0_4}` }, { background: `${VC_COLORS.hex_047857}` }, { background: `${VC_COLORS.hex_065f46}` }) },
  { name: 'مربع حاد', desc: 'زوايا صفرية + حد عريض', layered: L({ background: `${VC_COLORS.hex_ffffff}`, color: 'var(--ds-text-primary)', borderRadius: 'var(--p-px-0)', borderWidth: 'var(--p-px-3)', borderColor: 'var(--ds-text-primary)', boxShadow: 'none' }, { background: 'var(--ds-text-primary)', color: `${VC_COLORS.hex_ffffff}` }, { background: `${VC_COLORS.hex_1e293b}` }) },
  { name: 'شبحي دافئ', desc: 'خلفية شفافة + نص أساسي', layered: L({ background: 'transparent', color: 'var(--ds-primary-dark)', borderRadius: 'var(--p-rem-0-75)', borderWidth: 'var(--p-px-2)', borderColor: 'transparent', boxShadow: 'none' }, { background: `${VC_COLORS.hex_f5f3ff}`, borderColor: `${VC_COLORS.hex_ddd6fe}` }, { background: `${VC_COLORS.hex_ede9fe}` }) },
  { name: 'ثلاثي الأبعاد', desc: 'حد سفلي سميك + ظل حاد', layered: L({ background: `${VC_COLORS.hex_f59e0b}`, color: `${VC_COLORS.hex_ffffff}`, borderRadius: 'var(--p-rem-0-75)', borderWidth: 'var(--p-px-2)', borderColor: `${VC_COLORS.hex_b45309}`, boxShadow: `0 var(--p-px-6) 0 ${VC_COLORS.hex_92400e}, 0 var(--p-px-12) var(--p-px-24) -8px ${VC_COLORS.rgb_0_0_0_0_35}` }, { background: `${VC_COLORS.hex_d97706}` }, { background: `${VC_COLORS.hex_b45309}`, boxShadow: `0 var(--p-px-2) 0 ${VC_COLORS.hex_92400e}` }) },
  { name: 'معدني', desc: 'تدرج رمادي لامع', layered: L({ backgroundImage: `linear-gradient(180deg, ${VC_COLORS.hex_f8fafc} 0%, ${VC_COLORS.hex_cbd5e1} 45%, ${VC_COLORS.hex_94a3b8} 55%, ${VC_COLORS.hex_e2e8f0} 100%)`, color: `${VC_COLORS.hex_1e293b}`, borderRadius: 'var(--p-rem-0-5)', borderWidth: 'var(--p-px-1)', borderColor: `${VC_COLORS.hex_64748b}`, boxShadow: `inset 0 var(--p-px-1) 0 ${VC_COLORS.rgb_255_255_255_0_9}, 0 var(--p-px-4) var(--p-px-10) -2px ${VC_COLORS.rgb_0_0_0_0_25}` }, { background: `${VC_COLORS.hex_e2e8f0}` }, { background: `${VC_COLORS.hex_cbd5e1}` }) },
  { name: 'متحرك لامع', desc: 'مع لمعة عند المرور', layered: L({ background: `var(--ds-danger, ${VC_COLORS.hex_dc2626})`, color: `${VC_COLORS.hex_ffffff}`, borderRadius: 'var(--p-rem-1)', borderWidth: 'var(--p-px-2)', borderColor: `${VC_COLORS.hex_991b1b}`, boxShadow: `0 var(--p-px-10) var(--p-px-24) -8px ${VC_COLORS.rgb_220_38_38_0_55}`, transitionDuration: '0.45s' }, { background: `${VC_COLORS.hex_b91c1c}` }, { background: `${VC_COLORS.hex_991b1b}` }) },
  { name: 'فاخر ذهبي', desc: 'خلفية داكنة + إطار ذهبي', layered: L({ background: `${VC_COLORS.hex_111827}`, color: `${VC_COLORS.hex_fbbf24}`, borderRadius: 'var(--p-rem-0-5)', borderWidth: 'var(--p-px-2)', borderColor: `${VC_COLORS.hex_d97706}`, boxShadow: `0 var(--p-px-8) var(--p-px-24) -8px ${VC_COLORS.rgb_217_119_6_0_6}` }, { color: `${VC_COLORS.hex_fde68a}` }, { color: `${VC_COLORS.hex_fbbf24}` }) },
  { name: 'مسطح نظيف', desc: 'ألوان مسطحة بدون ظل', layered: L({ background: `${VC_COLORS.hex_0ea5e9}`, color: `${VC_COLORS.hex_ffffff}`, borderRadius: 'var(--p-rem-0-5)', borderWidth: 'var(--p-px-0)', borderColor: 'transparent', boxShadow: 'none' }, { background: `${VC_COLORS.hex_0284c7}` }, { background: `${VC_COLORS.hex_0369a1}` }) },
  { name: 'محدد غامق', desc: 'حد سفلي ملوّن فقط', layered: L({ background: `${VC_COLORS.hex_ffffff}`, color: 'var(--ds-text-primary)', borderRadius: 'var(--p-rem-0-75)', borderWidth: 'var(--p-px-0)', borderColor: 'transparent', boxShadow: 'inset 0 -4px 0 var(--ds-primary)' }, { boxShadow: 'inset 0 -6px 0 var(--ds-primary)' }, { boxShadow: 'inset 0 -2px 0 var(--ds-primary)' }) },
  { name: 'ظل ملوّن', desc: 'ظل على شكل العنصر', layered: L({ background: `${VC_COLORS.hex_ffffff}`, color: `${VC_COLORS.hex_065f46}`, borderRadius: 'var(--p-rem-1)', borderWidth: 'var(--p-px-2)', borderColor: `${VC_COLORS.hex_a7f3d0}`, boxShadow: `0 var(--p-px-16) var(--p-px-32) -8px ${VC_COLORS.rgb_16_185_129_0_45}` }, { boxShadow: `0 var(--p-px-20) var(--p-px-36) -10px ${VC_COLORS.rgb_16_185_129_0_5}` }, { boxShadow: `0 var(--p-px-8) var(--p-px-20) -6px ${VC_COLORS.rgb_16_185_129_0_4}` }) },
  { name: 'مخصص مركب', desc: 'تدرج + حد + ظل + انحناء', layered: L({ backgroundImage: `linear-gradient(90deg, ${VC_COLORS.hex_ec4899}, ${VC_COLORS.hex_8b5cf6})`, color: `${VC_COLORS.hex_ffffff}`, borderRadius: 'var(--p-rem-2)', borderWidth: 'var(--p-px-3)', borderColor: `${VC_COLORS.hex_ffffff}`, boxShadow: `0 var(--p-px-12) var(--p-px-30) -8px ${VC_COLORS.rgb_236_72_153_0_55}, inset 0 var(--p-px-1) 0 ${VC_COLORS.rgb_255_255_255_0_4}` }, { background: `${VC_COLORS.hex_8b5cf6}` }, { background: 'var(--ds-primary-light)' }) },
];

export function templatesForKind(kind: VisualKind): VisualTemplate[] {
  return RECIPES.map((r, i) => ({
    id: `${kind}-${String(i + 1).padStart(2, '0')}`,
    name: r.name,
    kind,
    layered: r.layered,
    description: r.desc,
    signature: JSON.stringify(r.layered.normal),
  }));
}

export function allTemplatesDistinct(kind: VisualKind): boolean {
  const sigs = new Set(templatesForKind(kind).map((t) => t.signature));
  return sigs.size === 20;
}

/* ================== بناء CSS وتطبيقه ================== */

function esc(v: string | undefined): string {
  return String(v ?? '').replace(/</g, '').trim();
}

function propsToDecls(p: VisualProps): string {
  const d: string[] = [];
  /* الخلفية shorthand أولًا ثم image longhand: عندما يُعيّن المستخدم لونًا فقط
     يُلغى تدرّج inline داخل المكونات (HeaderActionButton/ActionButton) بحيث
     يظهر الإعداد بصريًا، وعند وجود تدرج مطلوب يُستعاد فوق اللون مباشرةً. */
  const bgColor = p.background ? esc(p.background) : '';
  const bgImg = p.backgroundImage ? esc(p.backgroundImage) : '';
  if (bgColor) {
    d.push(`background: ${bgColor}`);
    if (bgImg) d.push(`background-image: ${bgImg}`);
  } else if (bgImg) {
    d.push(`background-image: ${bgImg}`);
  }
  if (p.color) d.push(`color: ${esc(p.color)}`);
  if (p.borderColor) d.push(`border-color: ${esc(p.borderColor)}`);
  if (p.borderWidth) d.push(`border-width: ${esc(p.borderWidth)}`);
  if (p.borderStyle) d.push(`border-style: ${esc(p.borderStyle)}`);
  if (p.borderRadius) d.push(`border-radius: ${esc(p.borderRadius)}`);
  if (p.boxShadow) d.push(`box-shadow: ${esc(p.boxShadow)}`);
  if (p.fontSize) d.push(`font-size: ${esc(p.fontSize)}`);
  if (p.fontWeight) d.push(`font-weight: ${esc(p.fontWeight)}`);
  if (p.fontFamily) d.push(`font-family: ${esc(p.fontFamily)}`);
  if (p.lineHeight) d.push(`line-height: ${esc(p.lineHeight)}`);
  if (p.width) d.push(`width: ${esc(p.width)}`);
  if (p.height) d.push(`height: ${esc(p.height)}`);
  if (p.minWidth) d.push(`min-width: ${esc(p.minWidth)}`);
  if (p.maxWidth) d.push(`max-width: ${esc(p.maxWidth)}`);
  if (p.padding) d.push(`padding: ${esc(p.padding)}`);
  if (p.margin) d.push(`margin: ${esc(p.margin)}`);
  if (p.gap) d.push(`gap: ${esc(p.gap)}`);
  if (p.transitionDuration) d.push(`transition-duration: ${esc(p.transitionDuration)}`);
  if (p.transitionTimingFunction) d.push(`transition-timing-function: ${esc(p.transitionTimingFunction)}`);
  if (p.transform) d.push(`transform: ${esc(p.transform)}`);
  if (p.opacity) d.push(`opacity: ${esc(p.opacity)}`);
  if (p.outline) d.push(`outline: ${esc(p.outline)}`);
  return d.join(' !important;') + (d.length ? ' !important' : '');
}

function stateSuffix(state: VisualState): string {
  switch (state) {
    case 'normal': return '';
    case 'hover': return ':hover';
    case 'focus': return ':focus';
    case 'focusVisible': return ':focus-visible';
    case 'active': return ':active';
    case 'pressed': return ':active';
    case 'disabled': return ':disabled';
    case 'open': return '[aria-expanded="true"]';
    case 'closed': return '[aria-expanded="false"]';
    case 'selected': return '[aria-selected="true"]';
    case 'expanded': return '[aria-expanded="true"]';
    case 'error': return '.is-error, [data-state="error"]';
    case 'success': return '.is-success, [data-state="success"]';
    case 'warning': return '.is-warning, [data-state="warning"]';
    case 'loading': return '[data-loading="true"], .is-loading';
    default: return '';
  }
}

/** توليد CSS overrides من المخزن (كل القواعد مربوطة بمحدّدات حقيقية).
 * ملحوظة أولوية: القواعد المولّدة تتعارض أحيانًا مع قواعد مركبة ذات أولوية
 * عالية (مثل .sidebar .sidebar-nav .nav-item:hover) فتُحسم بـ !important +
 * محدّد لا يغيّر الدلالة يرفع الأولوية :not(#vc-bravo) حتى لا يخسر تخصيص
 * المستخدم، مع بقاء عنصر <style> في نهاية <head> (انظر applyOverridesToDOM).
 */
export function buildOverridesCss(store: OverrideStore): string {
  const rules: string[] = [];
  const boost = (fullSel: string) =>
    fullSel
      .split(',')
      .map((part) => {
        const p = part.trim();
        return p.endsWith(':not(#vc-bravo)') ? p : `${p}:not(#vc-bravo)`;
      })
      .join(',');
  const sectifyBtnDecls = (decls: string): string => {
    /* الأزرار في النطاق العام والقسمي تبقى بلون القسم (--sc):
       نعيد صياغة الخلفية/التدرج/الحد لترث لون القسم، والنص يصلي --sc-on فقط
       عندما تكون الخلفية صبغة من لون القسم (تجنّب تلوين نص أزرق على أحمر). */
    let out = decls.replace(/background: (#[0-9a-fA-F]{6})(?![0-9a-fA-F])/g, 'background: var(--sc, $1)');
    out = out.replace(/background-image: ([^;]+)/g, (_m, g) => 'background-image: ' + g.replace(/#[0-9a-fA-F]{6}/g, (h: string) => `color-mix(in srgb, var(--sc) 75%, ${h})`));
    out = out.replace(/border-color: (#[0-9a-fA-F]{6})(?![0-9a-fA-F])/g, 'border-color: var(--sc, $1)');
    if (out.includes('background: var(--sc,')) {
      out = out.replace(/color: (#[0-9a-fA-F]{6})(?![0-9a-fA-F])/g, 'color: var(--sc-on, $1)');
    }
    return out;
  };
  const emit = (scope: string, kind: VisualKind, layered: LayeredVisualProps, scopeKind: 'global' | 'section') => {
    const def = kindById(kind);
    if (!def) return;
    for (const sel of def.selectors) {
      for (const state of Object.keys(layered) as VisualState[]) {
        let decls = propsToDecls(layered[state]);
        if (!decls) continue;
        /* أزرار العام/القسم تلتزم بلون القسم --sc (قاعدة البرنامج). */
        if ((scopeKind === 'global' || scopeKind === 'section') && (kind === 'button' || kind === 'actionButton')) {
          decls = sectifyBtnDecls(decls);
        }
        const fullSel = `${scope}${sel}${stateSuffix(state)}`;
        rules.push(`${boost(fullSel)}{${decls}}`);
      }
    }
  };
  for (const [kind, layered] of Object.entries(store.global) as Array<[VisualKind, LayeredVisualProps]>) {
    if (layered) emit('', kind, layered, 'global');
  }
  for (const [section, byKind] of Object.entries(store.section)) {
    for (const [kind, layered] of Object.entries(byKind) as Array<[VisualKind, LayeredVisualProps]>) {
      if (layered) emit(`[data-section="${section}"] `, kind, layered, 'section');
    }
  }
  // مكونات وعناصر فردية: عبر data-vc-id مستقر
  for (const [compId, layered] of Object.entries(store.component)) {
    for (const state of Object.keys(layered) as VisualState[]) {
      const decls = propsToDecls(layered[state]);
      if (!decls) continue;
      rules.push(`${boost(`[data-vc-id="${compId}"]${stateSuffix(state)}`)}{${decls}}`);
    }
  }
  for (const [instId, layered] of Object.entries(store.instance)) {
    for (const state of Object.keys(layered) as VisualState[]) {
      const decls = propsToDecls(layered[state]);
      if (!decls) continue;
      rules.push(`${boost(`[data-vc-id="${instId}"]${stateSuffix(state)}`)}{${decls}}`);
    }
  }
  return rules.join('\n');
}

/** حقن/تحديث عنصر <style> واحد (الأداء: لا تعيد رسم التطبيق كله).
 * يُعاد إلحاق العنصر بنهاية <head> في كل تطبيق حتى يبقى آخر قاعدة
 * (إلا قواعد runtime لاحقة)، فلا تُكسبه قواعد متأخرة أولوية زائفة. */
export function applyOverridesToDOM(css: string): void {
  if (typeof document === 'undefined') return;
  let el = document.getElementById('vc-overrides-style');
  if (!el) {
    el = document.createElement('style');
    el.id = 'vc-overrides-style';
  }
  document.head.appendChild(el);
  el.textContent = css ? `/* BRAVO Visual Control overrides — مولّد برمجيًا */\n${css}` : '';
}

export function loadOverridesFromStorage(): OverrideStore {
  if (typeof window === 'undefined') return emptyOverrideStore();
  try {
    const raw = window.localStorage.getItem(OVERRIDES_STORAGE_KEY);
    if (!raw) return emptyOverrideStore();
    const parsed = JSON.parse(raw) as OverrideStore;
    return { ...emptyOverrideStore(), ...parsed };
  } catch { return emptyOverrideStore(); }
}

export function persistOverrides(store: OverrideStore): void {
  try { window.localStorage.setItem(OVERRIDES_STORAGE_KEY, JSON.stringify(store)); } catch { /* ignore */ }
}

export async function syncOverridesToServer(store: OverrideStore): Promise<boolean> {
  try {
    const res = await putSetting('design.overrides.v1', store);
    return res?.ok ?? false;
  } catch { return false; }
}

export async function loadOverridesFromServer(): Promise<OverrideStore | null> {
  try {
    const res = await fetch('/api/settings?key=design.overrides.v1', { method: 'GET' });
    if (!res.ok) return null;
    const json = await res.json() as { values?: Record<string, unknown> };
    const v = json.values?.['design.overrides.v1'] as OverrideStore | undefined;
    if (v && typeof v === 'object') return { ...emptyOverrideStore(), ...v };
    return null;
  } catch { return null; }
}

/* الثيمات العشرون الموحّدة الآن في src/design/theme-palette.ts (مصدر واحد). */
export { THEME_PALETTES } from '@/design/palette/screens/core';
export type { ThemePalette } from '@/design/palette/screens/core';
