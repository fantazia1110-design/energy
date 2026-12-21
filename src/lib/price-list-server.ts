/** تحقق خادمي من قائمة أسعار العميل — خطأ 400 واضح بدل خطأ FK 500. */
import { eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { priceLists } from '@/db/schema';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** يرجع رسالة خطأ عربية أو null لو القائمة صالحة/غير مطلوبة. */
export async function priceListAssignmentError(
  database: NodePgDatabase,
  priceListId: unknown,
  section?: string | null
): Promise<string | null> {
  if (priceListId === undefined || priceListId === null || priceListId === '') return null;
  if (typeof priceListId !== 'string' || !UUID.test(priceListId)) {
    return 'قائمة أسعار العميل غير صالحة';
  }
  const [list] = await database
    .select({ id: priceLists.id, section: priceLists.section })
    .from(priceLists)
    .where(eq(priceLists.id, priceListId))
    .limit(1);
  if (!list) return 'قائمة أسعار العميل غير موجودة';
  if (section && list.section && list.section !== section) {
    return 'قائمة أسعار العميل تخص قسماً آخر';
  }
  return null;
}
