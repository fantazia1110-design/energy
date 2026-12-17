import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { isolatedTenantRead } from '@/lib/isolated-tenant-read';
import { isolatedTenantMutation } from '@/lib/isolated-tenant-mutation';
import type { TenantIdentity } from '@/saas/tenant-drizzle.mjs';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { expenses, categories, paymentMethodEnum } from '@/db/schema';
import { eq, desc, sql, and, or, isNull, type SQL } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import { parseSectionValue } from '@/lib/api-section';
import { getExpenseAccountRef, methodAccountKey, postEntry } from '@/lib/accounting-service';

export const dynamic = 'force-dynamic';

// الحصول على قائمة المصروفات مع دعم الفلترة حسب القسم
export async function GET(request: NextRequest) {
  return isolatedTenantRead(request, '/api/expenses', readList, db);
}

async function readList(request: NextRequest, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const section = parseSectionValue(searchParams.get('section'));
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const limit = Math.min(500, Math.max(1, parseInt(searchParams.get('limit') || '100', 10) || 100));
    const offset = (page - 1) * limit;

    const conditions: SQL[] = [];
    if (identity) conditions.push(or(eq(expenses.organizationId, identity.organizationId), isNull(expenses.organizationId))!);
    if (section) conditions.push(eq(expenses.section, section));
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const expensesList = await database.select({
      id: expenses.id,
      section: expenses.section,
      categoryId: identity ? categories.id : expenses.categoryId,
      amount: expenses.amount,
      expenseDate: expenses.expenseDate,
      description: expenses.description,
      referenceNumber: expenses.referenceNumber,
      paymentMethod: expenses.paymentMethod,
      attachments: identity ? sql<null>`null::jsonb` : expenses.attachments,
      createdAt: expenses.createdAt,
      categoryName: categories.name,
    })
    .from(expenses)
    .leftJoin(categories, identity ? and(eq(expenses.categoryId, categories.id), or(eq(categories.organizationId, identity.organizationId), isNull(categories.organizationId))) : eq(expenses.categoryId, categories.id))
    .where(whereClause)
    .orderBy(desc(expenses.expenseDate))
    .limit(limit)
    .offset(offset);

    const countResult = await database.select({ count: sql<number>`count(*)` })
      .from(expenses)
      .where(whereClause);

    // مجموع المصروفات بنفس شروط الفلترة
    const sumResult = await database.select({ total: sql<string>`coalesce(sum(${expenses.amount}), 0)` })
      .from(expenses)
      .where(whereClause);

    const total = Number(countResult[0]?.count || 0);

    return NextResponse.json({
      success: true,
      data: expensesList,
      summary: { totalAmount: sumResult[0]?.total || '0' },
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error('Error fetching expenses:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب المصروفات' },
      { status: 500 }
    );
  }
}

// إضافة مصروف جديد
export async function POST(request: NextRequest) {
  return isolatedTenantMutation(request, '/api/expenses', null, createOne, db);
}

async function createOne(request: NextRequest, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  try {
    const body = await request.json();
    const { category, categoryId, amount, expenseDate, description, referenceNumber, paymentMethod, attachments } = body;
    const section = parseSectionValue(body.section);

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return NextResponse.json(
        { success: false, error: 'قيمة المصروف مطلوبة ويجب أن تكون أكبر من صفر' },
        { status: 400 }
      );
    }

    const allowedPaymentMethods: readonly string[] = paymentMethodEnum.enumValues;
    const normalizedPaymentMethod = paymentMethod == null || paymentMethod === '' ? null : String(paymentMethod);
    if (normalizedPaymentMethod !== null && !allowedPaymentMethods.includes(normalizedPaymentMethod)) {
      return NextResponse.json(
        { success: false, error: 'طريقة الدفع غير صالحة' },
        { status: 400 }
      );
    }

    if (!section) {
      return NextResponse.json(
        { success: false, error: 'القسم مطلوب (detergents أو cosmetics أو perfumes)' },
        { status: 400 }
      );
    }

    // التصنيف في قاعدة البيانات uuid FK؛ الواجهة ترسل الاسم العربي.
    // نحلّه إلى معرف حقيقي، وننشئ التصنيف أول مرة لو مش موجود (نفس نمط upsert في /api/categories).
    let resolvedCategoryId: string | null = null;
    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (identity && categoryId && (typeof categoryId !== 'string' || !uuidPattern.test(categoryId))) {
      return NextResponse.json({ success: false, error: 'تصنيف المصروف غير صالح' }, { status: 400 });
    }
    if (typeof categoryId === 'string' && uuidPattern.test(categoryId)) {
      if (identity) {
        const [found] = await database.select({ id: categories.id }).from(categories)
          .where(and(eq(categories.id, categoryId), eq(categories.type, 'expense'), eq(categories.isActive, true),
            or(eq(categories.organizationId, identity.organizationId), isNull(categories.organizationId)),
            or(eq(categories.section, section), isNull(categories.section)))).for('share').limit(1);
        if (!found) return NextResponse.json({ success: false, error: 'تصنيف المصروف غير موجود' }, { status: 400 });
      }
      resolvedCategoryId = categoryId;
    } else {
      const categoryName = String(category || '').trim();
      if (categoryName) {
        const [existing] = await database
          .select({ id: categories.id })
          .from(categories)
          .where(
            and(
              eq(categories.type, 'expense'),
              identity ? and(eq(categories.isActive, true), or(eq(categories.organizationId, identity.organizationId), isNull(categories.organizationId)), or(eq(categories.section, section), isNull(categories.section))) : undefined,
              eq(sql`lower(${categories.name}->>'ar')`, categoryName.toLowerCase())
            )
          )
          .limit(1);
        if (existing) {
          resolvedCategoryId = existing.id;
        } else {
          const [created] = await database
            .insert(categories)
            .values({
              ...(identity && { organizationId: identity.organizationId }),
              id: uuidv4(),
              name: { ar: categoryName },
              type: 'expense',
              section,
              isActive: true,
            })
            .returning();
          resolvedCategoryId = created.id;
        }
      }
    }

    // المصروف + قيده في نفس المعاملة: إما الاتنين ينجحوا أو يفشلوا
    const newExpense = await database.transaction(async (tx) => {
      const [created] = await tx
        .insert(expenses)
        .values({
          ...(identity && { organizationId: identity.organizationId, createdBy: identity.userId }),
          id: uuidv4(),
          section,
          categoryId: resolvedCategoryId,
          amount: String(numericAmount),
          expenseDate: expenseDate ? new Date(expenseDate) : new Date(),
          description,
          referenceNumber,
          paymentMethod: normalizedPaymentMethod as (typeof paymentMethodEnum.enumValues)[number] | null,
          attachments: attachments || [],
          createdAt: new Date(),
        })
        .returning();

      const expenseAccount = await getExpenseAccountRef(tx, resolvedCategoryId, String(category || '').trim());
      await postEntry(tx, {
        sourceType: 'expense',
        sourceId: created.id,
        ...(identity && { organizationId: identity.organizationId, createdBy: identity.userId }),
        description: description || 'مصروف',
        date: created.expenseDate ?? new Date(),
        section: section ?? null,
        lines: [
          { account: expenseAccount, debit: numericAmount },
          { account: methodAccountKey(normalizedPaymentMethod), credit: numericAmount },
        ],
      });
      return created;
    });

    return NextResponse.json({
      success: true,
      data: newExpense,
      message: 'تم إضافة المصروف بنجاح',
    });
  } catch (error) {
    console.error('Error creating expense:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء إضافة المصروف' },
      { status: 500 }
    );
  }
}
