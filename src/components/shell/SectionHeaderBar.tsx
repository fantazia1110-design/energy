'use client';

import React from 'react';
import {useHeaderActionsLayout} from './useHeaderActionsLayout';
import { BarChart3, CheckSquare, Filter, Plus, Search, type LucideIcon } from 'lucide-react';
import { PageHeaderChrome } from './PageHeaderChrome';
import NotificationBell from './NotificationBell'; // AUTH-BELL: جرس الإشعارات (من feature/auth-phase1) — يُركَّب في الهيدر الموحّد
import { HeaderActionButton } from '@/design/primitives/Button';
import HeaderImportExport from '@/design/primitives/HeaderImportExport';
import { TextField } from '@/design/primitives/Field';

interface SectionHeaderBarProps {
  title: string;
  subtitle?: string;
  /** مكوّن أيقونة أو عنصر أيقونة جاهز (صفحات الأقسام تمرّر العنصر من إعداد القسم) */
  icon: LucideIcon | React.ReactNode;
  /** نص زر الإضافة (يظهر فقط لو موجود) */
  primary?: string;
  /** رابط زر الإضافة */
  primaryHref?: string;
  /** فعل زر الإضافة (بديل الرابط) */
  primaryOnClick?: () => void;
  searchPlaceholder?: string;
  color: string;
  colorLight: string;
  /** أزرار إضافية تخص القسم (زي «الأقسام» في التركيبات) */
  extraActions?: React.ReactNode;
  /** عناصر تظهر مباشرة جنب العنوان (زي مبدّل شبكة/جدول) */
  titleActions?: React.ReactNode;
  /** عناصر تظهر قبل مربع البحث — أول حاجة يمين العنوان (زي زر «رجوع») */
  beforeSearch?: React.ReactNode;
  /** البحث — يتحكم فيه القسم من بره */
  search: { value: string; onChange: (v: string) => void };
  /** إخفاء البحث */
  hideSearch?: boolean;
  /** نص زر الفلترة */
  filterLabel?: string;
  /** إخفاء زر الفلترة */
  hideFilter?: boolean;
  /** الفلترة — تتحدد من بره */
  filtersOpen: boolean;
  onToggleFilters: () => void;
  /** بديل زر «تحديد» الثابت (الأقسام اللي بتغيّر اللينك مع التحديد) */
  selectAction?: React.ReactNode;
  /** إخفاء زر «تحديد» */
  hideSelect?: boolean;
  /** نص زر «تحديد» */
  selectLabel?: string;
  /** هل وضع التحديد شغّال؟ */
  selectionActive?: boolean;
  /** فعل زر «تحديد» الافتراضي */
  onToggleSelect?: () => void;
  /** بديل الاستيراد/التصدير الثابت */
  importExport?: React.ReactNode;
  /** إخفاء زر الاستيراد/التصدير */
  hideImportExport?: boolean;
  importExportLabel?: string;
  importLabel?: string;
  exportLabel?: string;
  /** فعل الاستيراد الافتراضي */
  onImport?: () => void;
  /** فعل التصدير الافتراضي */
  onExport?: () => void;
  /** بديل زر «الإحصائيات» الثابت */
  statsAction?: React.ReactNode;
  /** إخفاء زر «الإحصائيات» */
  hideStats?: boolean;
  /** نص زر «الإحصائيات» */
  statsLabel?: string;
  /** هل لوحة الإحصائيات مفتوحة؟ (بيقلب لون الزر أحمر زي باقي الصفحات) */
  statsActive?: boolean;
  /** فعل زر «الإحصائيات» الافتراضي */
  onToggleStats?: () => void;
  /** الأدوات (بحث + أزرار) تنزل سطر كامل تحت العنوان — عشان ما تلتفّش */
  actionsOnNewRow?: boolean;
  /** أزرار الترويسة بتدرّج لوني (فاتح ← لون القسم) زي كروت الإحصائيات */
  gradientButtons?: boolean;
}

/**
 * ترويسة القسم الموحّدة — واحدة بس في البرنامج كله.
 * كل الأزرار بنفس الشكل واللون والتأثير (زر ملوّن بلون القسم +
 * مربع أيقونة أبيض + لمعة + رفعة عند الوقوف)، وكل زر مربوط بفعله:
 * بحث ← فلترة ← تحديد ← استيراد/تصدير ← إحصائيات ← إضافة.
 * اللون بييجي من القسم نفسه، فكل قسم بيظهر بلونه تلقائيًا.
 */
