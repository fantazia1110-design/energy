'use client';
import { Img } from '@/design/primitives/Image';

/**
 * كارت المنتج — بنفس هوية الموردين والتركيبات.
 *
 * بيجمع أحسن ما فيهم:
 *   - هيدر علوي بلون القسم مع بيل القسم + عدد أصنافه + شارة الحالة (زي التركيبات)
 *   - منطقة صورة بيضاء + منتج عائم 3D بظل واقعي (زي التركيبات)
 *   - صناديق إحصائية ملوّنة جوه الكارت (زي الموردين): سعر + مخزون
 *   - بلوك اسم ملوّن + أزرار عرض/تعديل كبيرة (زي التركيبات)
 *
 * وفوق كل ده: 14 تصميم مختلف تماماً تختار منها من صفحة المنتجات
 * (التصميم الحالي = 1، وكل رقم بيغيّر شكل الكارت بالكامل).
 */

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertTriangle, CheckSquare, DollarSign, Edit, Eye, Square } from 'lucide-react';
import { Button } from '@/design/primitives/Button';
import { MoneyAmount as MoneyAmount } from '@/design/primitives/Text';
import { StatusBadge as StatusBadge } from '@/design/primitives/Badge';
import { CardStat } from './SupplierCard';
import Stable from '@/design/primitives/StableSpan';
import { formatNumber } from '@/lib/utils';

import { categoryColorFor, type ProductData, type CardCtx } from './ProductCard.parts';
import { Table, TBody, TR, TD } from '@/design/primitives/Table';
export { PRODUCT_GRID, PRODUCT_DESIGNS, DESIGN_STORAGE_KEY, loadProductDesign, saveProductDesign } from './ProductCard.parts';
export type { ProductData, ProductDesignId } from './ProductCard.parts';

