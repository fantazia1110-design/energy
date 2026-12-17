'use client';
import { detailSurface } from '@/lib/detail-surface';

import { StatusBadge as StatusBadge } from '@/design/primitives/Badge';
import Link from 'next/link';
import React from 'react';
import { ChevronLeft, Plus, type LucideIcon } from 'lucide-react';
import { TR } from '@/design/primitives/Table';
import { FormCard } from '@/design/primitives/Card';

/* لون الإجراء السريع = لون القسم فقط (مفيش لون لكل إجراء). */
export function QuickActionLink({ action, index, sectionColor }: { action: { label: string; href: string; icon: React.ReactNode }; index: number; sectionColor: string; }) {
  const sc = sectionColor || 'var(--sc)';
  return (
    <Link href={action.href}
      className="bravo-quick-action group relative flex flex-col items-center justify-center overflow-hidden animate-slide-up spp-auto-1"
      style={{
        ['--spp-dyn-1' as string]: `${0.6 + index * 0.1}s`,
        ['--qa-color' as string]: sc,
        ['--qa-color-light' as string]: `color-mix(in srgb, ${sc} 78%, var(--ds-color-white))`,
        ['--qa-idle-shadow' as string]: `0 var(--px-4) var(--px-14) -4px color-mix(in srgb, ${sc} 28%, transparent)`,
        ['--qa-hover-shadow' as string]: `0 0 var(--px-18) -4px color-mix(in srgb, ${sc} 45%, transparent), 0 var(--px-14) var(--px-28) -6px color-mix(in srgb, ${sc} 35%, transparent)`,
      }}>
      <div className="bravo-quick-action-icon">{action.icon}</div>
      <span className="bravo-quick-action-label">{action.label}</span>
    </Link>
  );
}
export function SectionLink({ label, color, href, onClick }: { label: string; color: string; href?: string; onClick?: () => void }) {
  const style = { ['--sl-color' as string]: color } as React.CSSProperties;
  const content = <>{label}<ChevronLeft size={16} /></>;
  return href
    ? <Link href={href} className="bravo-section-link" style={style}>{content}</Link>
    : <div className="bravo-section-link" style={style} onClick={onClick}>{content}</div>;
}
export function AddButton({ label, color, colorLight, href }: { label: string; color: string; colorLight: string; href?: string; }) {
  const style = {
    ['--ab-color' as string]: color,
    ['--ab-hover-bg' as string]: `linear-gradient(135deg, ${colorLight}, ${color})`,
    ['--ab-idle-shadow' as string]: `0 4px 12px -2px color-mix(in srgb, ${color} 27%, transparent)`,
    ['--ab-hover-shadow' as string]: `0 8px 16px -4px color-mix(in srgb, ${color} 40%, transparent)`,
  } as React.CSSProperties;
  const content = (
    <>
      <span className="bravo-add-btn-icon"><Plus size={16} /></span>
      <span className="bravo-add-btn-label">{label}</span>
    </>
  );
  return href
    ? <Link href={href} className="bravo-add-btn" style={style}>{content}</Link>
    : <div className="bravo-add-btn" style={style}>{content}</div>;
}
/**
 * كارت الجدول الموحّد في صفحات الأقسام: ترويسة فورم واحدة (أيقونة + عنوان +
 * إجراءات) وجسم بتباعد موحّد وجدول قابل للتمرير. يحل محل الكارت القديم
 * `.card > .card-header + .card-body.p-0` في كل تبويبات الأقسام.
 */
