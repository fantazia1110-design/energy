import {
  AlertTriangle, Award, Beaker, BookOpen, Calendar, CheckCircle, CreditCard,
  DollarSign, Download, Factory, FileText, FlaskConical, Package, Play,
  ShoppingCart, Star, TrendingDown, TrendingUp, Truck, Users, Warehouse,
  XCircle, Building, Coins, Layers, type LucideIcon,
} from 'lucide-react';

export interface StatDef {
  label: string;
  icon: LucideIcon;
  size?: number;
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
    { label: 'إجمالي المواد', icon: FlaskConical, size: 24, value: '248' },
    { label: 'رصيد كافٍ', icon: CheckCircle, size: 24, value: '186' },
    { label: 'رصيد منخفض', icon: AlertTriangle, size: 24, value: '41' },
    { label: 'نفد المخزون', icon: XCircle, size: 24, value: '21' },
  ],
  suppliers: [
    { label: 'إجمالي الموردين', icon: Truck, size: 24, value: '12' },
    { label: 'موردين نشطين', icon: CheckCircle, size: 24, value: '10' },
    { label: 'إجمالي المواد', icon: Package, size: 24, value: '96' },
    { label: 'إجمالي قيمة المواد', icon: DollarSign, size: 24, value: '1.2M' },
    { label: 'أرصدة مستحقة', icon: AlertTriangle, size: 24, value: '84K' },
  ],
  customers: [
    { label: 'إجمالي العملاء', icon: Users, value: '64' },
    { label: 'إجمالي المديونية', icon: CreditCard, value: '148K' },
    { label: 'عملاء لديك ديون', icon: CreditCard, value: '23' },
    { label: 'عملاء رصيد صفري', icon: Users, value: '11' },
  ],
  formulas: [
    { label: 'إجمالي التركيبات', icon: Beaker, value: '48' },
    { label: 'تركيبات جاهزة', icon: CheckCircle, value: '29' },
    { label: 'قيد الاختبار', icon: FlaskConical, value: '7' },
    { label: 'مسودات', icon: FileText, value: '12' },
  ],
  products: [
    { label: 'إجمالي المنتجات', icon: Package, value: '132' },
    { label: 'إجمالي الكمية', icon: Package, value: '1,850' },
    { label: 'قيمة المخزون', icon: TrendingUp, value: '412K' },
    { label: 'أصناف منخفضة', icon: Package, value: '9' },
  ],
  production: [
    { label: 'إجمالي الطلبيات', icon: Factory, value: '86' },
    { label: 'قيد التنفيذ', icon: Play, value: '14' },
    { label: 'مكتملة', icon: CheckCircle, value: '61' },
    { label: 'إجمالي الإنتاج', icon: Factory, value: '2,340' },
  ],
  inventory: [
    { label: 'أصناف نافدة', icon: Warehouse, value: '18' },
    { label: 'قيمة المخزون', icon: FlaskConical, value: '318K' },
    { label: 'منتجات', icon: Package, value: '132' },
    { label: 'أصناف منخفضة', icon: AlertTriangle, value: '23' },
  ],
  sales: [
    { label: 'إجمالي المبيعات', icon: TrendingUp, value: '684K' },
    { label: 'إيرادات اليوم', icon: Calendar, value: '12.4K' },
    { label: 'طلبات اليوم', icon: ShoppingCart, value: '48' },
    { label: 'متوسط قيمة الطلب', icon: CreditCard, value: '1,240' },
  ],
  invoices: [
    { label: 'إجمالي الفواتير', icon: FileText, value: '212' },
    { label: 'إجمالي المحصل', icon: FileText, value: '540K' },
    { label: 'إجمالي المتبقي', icon: FileText, value: '96K' },
    { label: 'متأخرات', icon: FileText, value: '31' },
  ],
  debts: [
    { label: 'إجمالي المديونيات', icon: TrendingDown, value: '148K' },
    { label: 'إجمالي المتأخرات', icon: Users, value: '62K' },
    { label: 'متابعة متأخرة', icon: AlertTriangle, value: '18' },
    { label: 'متأخرات حرجة', icon: AlertTriangle, value: '6' },
  ],
  reports: [
    { label: 'إجمالي الإيرادات', icon: TrendingUp, value: '1.2M' },
    { label: 'إجمالي التكلفة', icon: TrendingDown, value: '742K' },
    { label: 'صافي الربح', icon: DollarSign, value: '458K' },
  ],
  books: [
    { label: 'كتب منشورة', icon: BookOpen, value: '64' },
    { label: 'إجمالي التحميلات', icon: Download, value: '12,480' },
    { label: 'كتب رقمية', icon: Download, value: '58' },
    { label: 'كتب مميزة', icon: Star, value: '9' },
  ],
  academy: [
    { label: 'دورات مكتملة', icon: Award, value: '24' },
    { label: 'إجمالي المتدربين', icon: Users, value: '842' },
  ],
  expenses: [
    { label: 'إجمالي المصروفات', icon: TrendingDown, value: '184K' },
  ],
  settings: [
    { label: 'إعدادات الشركة', icon: Building, size: 24, value: 'BRAVO' },
    { label: 'المستخدمون', icon: Users, size: 24, value: '12' },
    { label: 'الصلاحيات', icon: Layers, size: 24, value: '8' },
    { label: 'العملات والوحدات', icon: Coins, size: 24, value: '18' },
  ],
  dashboard: [
    { label: 'إجمالي المنتجات', icon: Package, value: '132' },
    { label: 'التركيبات', icon: Beaker, value: '48' },
    { label: 'المواد الخام', icon: FlaskConical, value: '248' },
    { label: 'الموردون', icon: Truck, value: '12' },
  ],
};