export function ProductCard({
  product,
  index,
  base,
  selectionMode,
  selected,
  onToggle,
  catCount,
  design = 1,
  onOpen,
}: {
  product: ProductData;
  index: number;
  base: string;
  selectionMode?: boolean;
  selected?: boolean;
  onToggle?: (id: string) => void;
  catCount?: number;
  design?: number;
  /** وجوده يعني «عرض» يفتح النافذة الموحّدة بدل صفحة جديدة */
  onOpen?: () => void;
}) {
  const col = categoryColorFor(product.category);
  const sc = col.c;
  const scl = col.cl;
  const router = useRouter();
  const href = `${base}/products/${product.id}`;
  const open = () => { if (onOpen) onOpen(); else router.push(href); };
  const viewLinkProps = {
    onClick: (e: React.MouseEvent) => {
      e.stopPropagation();
      if (onOpen) { e.preventDefault(); onOpen(); }
    },
  };

  const current = parseFloat(product.currentQuantity) || 0;
  const min = parseFloat(product.minStock) || 0;
  const stockStatus = current <= 0 ? 'out_of_stock' : current <= min ? 'low_stock' : 'available';
  const retailNum = parseFloat(product.retailPrice) || 0;

  const ctx: CardCtx = { product, current, min, stockStatus, retailNum, sc, scl, catCount: catCount ?? 0, href };

  const shell = (inner: React.ReactNode, extraStyle?: React.CSSProperties, extraClass?: string) => (
    <div
      className={`bravo-pc-card sup-card animate-slide-up ${extraClass ?? ''} pc-auto-1`}
      data-selected={selected ? 'true' : undefined}
      data-stock={stockStatus}
      
      onClick={open}
     style={{ ['--pc-sc' as string]: sc, ['--pc-scl' as string]: scl, ['--pc-glow-color' as string]: `${sc}22`, ['--pc-dyn-1' as string]: `${0.05 + index * 0.06}s`, ...(extraStyle ?? {}) }}>
      <div aria-hidden="true"   className="pc-auto-2" />
      {selectionMode && (
        <div
          role="button"
          onClick={(e) => { e.stopPropagation(); onToggle?.(product.id); }}
          
         className="pc-auto-3" style={{ ['--pc-dyn-2' as string]: selected ? sc : 'var(--pc-slate-900-55)', ['--pc-dyn-3' as string]: `var(--px-2) solid ${selected ? 'var(--pc-white)' : 'var(--pc-white-70)'}`, ['--pc-dyn-4' as string]: selected ? `0 var(--px-4) var(--px-12) ${sc}66` : '0 var(--px-2) var(--px-8) var(--pc-black-30)' }}>
          {selected ? <CheckSquare size={18} /> : <Square size={18} />}
        </div>
      )}
      {inner}
    </div>
  );

  const emojiEl = (size = 'var(--p-rem-5)') => (
    product.image
      ? <Img src={product.image} alt={product.name} draggable={false}   className="pc-auto-4" />
      : <div  className="pc-auto-5" style={{ ['--pc-dyn-5' as string]: size }}>{product.emoji || '📦'}</div>
  );

  const cardStyle = {
    background: `linear-gradient(180deg, color-mix(in srgb, ${sc} 16%, var(--pc-white)) 0%, color-mix(in srgb, ${sc} 6%, var(--pc-white)) 100%)`,
    '--pc-idle-border': 'var(--p-px-1-5) solid var(--pc-line-soft)',
    '--pc-hover-border': `var(--p-px-2) solid ${sc}55`,
    '--pc-selected-border': `var(--p-px-2-5) solid ${sc}`,
    '--pc-idle-shadow': '0 var(--p-px-8) var(--p-px-24) -14px var(--pc-black-10), inset 0 var(--p-px-1) 0 var(--pc-white-60)',
    '--pc-hover-shadow': `0 var(--p-px-32) var(--p-px-64) -18px ${sc}44, 0 0 0 var(--p-px-1) ${sc}22, inset 0 var(--p-px-1) 0 var(--pc-white-80)`,
    '--pc-selected-shadow': `0 var(--p-px-24) var(--p-px-50) -16px ${sc}55, 0 0 0 var(--p-px-2) ${sc}33`,
  } as React.CSSProperties;

  const btn = (h: string, label: string, icon: React.ReactNode, bg: string, tone: string, onClick?: () => void) => {
    const cls = 'rm-action-btn pc-auto-6';
    const style = { ['--pc-dyn-6' as string]: bg, ['--btn-c' as string]: tone } as React.CSSProperties;
    if (onClick) {
      return (
        <Button bare type="button" className={cls} onClick={(e) => { e.stopPropagation(); onClick(); }} style={style}>
          {icon}
          <span className="pc-auto-7">{label}</span>
        </Button>
      );
    }
    return (
      <Link href={h} className={cls} onClick={(e) => e.stopPropagation()} style={style}>
        {icon}
        <span className="pc-auto-7">{label}</span>
      </Link>
    );
  };

  const btnRow = (
    <div  className="pc-auto-8">
      {btn(href, 'عرض', <Eye size={19} />, `linear-gradient(145deg, var(--pc-blue-550), var(--pc-blue-600))`, 'var(--pc-blue-600)', onOpen ? open : undefined)}
      {btn(`${href}/edit`, 'تعديل', <Edit size={19} />, `linear-gradient(145deg, var(--pc-violet-500), var(--pc-violet-600))`, 'var(--pc-violet-600)')}
    </div>
  );

  const animFloat = 'animate-product-float';

  /* ═══════════════════ تصميم ١: التركيبات الفاخرة (التصميم الحالي) ═══════════════════ */
  const design1 = (
    <>
      {/* الهيدر العلوي */}
      <div  className="pc-auto-9">
        <div  className="pc-auto-10">
          <span className="bravo-badge pc-auto-11" >
            {product.category}
            <span className="dsr-pill px-2.5 py-0.5 font-black pc-auto-12" >
              <Stable>{formatNumber(catCount ?? 0)}</Stable>
            </span>
          </span>
          <StatusBadge status={stockStatus} />
        </div>
      </div>

      {/* منطقة الصورة */}
      <div  className="pc-auto-13">
        <div className="bravo-pc-ground pc-auto-14"   />
        <div className={`${animFloat} bravo-pc-product pc-auto-15`} >
          {emojiEl()}
        </div>
        <div className="bravo-pc-ground-glow pc-auto-16"   />
        <div className="bravo-pc-reflection pc-auto-17"   />
        <div className="bravo-pc-reflection-inner pc-auto-18"   />
      </div>

      {/* إحصائيات */}
      <div  className="pc-auto-19">
        <div className="sup-stat-list">
          <CardStat icon={<DollarSign size={18} />} label="سعر البيع" value={<><MoneyAmount value={retailNum} /></>} tone={sc} />
          <CardStat icon={<AlertTriangle size={18} />} label="المخزون" value={formatNumber(current)} tone="var(--pc-stock-c-strong)" />
        </div>
      </div>

      {/* الاسم + الأزرار */}
      <div  className="pc-auto-20">
        <div  className="pc-auto-21">
          <h4  className="pc-auto-22">{product.name}</h4>
          {(product.packageSize || product.packageUnit || product.formula) && (
            <p  className="pc-auto-23">
              {product.packageSize ? <Stable>{formatNumber(parseFloat(product.packageSize) || 0)}</Stable> : null}
              {product.packageUnit ? ` ${product.packageUnit}` : null}
              {product.formula ? ` — ${product.formula}` : null}
            </p>
          )}
          <div   className="pc-auto-24" />
          <div className="sup-pills pc-auto-25" >
            <span className="sup-pill pc-auto-26" data-tone="solid"  style={{ ['--pill-c' as string]: 'var(--pc-slate-700)', ['--pc-dyn-7' as string]: 'var(--font-mono)' }}>{product.sku || product.code}</span>
          </div>
          {btnRow}
        </div>
      </div>

      {/* حافة سفلية */}
      <div  className="pc-auto-27">
        <div   className="pc-auto-28" /><div   className="pc-auto-28" />
      </div>
    </>
  );

  const STOCK_META: Record<string, { color: string; label: string }> = {
    available: { color: 'var(--pc-green-600)', label: 'متوفر' },
    low_stock: { color: 'var(--pc-amber-600)', label: 'مخزون منخفض' },
    out_of_stock: { color: 'var(--pc-red-600)', label: 'غير متوفر' },
  };
  const stockPill = STOCK_META[stockStatus] ?? STOCK_META.out_of_stock;
  const design2 = (
    <>
      {/* الهيدر: حامل دائري + الاسم والكود مُوسّطين عمودياً — شارات من غير مربع وراها،
          وشارتي «ن منتج» و«حجم العلبة» اتشالوا */}
      <div  className="pc-auto-29">
        <div   className="pc-auto-30" />
        <div   className="pc-auto-31" />
        {/* صف الأيقونة والاسم */}
        <div  className="pc-auto-32">
          {/* حامل دائري — مفيش مربع ورا الأيقونة */}
          <div className="bravo-pc-icon pc-auto-33" >
            {emojiEl('var(--p-rem-2-6)')}
          </div>
          <div  className="pc-auto-34">
            {/* أهم حاجة: اسم المنتج بيظهر بالكامل — مفيش قصّ */}
            <p  className="pc-auto-35">{product.name}</p>
            <p  className="pc-auto-36" style={{ ['--pc-dyn-7' as string]: 'var(--font-mono)' }}>{product.sku || product.code}</p>
            {product.barcode ? (
              <p  dir="ltr" className="pc-auto-37" style={{ ['--pc-dyn-7' as string]: 'var(--font-mono)' }}>{product.barcode}</p>
            ) : null}
          </div>
        </div>
        {/* الشارات: كل شارة وحدها — مفيش مربع ورا شارة، ومفيش شارتي العدد والحجم */}
        <div className="sup-pills pc-auto-38" >
          <span className="sup-pill" data-tone="solid" style={{ ['--pill-c' as string]: stockPill.color }}>
            {stockPill.label}
          </span>
          <span className="sup-pill" data-tone="solid" style={{ ['--pill-c' as string]: 'var(--pc-slate-700)' }}>
            {product.category}
          </span>
          {product.productType ? (
            <span className="sup-pill" data-tone="solid" style={{ ['--pill-c' as string]: product.productType === 'manufactured' ? 'var(--pc-violet-600)' : 'var(--pc-cyan-600)' }}>
              {product.productType === 'manufactured' ? 'مُنتج تصنيع' : 'مشتري'}
            </span>
          ) : null}
        </div>
      </div>
      {/* الإحصائيات */}
      <div  className="pc-auto-39">
        <div className="sup-stat-list">
          <CardStat icon={<DollarSign size={18} />} label="سعر البيع" value={<><MoneyAmount value={retailNum} /></>} tone={sc} />
          <CardStat icon={<AlertTriangle size={18} />} label="المخزون" value={formatNumber(current)} tone="var(--pc-stock-c-strong)" />
        </div>
      </div>
      {/* الأزرار */}
      <div  className="pc-auto-40">
        <Link href={href} {...viewLinkProps} className="rm-action-btn pc-auto-41"  style={{ ['--btn-c' as string]: 'var(--sc)' }}><Eye size={14} /><span>عرض</span></Link>
        <Link href={`${href}/edit`} onClick={(e) => e.stopPropagation()} className="rm-action-btn pc-auto-42"  style={{ ['--btn-c' as string]: 'var(--text-secondary)' }}><Edit size={14} /><span>تعديل</span></Link>
      </div>
    </>
  );

  /* === Design 3: Simple Clean === */
  const design3 = (
    <div  className="pc-auto-43">
      <span className="sup-pill pc-auto-44" data-tone="solid"  style={{ ['--pill-c' as string]: stockPill.color }}>{product.category}</span>
      <div className="bravo-pc-emoji pc-auto-45" >{emojiEl('var(--p-rem-3-5)')}</div>
      <h4  className="pc-auto-46">{product.name}</h4>
      <p  className="pc-auto-47" style={{ ['--pc-dyn-7' as string]: 'var(--font-mono)' }}>{product.sku || product.code}</p>
      <div  className="pc-auto-48">
        <span  className="pc-auto-49"><MoneyAmount value={retailNum} /></span>
        <StatusBadge status={stockStatus} />
      </div>
      <p  className="pc-auto-50">
        المخزون: <span  className="pc-auto-51">{formatNumber(current)}</span>
        {(product.packageSize || product.packageUnit) && <> — {product.packageSize ? formatNumber(parseFloat(product.packageSize) || 0) : ''} {product.packageUnit}</>}
      </p>
      <div  className="pc-auto-52">
        <Link href={href} {...viewLinkProps} className="rm-action-btn pc-auto-53"  style={{ ['--btn-c' as string]: 'var(--sc)' }}><Eye size={14} /><span>عرض</span></Link>
        <Link href={`${href}/edit`} onClick={(e) => e.stopPropagation()} className="rm-action-btn pc-auto-54"  style={{ ['--btn-c' as string]: 'var(--text-secondary)' }}><Edit size={14} /><span>تعديل</span></Link>
      </div>
    </div>
  );

  /* ═══════════════════ تصميم ٤: الليلي الفاخر ═══════════════════ */
  const design4 = (
    <div  className="pc-auto-55">
      <div  className="pc-auto-56">
        <span  className="pc-auto-57" style={{ ['--pc-dyn-7' as string]: 'var(--font-mono)' }}>{product.sku || product.code}</span>
        <StatusBadge status={stockStatus} />
      </div>
      <div  className="pc-auto-58">
        <div   className="pc-auto-59" />
        <div className={`${animFloat} pc-auto-60`} >{emojiEl('var(--p-rem-4)')}</div>
      </div>
      <div  className="pc-auto-61">
        <span  className="pc-auto-62" style={{ ['--pc-dyn-8' as string]: 'inline-block' }}>{product.category}</span>
        <h4  className="pc-auto-63">{product.name}</h4>
        <div  className="pc-auto-64">
          <span  className="pc-auto-65"><MoneyAmount value={retailNum} /></span>
          <span  className="pc-auto-66">المخزون: <span  className="pc-auto-67">{formatNumber(current)}</span></span>
        </div>
        <div  className="pc-auto-68">
          <Link href={href} {...viewLinkProps} className="rm-action-btn pc-auto-69"  style={{ ['--btn-c' as string]: 'var(--sc)' }}><Eye size={15} /><span  className="pc-auto-70">عرض</span></Link>
          <Link href={`${href}/edit`} onClick={(e) => e.stopPropagation()} className="rm-action-btn pc-auto-71"  style={{ ['--btn-c' as string]: 'var(--text-secondary)' }}><Edit size={15} /><span>تعديل</span></Link>
        </div>
      </div>
    </div>
  );

  /* ═══════════════════ تصميم ٥: المربّع المضغوط ═══════════════════ */
  const design5 = (
    <div  className="pc-auto-72">
      <div  className="pc-auto-73">
        <div  className="pc-auto-74">{emojiEl('var(--p-rem-2-2)')}</div>
        <div  className="pc-auto-75">
          <h4  className="pc-auto-76">{product.name}</h4>
          <p  className="pc-auto-77" style={{ ['--pc-dyn-7' as string]: 'var(--font-mono)' }}>{product.sku || product.code}</p>
        </div>
        <StatusBadge status={stockStatus} />
      </div>
      <div  className="pc-auto-78">
        <div  className="pc-auto-79">
          <p  className="pc-auto-80">سعر البيع</p>
          <p  className="pc-auto-81"><MoneyAmount value={retailNum} /></p>
        </div>
        <div  className="pc-auto-82">
          <p  className="pc-auto-80">المخزون</p>
          <p  className="pc-auto-83">{formatNumber(current)}</p>
        </div>
      </div>
      <p  className="pc-auto-84">{product.category}{(product.packageSize || product.packageUnit) && <> — {product.packageSize ? formatNumber(parseFloat(product.packageSize) || 0) : ''} {product.packageUnit}</>}</p>
      <div  className="pc-auto-68">
        <Link href={href} {...viewLinkProps} className="rm-action-btn pc-auto-85"  style={{ ['--btn-c' as string]: 'var(--sc)' }}><Eye size={14} /><span>عرض</span></Link>
        <Link href={`${href}/edit`} onClick={(e) => e.stopPropagation()} className="rm-action-btn pc-auto-86"  style={{ ['--btn-c' as string]: 'var(--text-secondary)' }}><Edit size={14} /><span>تعديل</span></Link>
      </div>
    </div>
  );

  /* ═══════════════════ تصميم ٦: الأفقي العريض ═══════════════════ */
  const design6 = (
    <div  className="pc-auto-87">
      <div  className="pc-auto-88">
        <div  className="pc-auto-89">
          <div className={`${animFloat} pc-auto-90`} >{emojiEl('var(--p-rem-3-4)')}</div>
        </div>
        <div  className="pc-auto-91">
          <span  className="pc-auto-92">{product.category} · <Stable>{formatNumber(catCount ?? 0)}</Stable></span>
          <h4  className="pc-auto-93">{product.name}</h4>
          <p  className="pc-auto-94" style={{ ['--pc-dyn-7' as string]: 'var(--font-mono)' }}>{product.sku || product.code}</p>
          {(product.packageSize || product.packageUnit) && <p  className="pc-auto-95">{product.packageSize ? formatNumber(parseFloat(product.packageSize) || 0) : ''} {product.packageUnit}</p>}
          <StatusBadge status={stockStatus} />
        </div>
      </div>
      <div  className="pc-auto-96">
        <div  className="pc-auto-97">
          <span  className="pc-auto-98"><MoneyAmount value={retailNum} /></span>
          <span  className="pc-auto-99">{formatNumber(current)} وحدة</span>
        </div>
        <div  className="pc-auto-68">
          <Link href={href} {...viewLinkProps} className="rm-action-btn pc-auto-41"  style={{ ['--btn-c' as string]: 'var(--sc)' }}><Eye size={14} /><span>عرض</span></Link>
          <Link href={`${href}/edit`} onClick={(e) => e.stopPropagation()} className="rm-action-btn pc-auto-42"  style={{ ['--btn-c' as string]: 'var(--text-secondary)' }}><Edit size={14} /><span>تعديل</span></Link>
        </div>
      </div>
    </div>
  );

  /* ═══════════════════ تصميم ٧: الزجاجي الملوّن ═══════════════════ */
  const design7 = (
    <div  className="pc-auto-100">
      <div   className="pc-auto-101" />
      <div   className="pc-auto-102" />
      <div  className="pc-auto-103">
        <span  className="pc-auto-104" style={{ ['--pc-dyn-7' as string]: 'var(--font-mono)' }}>{product.sku || product.code}</span>
        <span  className="pc-auto-105">{product.category}</span>
      </div>
      <div  className="pc-auto-106">
        <div className={`${animFloat} pc-auto-107`} >{emojiEl('var(--p-rem-3-8)')}</div>
      </div>
      <div  className="pc-auto-108">
        <h4  className="pc-auto-109">{product.name}</h4>
        <div  className="pc-auto-110">
          <span  className="pc-auto-111"><MoneyAmount value={retailNum} /></span>
          <span  className="pc-auto-111">{formatNumber(current)} وحدة</span>
        </div>
        <div  className="pc-auto-112">
          <Link href={href} {...viewLinkProps} className="rm-action-btn pc-auto-113"  style={{ ['--btn-c' as string]: 'var(--sc)' }}><Eye size={14} /><span  className="pc-auto-114">عرض</span></Link>
          <Link href={`${href}/edit`} onClick={(e) => e.stopPropagation()} className="rm-action-btn pc-auto-115"  style={{ ['--btn-c' as string]: 'var(--text-secondary)' }}><Edit size={14} /><span>تعديل</span></Link>
        </div>
      </div>
    </div>
  );

  /* ═══════════════════ تصميم ٨: التذكرة ═══════════════════ */
  const design8 = (
    <div  className="pc-auto-116">
      <div  className="pc-auto-117">
        <div  className="pc-auto-118">{emojiEl('var(--p-rem-2-4)')}</div>
        <div  className="pc-auto-75">
          <h4  className="pc-auto-119">{product.name}</h4>
          <p  className="pc-auto-120">{product.category}</p>
          <StatusBadge status={stockStatus} />
        </div>
      </div>
      <div  className="pc-auto-121">
        <span   className="pc-auto-122" />
        <span   className="pc-auto-123" />
      </div>
      <div  className="pc-auto-124">
        <div>
          <p  className="pc-auto-125">السعر</p>
          <p  className="pc-auto-126"><MoneyAmount value={retailNum} /></p>
        </div>
        <div  className="pc-auto-127">
          <p  className="pc-auto-125">المخزون</p>
          <p  className="pc-auto-128">{formatNumber(current)}</p>
        </div>
        <div>
          <p  className="pc-auto-125">الحجم</p>
          <p  className="pc-auto-129">{product.packageSize ? formatNumber(parseFloat(product.packageSize) || 0) : '—'} {product.packageUnit || ''}</p>
        </div>
      </div>
      <div   className="pc-auto-130" />
      <p  className="pc-auto-131" style={{ ['--pc-dyn-7' as string]: 'var(--font-mono)' }}>{product.sku || product.code}</p>
      <div  className="pc-auto-132">
        <Link href={href} {...viewLinkProps} className="rm-action-btn pc-auto-133"  style={{ ['--btn-c' as string]: 'var(--sc)' }}><Eye size={14} /><span>عرض</span></Link>
        <Link href={`${href}/edit`} onClick={(e) => e.stopPropagation()} className="rm-action-btn pc-auto-134"  style={{ ['--btn-c' as string]: 'var(--text-secondary)' }}><Edit size={14} /><span>تعديل</span></Link>
      </div>
    </div>
  );

  /* ═══════════════════ تصميم ٩: البطاقة الجانبية ═══════════════════ */
  const design9 = (
    <div  className="pc-auto-135">
      <div   className="pc-auto-136" />
      <div  className="pc-auto-137">
        <div  className="pc-auto-138">
          <div  className="pc-auto-139">{emojiEl('var(--p-rem-2-4)')}</div>
          <div  className="pc-auto-75">
            <span  className="pc-auto-140" style={{ ['--pc-dyn-8' as string]: 'inline-block' }}>{product.category}</span>
            <h4  className="pc-auto-119">{product.name}</h4>
            <p  className="pc-auto-77" style={{ ['--pc-dyn-7' as string]: 'var(--font-mono)' }}>{product.sku || product.code}</p>
          </div>
        </div>
        <div  className="pc-auto-141">
          <div  className="pc-auto-142">
            <p  className="pc-auto-80">سعر البيع</p>
            <p  className="pc-auto-81"><MoneyAmount value={retailNum} /></p>
          </div>
          <div  className="pc-auto-143">
            <p  className="pc-auto-80">المخزون</p>
            <p  className="pc-auto-83">{formatNumber(current)}</p>
          </div>
        </div>
        <div  className="pc-auto-144">
          <StatusBadge status={stockStatus} />
          <div  className="pc-auto-145">
            <Link href={href} {...viewLinkProps} className="rm-action-btn pc-auto-41"  style={{ ['--btn-c' as string]: 'var(--sc)' }}><Eye size={14} /><span>عرض</span></Link>
            <Link href={`${href}/edit`} onClick={(e) => e.stopPropagation()} className="rm-action-btn pc-auto-42"  style={{ ['--btn-c' as string]: 'var(--text-secondary)' }}><Edit size={14} /><span>تعديل</span></Link>
          </div>
        </div>
      </div>
    </div>
  );

  /* ═══════════════════ تصميم ١٠: الكارت الدائري ═══════════════════ */
  const design10 = (
    <div  className="pc-auto-146">
      <div  className="pc-auto-147">
        <div  className="pc-auto-148">{emojiEl('var(--p-rem-4)')}</div>
      </div>
      <span  className="pc-auto-149" style={{ ['--pc-dyn-8' as string]: 'inline-block' }}>{product.category}</span>
      <h4  className="pc-auto-150">{product.name}</h4>
      <p  className="pc-auto-151" style={{ ['--pc-dyn-7' as string]: 'var(--font-mono)' }}>{product.sku || product.code}</p>
      <div  className="pc-auto-152">
        <span  className="pc-auto-153"><MoneyAmount value={retailNum} /></span>
        <StatusBadge status={stockStatus} />
      </div>
      <p  className="pc-auto-154">{formatNumber(current)} وحدة في المخزون</p>
      <div  className="pc-auto-52">
        <Link href={href} {...viewLinkProps} className="rm-action-btn pc-auto-54"  style={{ ['--btn-c' as string]: 'var(--sc)' }}><Eye size={14} /><span>عرض</span></Link>
        <Link href={`${href}/edit`} onClick={(e) => e.stopPropagation()} className="rm-action-btn pc-auto-53"  style={{ ['--btn-c' as string]: 'var(--text-secondary)' }}><Edit size={14} /><span>تعديل</span></Link>
      </div>
    </div>
  );

  /* ═══════════════════ تصميم ١١: الأزرق العمودي ═══════════════════ */
  const design11 = (
    <div  className="pc-auto-155">
      <div  className="pc-auto-156">
        <span  className="pc-auto-157" style={{ ['--pc-dyn-7' as string]: 'var(--font-mono)' }}>{product.sku || product.code}</span>
        <span  className="pc-auto-158">{product.category}</span>
      </div>
      <div  className="pc-auto-159">
        <div className={`${animFloat} pc-auto-160`} >{emojiEl('var(--p-rem-3-4)')}</div>
        <h4  className="pc-auto-161">{product.name}</h4>
        <StatusBadge status={stockStatus} />
      </div>
      <div  className="pc-auto-162">
        <div>
          <p  className="pc-auto-163">سعر البيع</p>
          <p  className="pc-auto-164"><MoneyAmount value={retailNum} /></p>
        </div>
        <div  className="pc-auto-165">
          <p  className="pc-auto-80">المخزون</p>
          <p  className="pc-auto-166">{formatNumber(current)}</p>
        </div>
        <div  className="pc-auto-145">
          <Link href={href} {...viewLinkProps} className="rm-action-btn pc-auto-41"  style={{ ['--btn-c' as string]: 'var(--sc)' }}><Eye size={14} /><span>عرض</span></Link>
          <Link href={`${href}/edit`} onClick={(e) => e.stopPropagation()} className="rm-action-btn pc-auto-167"  style={{ ['--btn-c' as string]: 'var(--text-secondary)' }}><Edit size={14} /><span>تعديل</span></Link>
        </div>
      </div>
    </div>
  );

  /* ═══════════════════ تصميم ١٢: الوردي الملكي ═══════════════════ */
  const design12 = (
    <div  className="pc-auto-168">
      <div  className="pc-auto-169">
        <span  className="pc-auto-170" style={{ ['--pc-dyn-7' as string]: 'var(--font-mono)' }}>{product.sku || product.code}</span>
        <span  className="pc-auto-171">{product.category}</span>
      </div>
      <div  className="pc-auto-172">
        <div   className="pc-auto-173" />
        <div className={`${animFloat} pc-auto-174`} >{emojiEl('var(--p-rem-3-8)')}</div>
      </div>
      <div  className="pc-auto-165">
        <h4  className="pc-auto-175">{product.name}</h4>
        <div  className="pc-auto-176">
          <span  className="pc-auto-177"><MoneyAmount value={retailNum} /></span>
          <span  className="pc-auto-178">{formatNumber(current)} وحدة</span>
          <StatusBadge status={stockStatus} />
        </div>
        <div  className="pc-auto-112">
          <Link href={href} {...viewLinkProps} className="rm-action-btn pc-auto-179"  style={{ ['--btn-c' as string]: 'var(--sc)' }}><Eye size={14} /><span>عرض</span></Link>
          <Link href={`${href}/edit`} onClick={(e) => e.stopPropagation()} className="rm-action-btn pc-auto-180"  style={{ ['--btn-c' as string]: 'var(--text-secondary)' }}><Edit size={14} /><span  className="pc-auto-181">تعديل</span></Link>
        </div>
      </div>
    </div>
  );

  /* ═══════════════════ تصميم ١٣: الجدول المجذوب ═══════════════════ */
  const design13 = (
    <div  className="pc-auto-182">
      <div  className="pc-auto-183">
        <div  className="pc-auto-184">
          <span  className="pc-auto-185">{product.category}</span>
          <StatusBadge status={stockStatus} />
        </div>
        <div  className="pc-auto-186">
          <div  className="pc-auto-187">{emojiEl('var(--p-rem-2-1)')}</div>
          <div  className="pc-auto-75">
            <h4  className="pc-auto-188">{product.name}</h4>
            <p  className="pc-auto-189" style={{ ['--pc-dyn-7' as string]: 'var(--font-mono)' }}>{product.sku || product.code}</p>
          </div>
        </div>
        <Table  className="pc-auto-190">
          <TBody>
            <TR  className="pc-auto-113">
              <TD  className="pc-auto-191">سعر البيع</TD>
              <TD  className="pc-auto-192"><MoneyAmount value={retailNum} /></TD>
            </TR>
            <TR  className="pc-auto-193">
              <TD  className="pc-auto-191">المخزون</TD>
              <TD  className="pc-auto-194">{formatNumber(current)}</TD>
            </TR>
            <TR  className="pc-auto-113">
              <TD  className="pc-auto-191">الحجم</TD>
              <TD  className="pc-auto-195">{product.packageSize ? formatNumber(parseFloat(product.packageSize) || 0) : '—'} {product.packageUnit || ''}</TD>
            </TR>
          </TBody>
        </Table>
      </div>
      <div  className="pc-auto-196">
        <Link href={href} {...viewLinkProps} className="rm-action-btn pc-auto-85"  style={{ ['--btn-c' as string]: 'var(--sc)' }}><Eye size={14} /><span>عرض</span></Link>
        <Link href={`${href}/edit`} onClick={(e) => e.stopPropagation()} className="rm-action-btn pc-auto-86"  style={{ ['--btn-c' as string]: 'var(--text-secondary)' }}><Edit size={14} /><span>تعديل</span></Link>
      </div>
    </div>
  );

  /* ═══════════════════ تصميم ١٤: الأسود الذهبي ═══════════════════ */
  const design14 = (
    <div  className="pc-auto-197">
      <div   className="pc-auto-198" />
      <div  className="pc-auto-199">
        <span  className="pc-auto-200" style={{ ['--pc-dyn-7' as string]: 'var(--font-mono)' }}>{product.sku || product.code}</span>
        <span  className="pc-auto-201">{product.category}</span>
      </div>
      <div  className="pc-auto-106">
        <div className={`${animFloat} pc-auto-202`} >{emojiEl('var(--p-rem-3-8)')}</div>
      </div>
      <div  className="pc-auto-108">
        <h4  className="pc-auto-203">{product.name}</h4>
        <div   className="pc-auto-204" />
        <div  className="pc-auto-152">
          <span  className="pc-auto-205"><MoneyAmount value={retailNum} /></span>
          <span  className="pc-auto-206">{formatNumber(current)} وحدة</span>
        </div>
        <div  className="pc-auto-112">
          <Link href={href} {...viewLinkProps} className="rm-action-btn pc-auto-207"  style={{ ['--btn-c' as string]: 'var(--sc)' }}><Eye size={14} /><span  className="pc-auto-208">عرض</span></Link>
          <Link href={`${href}/edit`} onClick={(e) => e.stopPropagation()} className="rm-action-btn pc-auto-209"  style={{ ['--btn-c' as string]: 'var(--text-secondary)' }}><Edit size={14} /><span  className="pc-auto-210">تعديل</span></Link>
        </div>
      </div>
    </div>
  );

  switch (design) {
    case 2: return shell(design2, cardStyle);
    case 3: return shell(design3, { ...cardStyle, background: 'var(--pc-white)' });
    case 4: return shell(design4, {
      ...cardStyle,
      background: 'linear-gradient(180deg, var(--pc-slate-900), var(--pc-slate-800))',
      '--pc-idle-border': 'var(--p-px-1-5) solid var(--pc-white-12)',
      '--pc-hover-border': 'var(--p-px-2) solid var(--pc-amber-400-50)',
      '--pc-selected-border': 'var(--p-px-2-5) solid var(--pc-amber-400)',
    } as React.CSSProperties);
    case 5: return shell(design5, { ...cardStyle, background: 'var(--pc-white)' });
    case 6: return shell(design6, { ...cardStyle });
    case 7: return shell(design7, { ...cardStyle, background: `linear-gradient(150deg, ${sc}, ${scl})` });
    case 8: return shell(design8, { ...cardStyle, background: 'var(--pc-cream)' });
    case 9: return shell(design9, { ...cardStyle, background: 'var(--pc-white)' });
    case 10: return shell(design10, { ...cardStyle });
    case 11: return shell(design11, { ...cardStyle, background: 'var(--pc-blue-50)' });
    case 12: return shell(design12, { ...cardStyle, background: 'linear-gradient(160deg, var(--pc-pink-50), var(--pc-pink-200))' });
    case 13: return shell(design13, { ...cardStyle, background: 'var(--pc-white)' });
    case 14: return shell(design14, {
      ...cardStyle,
      background: 'linear-gradient(180deg, var(--pc-neutral-950), var(--pc-neutral-900))',
      '--pc-idle-border': 'var(--p-px-1-5) solid var(--pc-gold-25)',
      '--pc-hover-border': 'var(--p-px-2) solid var(--pc-gold-50)',
      '--pc-selected-border': 'var(--p-px-2-5) solid var(--pc-gold)',
    } as React.CSSProperties);
    default: return shell(design1, { ...cardStyle });
  }
}