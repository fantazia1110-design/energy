'use client';

/**
 * أعمدة الجدول المشتركة — مصدر واحد لكل الصفحات اللي فيها صور.
 *
 * كل الـ views اللي ليها وضع جدول بتستخدم نفس عمود الصورة ونفس عمود الإجراءات،
 * فأي تعديل في الشكل (حجم الصورة، أزرار الإجراءات، الألوان) بيحصل هنا مرة واحدة
 * عبر كلاسات .view-col-* في packaging.css.
 *
 * بيستخدمه: PackagingView / SuppliersView / FormulasView /
 *           ProductsView / PricingDraftsView
 */
import React from 'react';
import TableAction from './TableAction';
import { Img } from '@/design/primitives/Image';

export function imageColumn<T>(options: {
  src: (item: T) => string | undefined;
  alt: (item: T) => string;
  /** رمز العنوان اللي بيظهر في وضع الشبكة — بنستخدمه في الجدول لما مفيش صورة */
  emoji?: (item: T) => string | undefined;
  fallback: React.ReactNode;
}) {
  return {
    key: 'image',
    header: 'الصورة',
    render: (item: T) => {
      const image = options.src(item);
      if (image) {
        return <Img src={image} alt={options.alt(item)} className="si-pkgv-13 dsr-chip object-cover" />;
      }
      const emoji = options.emoji?.(item);
      return (
        <span className={emoji ? 'view-col-thumb view-col-emoji' : 'view-col-thumb'}>
          {emoji || options.fallback}
        </span>
      );
    },
  };
}

export type ViewActionKind = 'view' | 'edit' | 'open';

export interface ViewActionLink {
  /** يمكن تركه فارغاً عند استخدام onClick (نافذة تفاصيل بدل صفحة جديدة). */
  href?: string;
  label: string;
  icon: React.ReactNode;
  kind: ViewActionKind;
  /** إجراء موحّد بدل التنقّل — نفس زر الإجراء وشكله المركزي. */
  onClick?: () => void;
}

export function actionsColumn<T>(links: (item: T) => ViewActionLink[]) {
  return {
    key: 'actions',
    header: 'إجراءات',
    className: 'rm-col-actions',
    render: (item: T) => (
      <div className="table-actions">
        {links(item).filter(link => link.kind !== 'view').map(link => (
          <TableAction key={link.label} label={link.label} icon={link.icon} href={link.href} onClick={link.onClick} kind={link.kind === 'edit' ? 'edit' : 'info'} />
        ))}
      </div>
    ),
  };
}
