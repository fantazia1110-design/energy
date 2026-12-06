'use client';
import { P } from '../../system/palette';
import { Img } from '@/design/primitives/Image';

/**
 * كارت المورد — المصدر الواحد لشكل المورد في البرنامج.
 *
 * بيستهلكه:
 *   - صفحة الموردين الحقيقية (SuppliersView)
 *   - معرض القوالب /templates في قسم الموردين
 *
 * فأي تعديل هنا بينعكس في الاتنين في نفس الوقت.
 */

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertTriangle, CheckCircle, DollarSign, Edit, Eye, Package, Trash2 } from 'lucide-react';
import { MoneyAmount as MoneyAmount } from '@/design/primitives/Text';
import { Button } from '@/design/primitives/Button';
import { formatDigits, formatNumber } from '@/lib/number-format';

export interface Supplier {
  id: string;
  code: string;
  name: string;
  contactPerson: string;
  phone: string;
  email?: string;
  address: string;
  notes?: string;
  emoji: string;
  image: string;
  supplierType: 'raw_materials' | 'products';
  materialsCount: number;
  totalMaterialsValue: number;
  balance: number;
  isActive: boolean;
}

export const SUPPLIER_ICONS = ['🏭', '🧪', '🧴', '📦', '⚗️', '🔬', '🧫', '💊'];

/** اسم شبكة الكروت — واحد للصفحة الحقيقية وواحد للمعرض */
export const SUPPLIER_GRID = 'sup-grid';

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? { r: parseInt(result[1], 16), g: parseInt(result[2], 16), b: parseInt(result[3], 16) }
    : { r: 0, g: 0, b: 0 };
}

const fmtDigits = (v: string | number) => formatDigits(String(v));
const fmtNumber = (v: number, digits = 0) => formatNumber(Number(v ?? 0), digits);

/** صندوق إحصائية صغير جوه الكارت */
export function CardStat({
  value,
  label,
  icon,
  tone,
}: {
  value: React.ReactNode;
  icon?: React.ReactNode;
  label: string;
  tone: string;
}) {
  const rgb = hexToRgb(tone);
  /* لو اتمرّر React.ReactNode (زي MoneyAmount) نعرضه زي ما هو —
     القالب هو اللي بيتولى الرقم والشارة. ولو نص عادي نفصله. */
  const isNode = React.isValidElement(value);
  const parts = isNode ? ['', ''] : String(value).split(' ');
  const amount = isNode ? null : (parts[0] ?? String(value));
  const unit = isNode ? null : parts.slice(1).join(' ');
  return (
    <div
      className="sup-stat"
      style={
        {
          '--stat-t': tone,
          '--stat-rgb': `${rgb.r}, ${rgb.g}, ${rgb.b}`,
          /* شارة العملة تاخد لون الـstat نفسه — المستحقات أحمر،
             قيمة المواد لون القسم. عشان كده CurrencyBadge بيرث --sc. */
          '--sc': tone,
        } as React.CSSProperties
      }
    >
      <span className="sup-stat-head">
        {icon ? <span className="sup-stat-icon">{icon}</span> : null}
        <span className="sup-stat-label">{label}</span>
      </span>
      <span suppressHydrationWarning className="sup-stat-amount">
        {isNode ? value : <>{amount}{unit && <span className="sup-stat-unit">{unit}</span>}</>}
      </span>
    </div>
  );
}

