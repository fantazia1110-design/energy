/**
 * BRAVO — أيقونة واحدة لكل نوع حقل، في كل الفورمات والنوافذ.
 *
 * الحقل بياخد أيقونته من هنا تلقائيًا (من نص الـ label حتى لو كان JSX)،
 * أو من `icon` prop لو المطوّر حب يحدد أيقونة معيّنة.
 * الشكل (صندوق 3D) واحد في كل الحالات ومصدره form-tinted-quality.css.
 */
import React from 'react';
import FieldIcon from '@/design/primitives/field/FieldIcon';
import type { LucideIcon } from 'lucide-react';
import {
  Banknote,
  Barcode,
  Boxes,
  Calendar,
  CalendarClock,
  CircleDollarSign,
  Clock,
  CreditCard,
  Dot,
  Hash,
  Image as ImageIcon,
  Landmark,
  Layers,
  Link2,
  ListFilter,
  MapPin,
  Mail,
  Palette,
  Percent,
  Phone,
  Ruler,
  Scale,
  Shapes,
  StickyNote,
  Tag,
  ToggleLeft,
  Truck,
  Type,
  User,
  Wallet,
  Warehouse,
} from 'lucide-react';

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
