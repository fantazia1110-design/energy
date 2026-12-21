/**
 * كتالوج الصلاحيات — مصدر واحد للواجهة والـ API.
 * الصلاحية = `module:action`. الدور يعطي مجموعة جاهزة، ويقدر المدير يضيف صلاحيات لمستخدم بعينه (users.permissions).
 * المدير (admin) يملك كل شيء دائماً ولا يتأثر بأي قائمة.
 */
export const PERMISSION_ACTIONS = ['view', 'create', 'edit', 'delete'] as const;
export type PermissionAction = (typeof PERMISSION_ACTIONS)[number];

export const PERMISSION_ACTION_LABELS: Record<PermissionAction, string> = {
  view: 'عرض',
  create: 'إضافة',
  edit: 'تعديل',
  delete: 'حذف',
};

export const PERMISSION_MODULES = [
  { key: 'pos', label: 'الكاشير' },
  { key: 'sales', label: 'المبيعات والفواتير' },
  { key: 'customers', label: 'العملاء والديون' },
  { key: 'purchases', label: 'المشتريات' },
  { key: 'suppliers', label: 'الموردون' },
  { key: 'inventory', label: 'المخزون والمخازن' },
  { key: 'raw_materials', label: 'المواد الخام' },
  { key: 'products', label: 'المنتجات والعبوات' },
  { key: 'formulas', label: 'التركيبات والتسعير' },
  { key: 'production', label: 'الإنتاج' },
  { key: 'expenses', label: 'المصروفات' },
  { key: 'reports', label: 'التقارير' },
  { key: 'accounting', label: 'المحاسبة' },
  { key: 'academy', label: 'الأكاديمية والكتب' },
  { key: 'settings', label: 'الإعدادات' },
  { key: 'users', label: 'المستخدمون والأدوار' },
] as const;
export type PermissionModule = (typeof PERMISSION_MODULES)[number]['key'];

export type Permission = `${PermissionModule}:${PermissionAction}`;

export const ROLE_LABELS: Record<string, string> = {
  admin: 'مدير النظام',
  manager: 'مدير',
  production_manager: 'مدير إنتاج',
  accountant: 'محاسب',
  warehouse_manager: 'أمين مخزن',
  sales_manager: 'مدير مبيعات',
  user: 'مستخدم',
};

const ALL_ACTIONS: PermissionAction[] = ['view', 'create', 'edit', 'delete'];
const RW: PermissionAction[] = ['view', 'create', 'edit'];
const VIEW: PermissionAction[] = ['view'];

function grant(entries: Array<[PermissionModule, PermissionAction[]]>): Permission[] {
  return entries.flatMap(([m, actions]) => actions.map((a) => `${m}:${a}` as Permission));
}

/** صلاحيات كل دور (admin يتجاوزها ويملك الكل) */
export const ROLE_PRESETS: Record<string, Permission[]> = {
  admin: grant(PERMISSION_MODULES.map((m) => [m.key, ALL_ACTIONS] as [PermissionModule, PermissionAction[]])),
  manager: grant(
    PERMISSION_MODULES.filter((m) => m.key !== 'users' && m.key !== 'settings').map(
      (m) => [m.key, ALL_ACTIONS] as [PermissionModule, PermissionAction[]],
    ),
  ).concat(grant([['settings', VIEW]])),
  production_manager: grant([
    ['production', ALL_ACTIONS],
    ['formulas', RW],
    ['raw_materials', RW],
    ['products', RW],
    ['inventory', RW],
    ['purchases', VIEW],
    ['suppliers', VIEW],
    ['reports', VIEW],
  ]),
  accountant: grant([
    ['sales', RW],
    ['customers', RW],
    ['purchases', RW],
    ['suppliers', RW],
    ['expenses', ALL_ACTIONS],
    ['reports', VIEW],
    ['accounting', RW],
    ['inventory', VIEW],
    ['products', VIEW],
  ]),
  warehouse_manager: grant([
    ['inventory', ALL_ACTIONS],
    ['raw_materials', RW],
    ['products', RW],
    ['purchases', RW],
    ['suppliers', VIEW],
    ['reports', VIEW],
  ]),
  sales_manager: grant([
    ['pos', ALL_ACTIONS],
    ['sales', ALL_ACTIONS],
    ['customers', ALL_ACTIONS],
    ['products', VIEW],
    ['inventory', VIEW],
    ['reports', VIEW],
  ]),
  user: grant([['products', VIEW], ['customers', VIEW]]),
};

export function isPermission(value: unknown): value is Permission {
  if (typeof value !== 'string') return false;
  const [m, a] = value.split(':');
  return (
    PERMISSION_MODULES.some((x) => x.key === m) && (PERMISSION_ACTIONS as readonly string[]).includes(a)
  );
}

/**
 * الصلاحيات الفعلية: الدور المخصص (users.role_key ← جدول roles) يتقدّم على
 * الدور الجاهز ويحلّ محله — لا يُضاف فوقه، وإلا دور مخصص مقيِّد لا يقيّد شيئًا.
 * customRolePermissions: undefined = لا دور مخصص؛ مصفوفة (حتى فارغة) = دور
 * مخصص مُحسوم. صلاحيات المستخدم الإضافية تُضاف في الحالتين. admin يملك الكل.
 */
export function effectivePermissions(role: string, extra: unknown, customRolePermissions?: unknown): Set<Permission> {
  const base = Array.isArray(customRolePermissions)
    ? customRolePermissions.filter(isPermission)
    : (ROLE_PRESETS[role] ?? ROLE_PRESETS.user);
  const set = new Set<Permission>(base);
  if (Array.isArray(extra)) for (const p of extra) if (isPermission(p)) set.add(p);
  return set;
}

export function hasPermission(role: string, extra: unknown, permission: Permission, customRolePermissions?: unknown): boolean {
  if (role === 'admin') return true;
  return effectivePermissions(role, extra, customRolePermissions).has(permission);
}