export function SupplierCard({
  supplier,
  index,
  base,
  onDelete,
  selected,
  onToggle,
  selectionMode,
  sectionColor,
  sectionColorLight,
  preview,
  onOpen,
}: {
  supplier: Supplier;
  index: number;
  /** مسار القسم — بيتجاهل في وضع المعاينة */
  base?: string;
  onDelete?: (s: Supplier) => void;
  selected?: boolean;
  onToggle?: (s: Supplier) => void;
  selectionMode?: boolean;
  sectionColor: string;
  sectionColorLight?: string;
  /** في معرض القوالب: معاينة بدون تنقّل */
  preview?: boolean;
  /** وجوده يعني «عرض» يفتح النافذة الموحّدة بدل صفحة جديدة */
  onOpen?: () => void;
}) {
  const icon = SUPPLIER_ICONS[index % SUPPLIER_ICONS.length];
  const sc = sectionColor;
  /* درجة أفتح من لون القسم نفسه — بن tint مش بلون الوحدة الفاتح.
     light للموردين (P['faf8f4']) قريب من الأبيض، واستخدامه مباشرة
     كـ stop في التدرّج كان بيطلع شريط أبيض ضخم في نص الهيدر. */
  const tint = (pct: number) => `color-mix(in srgb, ${sc} ${pct}%, var(--p-ffffff))`;
  const router = useRouter();
  const href = base ? `${base}/suppliers/${supplier.id}` : '#';
  const cardVars = {
    '--sup-idle-shadow': '0 var(--p-px-2) var(--p-px-8) -2px var(--p-rgba-0-0-0-1), inset 0 var(--p-px-1) 0 var(--p-rgba-255-255-255-6)',
    '--sup-hover-shadow': `0 var(--p-px-32) var(--p-px-64) -18px ${sc}44, 0 0 0 var(--p-px-1) ${sc}22`,
    '--sup-selected-shadow': `0 var(--p-px-24) var(--p-px-50) -16px ${sc}55, 0 0 0 var(--p-px-2) ${sc}33`,
    '--sup-idle-border': supplier.isActive
      ? `var(--p-px-2) solid color-mix(in srgb, ${sc} 38%, var(--p-ffffff))`
      : 'var(--p-px-2) solid var(--p-f8a5a5)',
    '--sup-hover-border': `var(--p-px-2-5) solid ${sc}88`,
    '--sup-selected-border': `var(--p-px-2-5) solid ${sc}`,
  } as React.CSSProperties;

  return (
    <div
      className="bravo-sup-card sup-card animate-slide-up"
      data-selected={selected ? 'true' : 'false'}
      style={{
        animationDelay: `${0.05 + index * 0.06}s`,
        animationFillMode: 'backwards' as const,
        position: 'relative',
        overflow: 'hidden',
        borderRadius: 24,
        cursor: 'pointer',
        background: `linear-gradient(180deg,
          color-mix(in srgb, ${sc} 16%, var(--suc-white)) 0%,
          color-mix(in srgb, ${sc} 6%, var(--suc-white)) 100%)`,
        ...cardVars,
      } as React.CSSProperties}
      onClick={() => {
        if (onOpen) onOpen();
        else if (!preview && base) router.push(href);
      }}
    >

      {/* الهيدر — لونه ثابت، ما بيتغيّرش بالوقوف */}
      <div
        className="sup-card-header"
        style={{
          background: supplier.isActive
            ? `linear-gradient(135deg, ${sc} 0%, ${tint(64)} 100%)`
            : 'linear-gradient(135deg, var(--suc-red-600) 0%, var(--suc-red-700) 50%, var(--suc-red-800) 100%)',
          position: 'relative',
          overflow: 'hidden',
          padding: 'var(--rem-1-25)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'stretch',
          gap: 'var(--rem-0-85)',
        }}
      >
        <div
          className="si-supplier-card-1"
        />
        <div
          className="si-supplier-card-2"
        />

        <div
          onClick={(e) => {
            e.stopPropagation();
            if (selectionMode) onToggle?.(supplier);
          }}
          title="تحديد للحذف الجماعي"
          style={{
            position: 'absolute',
            top: 'var(--rem-0-6)',
            left: 'var(--rem-0-6)',
            zIndex: 3,
            width: 'var(--px-30)',
            height: 'var(--px-30)',
            borderRadius: 'var(--px-9)',
            background: selected ? 'var(--suc-white)' : 'var(--suc-white-22)',
            border: `var(--px-2) solid ${selected ? sc : 'var(--suc-white-45)'}`,
            display: selectionMode ? 'flex' : 'none',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            backdropFilter: 'blur(var(--px-4))',
            boxShadow: selected ? '0 var(--px-2) var(--px-8) var(--suc-black-25)' : 'none',
            color: selected ? sc : 'var(--suc-white)',
            fontWeight: 900,
            fontSize: 'var(--rem-1)',
            lineHeight: 1,
          }}
        >
          {selected ? '✓' : ''}
        </div>

        <div className="si-supplier-card-3">
          <div
            className="si-supplier-card-4 bravo-sup-card-visual"
          >
            {supplier.image ? (
              <Img
                src={supplier.image}
                alt=""
                className="si-supplier-card-5"
              />
            ) : supplier.emoji ? (
              <span>{supplier.emoji}</span>
            ) : (
              icon
            )}
          </div>

          <div className="si-supplier-card-6">
            <p
              className="si-supplier-card-7"
            >
              {supplier.name}
            </p>
            <p
              className="si-supplier-card-8"
            >
              {fmtDigits(supplier.code)}
            </p>
          </div>
        </div>

        <div className="sup-pills">
          <span
            className="sup-pill"
            data-tone="solid"
            style={{ ['--pill-c' as string]: supplier.isActive ? 'var(--suc-green-600)' : 'var(--suc-red-600)' }}
          >
            <CheckCircle size={12} />
            {supplier.isActive ? 'نشط' : 'غير نشط'}
          </span>
          <span
            className="sup-pill"
            data-tone="solid"
            style={{
              ['--pill-c' as string]: supplier.supplierType === 'products' ? 'var(--suc-purple-600)' : 'var(--suc-blue-600)',
            }}
          >
            {supplier.supplierType === 'products' ? 'منتجات' : 'مواد خام'}
          </span>
          <span className="sup-pill" data-tone="solid" style={{ ['--pill-c' as string]: 'var(--suc-slate-700)' }}>
            <Package size={12} />
            {fmtNumber(supplier.materialsCount, 0)} مواد
          </span>
        </div>
      </div>

      {/* ── BODY: Stats Boxes ── */}
      <div className="si-supplier-card-9">
        <div className="sup-stat-list">
          <CardStat
            icon={<DollarSign size={18} />}
            label="قيمة المواد"
            value={<><MoneyAmount value={supplier.totalMaterialsValue} /></>}
            tone={sc}
          />
          <CardStat
            icon={<AlertTriangle size={18} />}
            label="المستحقات"
            value={<><MoneyAmount value={supplier.balance} /></>}
            tone={P['dc2626']}
          />
        </div>
      </div>

      {/* ── ACTIONS FOOTER ── */}
      <div
        className="si-supplier-card-10"
      >
        {preview ? (
          <>
            <span className="rm-action-btn" style={{ background: 'var(--suc-blue-600)', ['--btn-c' as string]: 'var(--suc-blue-600)' } as React.CSSProperties} title="عرض">
              <Eye size={14} />
              <span>عرض</span>
            </span>
            <span className="rm-action-btn" style={{ background: 'var(--suc-amber-600)', ['--btn-c' as string]: 'var(--suc-amber-600)' } as React.CSSProperties} title="تعديل">
              <Edit size={14} />
              <span>تعديل</span>
            </span>
            <span className="rm-action-btn" style={{ background: 'var(--suc-red-600)', ['--btn-c' as string]: 'var(--suc-red-600)' } as React.CSSProperties} title="حذف">
              <Trash2 size={14} />
              <span>حذف</span>
            </span>
          </>
        ) : (
          <>
            <Link href={`${href}`} onClick={(e) => { e.stopPropagation(); if (onOpen) { e.preventDefault(); onOpen(); } }} className="rm-action-btn" style={{ background: 'var(--suc-blue-600)', ['--btn-c' as string]: 'var(--suc-blue-600)' }} title="عرض">
              <Eye size={14} />
              <span>عرض</span>
            </Link>
            <Link href={`${href}/edit`} onClick={(e) => e.stopPropagation()} className="rm-action-btn" style={{ background: 'var(--suc-amber-600)', ['--btn-c' as string]: 'var(--suc-amber-600)' }} title="تعديل">
              <Edit size={14} />
              <span>تعديل</span>
            </Link>
            <Button
              bare
              className="rm-action-btn"
              style={{ background: 'var(--suc-red-600)', ['--btn-c' as string]: 'var(--suc-red-600)' }}
              title="حذف"
              onClick={(e) => {
                e.stopPropagation();
                onDelete?.(supplier);
              }}
            >
              <Trash2 size={14} />
              <span>حذف</span>
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

/** بيانات معاينة للمعرض */
export const PREVIEW_SUPPLIERS: Supplier[] = [
  { id: '1', code: 'SUP-001', name: 'شركة الكيماويات المصرية', contactPerson: 'أحمد محمود', phone: '01012345678', email: 'info@egychem.com', address: 'القاهرة - المنطقة الصناعية', emoji: '🏭', image: '', supplierType: 'raw_materials', materialsCount: 45, totalMaterialsValue: 125000, balance: 25000, isActive: true },
  { id: '2', code: 'SUP-002', name: 'مصنع الزيوت النباتية', contactPerson: 'محمد علي', phone: '01123456789', email: 'sales@oils.com', address: 'الإسكندرية - برج العرب', emoji: '🛢️', image: '', supplierType: 'raw_materials', materialsCount: 18, totalMaterialsValue: 45000, balance: 0, isActive: true },
  { id: '3', code: 'SUP-003', name: 'شركة العطور الشرقية', contactPerson: 'خالد سعيد', phone: '01234567890', email: 'info@oriental-perfumes.com', address: 'الجيزة - 6 أكتوبر', emoji: '🌸', image: '', supplierType: 'products', materialsCount: 32, totalMaterialsValue: 89000, balance: 15000, isActive: true },
];