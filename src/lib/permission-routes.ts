import type { Permission, PermissionAction, PermissionModule } from '@/lib/permissions';

/** يربط مسار الصفحة أو الـ API بوحدة الصلاحيات. دالة بحتة تستخدمها الواجهة والـ proxy. */
const SEGMENT_MODULE: Record<string, PermissionModule> = {
  pos: 'pos',
  sales: 'sales',
  invoices: 'sales',
  'price-lists': 'sales',
  customers: 'customers',
  debts: 'customers',
  purchases: 'purchases',
  'purchase-orders': 'purchases',
  'goods-receipts': 'purchases',
  'purchase-returns': 'purchases',
  cheques: 'accounting',
  eta: 'accounting',
  suppliers: 'suppliers',
  inventory: 'inventory',
  warehouses: 'inventory',
  'warehouse-sections': 'inventory',
  'raw-materials': 'raw_materials',
  'raw-material-form-options': 'raw_materials',
  products: 'products',
  packaging: 'products',
  formulas: 'formulas',
  'formula-lab': 'formulas',
  'lab-formulas': 'formulas',
  production: 'production',
  'production-batches': 'production',
  expenses: 'expenses',
  reports: 'reports',
  accounting: 'accounting',
  'formula-pricing': 'formulas',
  audit: 'settings',
  academy: 'academy',
  books: 'academy',
  settings: 'settings',
  backups: 'settings',
  'audit-logs': 'settings',
  categories: 'settings',
  currencies: 'settings',
  units: 'settings',
  rates: 'settings',
  users: 'users',
};

const SECTIONS = new Set(['detergents', 'cosmetics', 'perfumes']);
/** مسارات مفتوحة لأي مستخدم مسجّل (بيانات مرجعية تحتاجها كل الشاشات) */
const AUTH_ONLY_API = new Set(['auth', 'health', 'app-version', 'notifications']);

export interface RouteRequirement {
  /** أي واحدة من هذه تكفي */
  anyOf: Permission[];
}

const ACTION_BY_METHOD: Record<string, PermissionAction> = {
  GET: 'view',
  HEAD: 'view',
  POST: 'create',
  PUT: 'edit',
  PATCH: 'edit',
  DELETE: 'delete',
};

/** Fail closed for unknown API families in SaaS mode. Public endpoints are exempted by the proxy. */
export function isKnownApiFamily(pathname: string): boolean {
  const parts = pathname.split('/').filter(Boolean);
  if (parts[0] !== 'api') return false;
  const segment = parts[parts[1] === 'v1' ? 2 : 1];
  if (parts[1] === 'v1') return segment === 'settings' || segment === 'audit';
  return !!segment && (Object.prototype.hasOwnProperty.call(SEGMENT_MODULE, segment) || AUTH_ONLY_API.has(segment));
}

export function requirementFor(pathname: string, method: string): RouteRequirement | null {
  const parts = pathname.split('/').filter(Boolean);
  const isApi = parts[0] === 'api';
  let seg = parts[isApi ? (parts[1] === 'v1' ? 2 : 1) : SECTIONS.has(parts[0] ?? '') ? 1 : 0];
  if (!seg) return null;
  if (isApi && AUTH_ONLY_API.has(seg)) return null;
  // لوحة القسم نفسها وصفحات الطباعة: دخول فقط
  if (!isApi && seg === 'print') seg = 'sales';
  const mod = SEGMENT_MODULE[seg];
  if (!mod) return null;
  const action = ACTION_BY_METHOD[method.toUpperCase()] ?? 'view';
  // القراءة المرجعية: إعدادات/تصنيفات/وحدات/عملات/أسعار تُقرأ من كل الشاشات
  if (isApi && mod === 'settings' && action === 'view') return null;
  // الصفحات تُفتح بصلاحية العرض فقط
  const effective: PermissionAction = isApi ? action : 'view';
  const anyOf: Permission[] = [`${mod}:${effective}`];
  // الكاشير يُنشئ فواتير ويقرأ عملاء ومنتجات
  if (isApi && mod === 'sales') anyOf.push(`pos:${effective}`);
  if (isApi && (mod === 'customers' || mod === 'products' || mod === 'inventory') && effective === 'view') {
    anyOf.push('pos:view', 'sales:view');
  }
  return { anyOf };
}