export default function SectionHeaderBar({
  title,
  subtitle,
  icon,
  primary,
  primaryHref,
  primaryOnClick,
  searchPlaceholder = 'بحث...',
  color,
  colorLight,
  extraActions,
  titleActions,
  beforeSearch,
  search,
  hideSearch = false,
  filterLabel = 'فلترة',
  hideFilter = false,
  filtersOpen,
  onToggleFilters,
  selectAction,
  hideSelect = true,
  selectLabel = 'تحديد',
  selectionActive = false,
  onToggleSelect,
  importExport,
  hideImportExport = true,
  importExportLabel,
  importLabel,
  exportLabel,
  onImport,
  onExport,
  statsAction,
  hideStats = false,
  statsLabel = 'الإحصائيات',
  statsActive = false,
  onToggleStats,
  actionsOnNewRow = false,
  gradientButtons = false,
}: SectionHeaderBarProps) {
  const headerRef=useHeaderActionsLayout();
  const headerIcon = React.isValidElement(icon)
    ? icon
    : React.createElement(icon as LucideIcon, { className: 'text-white', size: 28 });

  return (
    <>
    <div
      ref={headerRef}
      className="page-header"
      data-header-template="standard"
      data-section-header-bar=""
      data-actions-new-row={actionsOnNewRow || undefined}
    >
      <div className="page-header-identity flex items-center gap-4">
        <PageHeaderChrome
          className="page-header-icon w-12 h-12 dsr-control flex items-center justify-center shadow-sm"
          sc={color}
          scLight={colorLight}
          icon={headerIcon}
        />
        <div className="page-header-copy">
          <h1 className="page-title">{title}</h1>
          {subtitle && <p className="page-subtitle text-sm mt-1">{subtitle}</p>}
        </div>
        <NotificationBell color={color} /> {/* AUTH-BELL: بجانب العنوان في كل صفحات القوائم */}
      </div>

      <div
        className="page-header-actions"
        aria-label="أدوات الصفحة"
      >
        {titleActions && <div className="page-header-view-controls">{titleActions}</div>}
        {beforeSearch}

        {!hideSearch && (
          <div className="page-header-search">
            <Search size={15} />
            <TextField
              bare
              placeholder={searchPlaceholder}
              className="hdr-search-input header-search-input"
              value={search.value}
              onChange={search.onChange}
            />
          </div>
        )}

        {!hideFilter && (
          <HeaderActionButton
            label={filterLabel}
            icon={<Filter size={20} />}
            color={color}
            colorLight={colorLight}
            gradient={gradientButtons}
            gradientIcon={gradientButtons}
            index={0}
            onClick={onToggleFilters}
          />
        )}

        {!hideSelect && (selectAction ?? (
          <HeaderActionButton
            label={selectionActive ? 'إلغاء التحديد' : selectLabel}
            icon={<CheckSquare size={16} />}
            color={color}
            colorLight={colorLight}
            gradient={gradientButtons}
            gradientIcon={gradientButtons}
            index={1}
            active={selectionActive}
            onClick={onToggleSelect}
          />
        ))}

        {!hideImportExport && (importExport ?? (
          <HeaderImportExport
            color={color}
            colorLight={colorLight}
            index={2}
            label={importExportLabel}
            importLabel={importLabel}
            exportLabel={exportLabel}
            onImport={onImport ?? (() => {})}
            onExport={onExport ?? (() => {})}
          />
        ))}

        {!hideStats && (statsAction ?? (
          <HeaderActionButton
            label={statsLabel}
            icon={<BarChart3 size={20} />}
            color={color}
            colorLight={colorLight}
            gradient={gradientButtons}
            gradientIcon={gradientButtons}
            index={3}
            onClick={onToggleStats}
          />
        ))}

        {extraActions}

        {primary && (
          <HeaderActionButton
            label={primary}
            icon={<Plus size={20} />}
            color={color}
            colorLight={colorLight}
            gradient={gradientButtons}
            gradientIcon={gradientButtons}
            index={4}
            href={primaryHref}
            onClick={primaryOnClick}
          />
        )}
      </div>
    </div>
    <div data-header-tabs-slot="" />
    </>
  );
}
