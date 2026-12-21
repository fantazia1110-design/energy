import { and, eq, isNull, or } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { roles } from '@/db/schema';

/**
 * صلاحيات الدور المخصص للمستخدم (users.role_key ← roles.permissions).
 * يرجع undefined لو لا دور مخصص، ومصفوفة (قد تكون فارغة) لو الدور مُحسوم —
 * ولو المفتاح يشير لدور غير موجود يرجع [] (فشل مغلق، لا رجوع للدور الجاهز).
 */
export async function loadCustomRolePermissions(
  database: NodePgDatabase,
  roleKey: string | null | undefined,
  organizationId: string | null | undefined,
): Promise<string[] | undefined> {
  if (!roleKey) return undefined;
  const [custom] = await database
    .select({ permissions: roles.permissions })
    .from(roles)
    .where(and(
      eq(roles.key, roleKey),
      // بلا منظمة على المستخدم (وضع الشركة الواحدة) يُبحث بالمفتاح فقط.
      organizationId
        ? or(eq(roles.organizationId, organizationId), isNull(roles.organizationId))
        : undefined,
    ))
    .limit(1);
  return Array.isArray(custom?.permissions) ? custom.permissions : [];
}
