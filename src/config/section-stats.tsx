import {
  AlertTriangle, Award, Beaker, BookOpen, Calendar, CheckCircle, CreditCard,
  DollarSign, Download, Factory, FileText, FlaskConical, Package, Play,
  ShoppingCart, Star, TrendingDown, TrendingUp, Truck, Users, Warehouse,
  XCircle, Building, Coins, Layers, type LucideIcon,
} from 'lucide-react';
import { STAT_COLORS } from '@/design/stats-palette';

export interface StatDef {
  label: string;
  icon: LucideIcon;
  size?: number;
  color: string;
  colorLight: string;
  /** قيمة العرض في التمبليت */
  value?: string;
}

/** أيقونة الكارت من التعريف المشترك */
export function StatIcon({ def, size }: { def: StatDef; size?: number }) {
  const Icon = def.icon;
  return <Icon size={size ?? def.size ?? 20} />;
}

/** تعريفات الكروت الحقيقية — مصدر واحد للتمبليت ولصفحات الأقسام */
export const SECTION_STATS: Record<string, StatDef[]> = {
  'raw-materials': [
    { label: 'إجمالي المواد', icon: FlaskConical, size: 24, color: STAT_COLORS.blue500, colorLight: STAT_COLORS.blue400, value: '248' },
    { label: 'رصيد كافٍ', icon: CheckCircle, size: 24, color: STAT_COLORS.green700, colorLight: STAT_COLORS.green400, value: '186' },
    { label: 'رصيد منخفض', icon: AlertTriangle, size: 24, color: STAT_COLORS.amber600, colorLight: STAT_COLORS.amber400, value: '41' },
    { label: 'نفد المخزون', icon: XCircle, size: 24, color: STAT_COLORS.red700, colorLight: STAT_COLORS.red400, value: '21' },
  ],
  suppliers: [
    { label: 'إجمالي الموردين', icon: Truck, size: 24, color: '', colorLight: '', value: '12' },
    { label: 'موردين نشطين', icon: CheckCircle, size: 24, color: STAT_COLORS.green600, colorLight: STAT_COLORS.green400, value: '10' },
    { label: 'إجمالي المواد', icon: Package, size: 24, color: STAT_COLORS.blue600, colorLight: STAT_COLORS.blue500, value: '96' },
    { label: 'إجمالي قيمة المواد', icon: DollarSign, size: 24, color: STAT_COLORS.amber600, colorLight: STAT_COLORS.amber500, value: '1.2M' },
    { label: 'أرصدة مستحقة', icon: AlertTriangle, size: 24, color: STAT_COLORS.red600, colorLight: STAT_COLORS.red400, value: '84K' },
  ],
  customers: [
    { label: 'إجمالي العملاء', icon: Users, color: STAT_COLORS.sky500, colorLight: STAT_COLORS.sky300, value: '64' },
    { label: 'إجمالي المديونية', icon: CreditCard, color: STAT_COLORS.green600, colorLight: STAT_COLORS.green400, value: '148K' },
    { label: 'عملاء لديك ديون', icon: CreditCard, color: STAT_COLORS.red600, colorLight: STAT_COLORS.red400, value: '23' },
    { label: 'عملاء رصيد صفري', icon: Users, color: STAT_COLORS.orange600, colorLight: STAT_COLORS.orange400, value: '11' },
  ],
  formulas: [
    { label: 'إجمالي التركيبات', icon: Beaker, color: STAT_COLORS.violet600, colorLight: STAT_COLORS.violet500, value: '48' },
    { label: 'تركيبات جاهزة', icon: CheckCircle, color: STAT_COLORS.green600, colorLight: STAT_COLORS.green400, value: '29' },
    { label: 'قيد الاختبار', icon: FlaskConical, color: STAT_COLORS.amber600, colorLight: STAT_COLORS.amber500, value: '7' },
    { label: 'مسودات', icon: FileText, color: STAT_COLORS.slate500, colorLight: STAT_COLORS.slate400, value: '12' },
  ],
  products: [
    { label: 'إجمالي المنتجات', icon: Package, color: STAT_COLORS.cyan600, colorLight: STAT_COLORS.cyan400, value: '132' },
    { label: 'إجمالي الكمية', icon: Package, color: STAT_COLORS.blue600, colorLight: STAT_COLORS.blue400, value: '1,850' },
    { label: 'قيمة المخزون', icon: TrendingUp, color: STAT_COLORS.violet600, colorLight: STAT_COLORS.violet400, value: '412K' },
    { label: 'أصناف منخفضة', icon: Package, color: STAT_COLORS.orange600, colorLight: STAT_COLORS.orange400, value: '9' },
  ],
  production: [
    { label: 'إجمالي الطلبيات', icon: Factory, color: STAT_COLORS.teal600, colorLight: STAT_COLORS.teal400, value: '86' },
    { label: 'قيد التنفيذ', icon: Play, color: STAT_COLORS.orange600, colorLight: STAT_COLORS.orange400, value: '14' },
    { label: 'مكتملة', icon: CheckCircle, color: STAT_COLORS.green600, colorLight: STAT_COLORS.green400, value: '61' },
    { label: 'إجمالي الإنتاج', icon: Factory, color: STAT_COLORS.violet600, colorLight: STAT_COLORS.violet400, value: '2,340' },
  ],
  inventory: [
    { label: 'أصناف نافدة', icon: Warehouse, color: STAT_COLORS.red600, colorLight: STAT_COLORS.red400, value: '18' },
    { label: 'قيمة المخزون', icon: FlaskConical, color: STAT_COLORS.purple600, colorLight: STAT_COLORS.purple500, value: '318K' },
    { label: 'منتجات', icon: Package, color: STAT_COLORS.green600, colorLight: STAT_COLORS.green400, value: '132' },
    { label: 'أصناف منخفضة', icon: AlertTriangle, color: STAT_COLORS.orange600, colorLight: STAT_COLORS.orange400, value: '23' },
  ],
  sales: [
    { label: 'إجمالي المبيعات', icon: TrendingUp, color: STAT_COLORS.green600, colorLight: STAT_COLORS.green400, value: '684K' },
    { label: 'إيرادات اليوم', icon: Calendar, color: STAT_COLORS.blue600, colorLight: STAT_COLORS.blue400, value: '12.4K' },
    { label: 'طلبات اليوم', icon: ShoppingCart, color: STAT_COLORS.violet600, colorLight: STAT_COLORS.violet400, value: '48' },
    { label: 'متوسط قيمة الطلب', icon: CreditCard, color: STAT_COLORS.amber600, colorLight: STAT_COLORS.amber400, value: '1,240' },
  ],
  invoices: [
    { label: 'إجمالي الفواتير', icon: FileText, color: STAT_COLORS.orange700, colorLight: STAT_COLORS.orange300, value: '212' },
    { label: 'إجمالي المحصل', icon: FileText, color: STAT_COLORS.blue600, colorLight: STAT_COLORS.blue400, value: '540K' },
    { label: 'إجمالي المتبقي', icon: FileText, color: STAT_COLORS.green600, colorLight: STAT_COLORS.green400, value: '96K' },
    { label: 'متأخرات', icon: FileText, color: STAT_COLORS.red600, colorLight: STAT_COLORS.red400, value: '31' },
  ],
  debts: [
    { label: 'إجمالي المديونيات', icon: TrendingDown, color: STAT_COLORS.rose600, colorLight: STAT_COLORS.rose300, value: '148K' },
    { label: 'إجمالي المتأخرات', icon: Users, color: STAT_COLORS.blue600, colorLight: STAT_COLORS.blue400, value: '62K' },
    { label: 'متابعة متأخرة', icon: AlertTriangle, color: STAT_COLORS.orange600, colorLight: STAT_COLORS.orange400, value: '18' },
    { label: 'متأخرات حرجة', icon: AlertTriangle, color: STAT_COLORS.red600, colorLight: STAT_COLORS.red400, value: '6' },
  ],
  reports: [
    { label: 'إجمالي الإيرادات', icon: TrendingUp, color: STAT_COLORS.green600, colorLight: STAT_COLORS.green400, value: '1.2M' },
    { label: 'إجمالي التكلفة', icon: TrendingDown, color: STAT_COLORS.red600, colorLight: STAT_COLORS.red400, value: '742K' },
    { label: 'صافي الربح', icon: DollarSign, color: STAT_COLORS.blue600, colorLight: STAT_COLORS.blue400, value: '458K' },
  ],
  books: [
    { label: 'كتب منشورة', icon: BookOpen, color: STAT_COLORS.violet600, colorLight: STAT_COLORS.violet400, value: '64' },
    { label: 'إجمالي التحميلات', icon: Download, color: STAT_COLORS.green600, colorLight: STAT_COLORS.green400, value: '12,480' },
    { label: 'كتب رقمية', icon: Download, color: STAT_COLORS.violet600, colorLight: STAT_COLORS.violet400, value: '58' },
    { label: 'كتب مميزة', icon: Star, color: STAT_COLORS.amber600, colorLight: STAT_COLORS.amber400, value: '9' },
  ],
  academy: [
    { label: 'دورات مكتملة', icon: Award, color: STAT_COLORS.green600, colorLight: STAT_COLORS.green400, value: '24' },
    { label: 'إجمالي المتدربين', icon: Users, color: STAT_COLORS.blue600, colorLight: STAT_COLORS.blue400, value: '842' },
  ],
  expenses: [
    { label: 'إجمالي المصروفات', icon: TrendingDown, color: STAT_COLORS.red600, colorLight: STAT_COLORS.red400, value: '184K' },
  ],
  settings: [
    { label: 'إعدادات الشركة', icon: Building, size: 24, color: '', colorLight: '', value: 'BRAVO' },
    { label: 'المستخدمون', icon: Users, size: 24, color: '', colorLight: '', value: '12' },
    { label: 'الصلاحيات', icon: Layers, size: 24, color: '', colorLight: '', value: '8' },
    { label: 'العملات والوحدات', icon: Coins, size: 24, color: '', colorLight: '', value: '18' },
  ],
  dashboard: [
    { label: 'إجمالي المنتجات', icon: Package, color: '', colorLight: '', value: '132' },
    { label: 'التركيبات', icon: Beaker, color: STAT_COLORS.violet600, colorLight: STAT_COLORS.violet400, value: '48' },
    { label: 'المواد الخام', icon: FlaskConical, color: STAT_COLORS.cyan600, colorLight: STAT_COLORS.cyan400, value: '248' },
    { label: 'الموردون', icon: Truck, color: STAT_COLORS.amber600, colorLight: STAT_COLORS.amber400, value: '12' },
  ],
};