export function SectionTableCard({
  title, subtitle, icon: Icon, actions, sectionId, color, children,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon: LucideIcon;
  actions?: React.ReactNode;
  sectionId: string;
  color: string;
  children: React.ReactNode;
}) {
  return (
    <div className="form-tinted" data-section={sectionId} style={{ ['--sc' as string]: color } as React.CSSProperties}>
      <FormCard title={title} subtitle={subtitle} icon={Icon} actions={actions}>
        <div className="space-y-5">
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="جدول قابل للتمرير أفقياً">{children}</div>
        </div>
      </FormCard>
    </div>
  );
}
export function ListItem({ name, subtitle, badge, emoji, color, value }: { name: string; subtitle?: React.ReactNode; badge?: string; emoji?: React.ReactNode; color: string; value?: React.ReactNode; }) {
  return (
    <div
      className="bravo-list-item"
      style={{
        ['--li-color' as string]: color,
        ['--li-border' as string]: `color-mix(in srgb, ${color} 8%, transparent)`,
        ['--li-color-soft' as string]: `color-mix(in srgb, ${color} 8%, transparent)`,
        ['--li-hover-bg' as string]: `linear-gradient(to left, color-mix(in srgb, ${color} 4%, transparent), transparent)`,
        ['--li-hover-shadow' as string]: `-4px 0 0 0 ${color}, 0 4px 12px -2px color-mix(in srgb, ${color} 13%, transparent)`,
        ['--li-visual-idle-bg' as string]: `linear-gradient(135deg, color-mix(in srgb, ${color} 8%, transparent), color-mix(in srgb, ${color} 3%, transparent))`,
        ['--li-visual-hover-bg' as string]: `linear-gradient(135deg, ${color}, color-mix(in srgb, ${color} 87%, black))`,
        ['--li-visual-hover-shadow' as string]: `0 6px 18px -4px color-mix(in srgb, ${color} 33%, transparent)`,
      } as React.CSSProperties}
    >
      {emoji && (
        <div className="bravo-list-item-visual">
          {emoji}
        </div>
      )}
      <div className="bravo-list-item-body">
        <h2 className="bravo-list-item-title truncate">{name}</h2>
        {subtitle && <p className="bravo-list-item-subtitle">{subtitle}</p>}
      </div>
      {value && <span className="bravo-list-item-value">{value}</span>}
      {badge && <StatusBadge status={badge} />}
    </div>
  );
}
export function TableRowWithHover({ children, color, onOpen }: { children: React.ReactNode; color: string; onOpen?: () => void }) { return (<TR {...(onOpen ? detailSurface(onOpen) : {})} className="bravo-hover-row" style={{ ['--hr-border' as string]: `color-mix(in srgb, ${color} 7%, transparent)` } as React.CSSProperties}>{children}</TR>); }
export function ProgressBar({ progress, color, colorLight }: { progress: number; color: string; colorLight: string }) {
  return (
    <div className="bravo-progress" style={{ ['--pg-color' as string]: color, ['--pg-light' as string]: colorLight, ['--pg-value' as string]: `${progress}%` } as React.CSSProperties}>
      <div className="bravo-progress-track"><div className="bravo-progress-fill" /></div>
      <span className="bravo-progress-label">{progress}%</span>
    </div>
  );
}

interface SaleItem { id: string; invoiceNumber: string; customer: string; products: { name: string; quantity: number; price: number }[]; total: number; paid: number; status: string; date: string; }
interface InvoiceItem { id: string; number: string; customer: string; total: number; paid: number; remaining: number; status: string; date: string; dueDate?: string; }
interface CustomerItem { id: string; name: string; phone: string; email: string; totalOrders: number; totalSpent: number; lastOrderDate?: string; status: string; }
export interface DebtItem { id: string; type: 'customer' | 'supplier' | string; name: string; amount: number; dueDate: string; status: string; phone?: string; }
export interface ExpenseItem { id: string; category: string; description: string; amount: number; date: string; method: string; status: string; }
export interface LabItem { id: string; name: string; category: string; status: string; progress: number; ingredients: number; result?: string; date: string; }
export interface AcademyCourse { id: string; title: string; instructor: string; duration: string; level: string; progress: number; enrolled: number; status: string; }
export interface BookItem { id: string; title: string; author: string; category: string; pages: number; rating: number; status: string; }

export interface SectionPageProps {
  section: { id: string; name: string; description: string; image: string; color: string; colorLight: string; icon: React.ReactNode; };
  rawMaterials: { id?: string; name: string; code?: string; scientificName?: string; stock: number | null; unit: string; min: number | null; status: string; price?: number | null; reserved?: number | null; available?: number | null }[];
  formulas: { id?: string; name: string; status: string; ingredients: number | null; category: string }[];
  products: { id?: string; name: string; price: number | null; stock: number | null; category: string; isLow?: boolean | null; minStock?: number | null }[];
  suppliers: { id?: string; name: string; material: string; phone: string; materialsCount?: number | null; balance?: number | null }[];
  recentProduction: { id?: string; batch: string; product: string; qty: string | null; status: string; progress: number | null }[];
  totals: { rawMaterials: number; formulas: number; products: number; suppliers: number; production: number };
  sales?: SaleItem[]; invoices?: InvoiceItem[]; customers?: CustomerItem[];
  debts?: DebtItem[]; expenses?: ExpenseItem[]; labExperiments?: LabItem[]; academyCourses?: AcademyCourse[]; books?: BookItem[];
  formulaEmojis?: Record<string, string>;
}
