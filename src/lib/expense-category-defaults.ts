import { v4 as uuidv4 } from 'uuid';
import { and, eq } from 'drizzle-orm';
import { db } from '@/db';
import { categories } from '@/db/schema';
import { EXF_COLORS } from '@/design/palette/screens/expenses';

/** تصنيفات المصروفات الابتدائية — تُزرع في قاعدة البيانات مرة واحدة فقط لو الجدول فاضي، وبعدها الإعدادات هي المصدر. */
const DEFAULT_EXPENSE_CATEGORIES = [
  { name: 'كهرباء', icon: 'Zap', color: EXF_COLORS.yellow500 },
  { name: 'مياه', icon: 'Droplet', color: EXF_COLORS.blue500 },
  { name: 'عمالة', icon: 'Users', color: EXF_COLORS.green600 },
  { name: 'نقل', icon: 'Truck', color: EXF_COLORS.violet500 },
  { name: 'إيجار', icon: 'Building', color: EXF_COLORS.slate500 },
  { name: 'صيانة', icon: 'Wrench', color: EXF_COLORS.orange500 },
  { name: 'تسويق', icon: 'Megaphone', color: EXF_COLORS.pink500 },
  { name: 'أخرى', icon: 'FileText', color: EXF_COLORS.slate500 },
];

export async function ensureDefaultExpenseCategories(): Promise<void> {
  const [any] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(and(eq(categories.type, 'expense'), eq(categories.isActive, true)))
    .limit(1);
  if (any) return;
  await db.insert(categories).values(
    DEFAULT_EXPENSE_CATEGORIES.map((c, i) => ({
      id: uuidv4(),
      name: { ar: c.name },
      type: 'expense',
      section: null,
      icon: c.icon,
      color: c.color,
      sortOrder: i,
      isActive: true,
    })),
  );
}
