import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { isolatedTenantRead } from '@/lib/isolated-tenant-read';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { TenantIdentity } from '@/saas/tenant-drizzle.mjs';
import { categories, expenses, paymentMethodEnum } from '@/db/schema';
import { and, eq, isNull, or, sql } from 'drizzle-orm';
import { journalEntries } from '@/db/schema';
import { getExpenseAccountRef, methodAccountKey, postEntry, reverseEntryBySource } from '@/lib/accounting-service';
import { localClientMode } from '@/saas/local-client-policy.mjs';

// Existing reversal logic is not safe for repeated edits. Block it until a
// transactional correction design and ledger reconciliation are verified.
function unsafeExpenseMutationBlocked() {
  return NextResponse.json({ success: false, error: 'تعديل وحذف المصروفات متوقفان مؤقتًا لحماية القيود المحاسبية' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
}

export const dynamic = 'force-dynamic';

// حذف مصروف محدد
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (localClientMode()) return unsafeExpenseMutationBlocked();
  try {
    const { id } = await params;
    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidPattern.test(id)) {
      return NextResponse.json(
        { success: false, error: 'معرّف المصروف غير صالح' },
        { status: 400 }
      );
    }

    const [existing] = await db.select({ id: expenses.id })
      .from(expenses)
      .where(eq(expenses.id, id));

    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'المصروف غير موجود' },
        { status: 404 }
      );
    }

    await db.transaction(async (tx) => {
      // عكس قيد المصروف الأصلي وأي قيد تعديل مرتبط بيه (بيتحط عليه وسم #id)
      await reverseEntryBySource(
        tx,
        { sourceType: 'expense', sourceId: id },
        { sourceType: 'expense_cancel', description: `حذف مصروف #${id}` }
      );
      const revisions = await tx
        .select({ id: journalEntries.id })
        .from(journalEntries)
        .where(
          and(
            eq(journalEntries.sourceType, 'expense_update'),
            eq(journalEntries.status, 'posted'),
            sql`${journalEntries.description} like ${'%#' + id}`
          )
        );
      for (const r of revisions) {
        await tx.update(journalEntries).set({ status: 'reversed' }).where(eq(journalEntries.id, r.id));
      }
      await tx.delete(expenses).where(eq(expenses.id, id));
    });

    return NextResponse.json({
      success: true,
      message: 'تم حذف المصروف بنجاح',
    });
  } catch (error) {
    console.error('Error deleting expense:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء حذف المصروف' },
      { status: 500 }
    );
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// قراءة مصروف واحد (لشاشة التعديل)
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return isolatedTenantRead(_request, '/api/expenses', (req, database, identity) => readDetail(req, { params }, database, identity), db);
}

async function readDetail(_request: NextRequest, { params }: { params: Promise<{ id: string }> }, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  const { id } = await params;
  if (!UUID.test(id)) return NextResponse.json({ success: false, error: 'معرّف المصروف غير صالح' }, { status: 400 });
  const [row] = await database
    .select({
      id: expenses.id,
      section: expenses.section,
      categoryId: identity ? categories.id : expenses.categoryId,
      amount: expenses.amount,
      expenseDate: expenses.expenseDate,
      description: expenses.description,
      referenceNumber: expenses.referenceNumber,
      paymentMethod: expenses.paymentMethod,
    })
    .from(expenses)
    .leftJoin(categories, identity ? and(eq(expenses.categoryId, categories.id), or(eq(categories.organizationId, identity.organizationId), isNull(categories.organizationId))) : eq(expenses.categoryId, categories.id))
    .where(and(eq(expenses.id, id), identity ? or(eq(expenses.organizationId, identity.organizationId), isNull(expenses.organizationId)) : undefined));
  if (!row) return NextResponse.json({ success: false, error: 'المصروف غير موجود' }, { status: 404 });
  return NextResponse.json({ success: true, data: row });
}

// تعديل مصروف
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (localClientMode()) return unsafeExpenseMutationBlocked();
  try {
    const { id } = await params;
    if (!UUID.test(id)) return NextResponse.json({ success: false, error: 'معرّف المصروف غير صالح' }, { status: 400 });
    const body = await request.json();
    const [existing] = await db.select({ id: expenses.id, section: expenses.section }).from(expenses).where(eq(expenses.id, id));
    if (!existing) return NextResponse.json({ success: false, error: 'المصروف غير موجود' }, { status: 404 });

    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json({ success: false, error: 'قيمة المصروف مطلوبة ويجب أن تكون أكبر من صفر' }, { status: 400 });
    }
    const pm = body.paymentMethod == null || body.paymentMethod === '' ? null : String(body.paymentMethod);
    if (pm !== null && !(paymentMethodEnum.enumValues as readonly string[]).includes(pm)) {
      return NextResponse.json({ success: false, error: 'طريقة الدفع غير صالحة' }, { status: 400 });
    }

    let categoryId: string | null = null;
    if (typeof body.categoryId === 'string' && UUID.test(body.categoryId)) {
      categoryId = body.categoryId;
    } else {
      const name = String(body.category || '').trim();
      if (name) {
        const [found] = await db
          .select({ id: categories.id })
          .from(categories)
          .where(and(eq(categories.type, 'expense'), eq(sql`lower(${categories.name}->>'ar')`, name.toLowerCase())))
          .limit(1);
        if (found) categoryId = found.id;
        else {
          const [created] = await db
            .insert(categories)
            .values({ name: { ar: name }, type: 'expense', section: existing.section, isActive: true })
            .returning({ id: categories.id });
          categoryId = created.id;
        }
      }
    }

    const updated = await db.transaction(async (tx) => {
      const [row] = await tx
        .update(expenses)
        .set({
          categoryId,
          amount: String(amount),
          ...(body.expenseDate ? { expenseDate: new Date(body.expenseDate) } : {}),
          description: typeof body.description === 'string' ? body.description : null,
          referenceNumber: typeof body.referenceNumber === 'string' ? body.referenceNumber : null,
          paymentMethod: pm as (typeof paymentMethodEnum.enumValues)[number] | null,
        })
        .where(eq(expenses.id, id))
        .returning();

      // تعديل المصروف = عكس القيد الأصلي + قيد جديد بالقيم المعدلة
      await reverseEntryBySource(
        tx,
        { sourceType: 'expense', sourceId: id },
        { sourceType: 'expense_cancel', description: `تعديل مصروف #${id}` }
      );
      const expenseAccount = await getExpenseAccountRef(tx, categoryId, String(body.category || '').trim());
      await postEntry(tx, {
        sourceType: 'expense_update',
        sourceId: null,
        description: `${row.description || 'مصروف'} #${id}`,
        date: row.expenseDate ?? new Date(),
        section: row.section ?? null,
        lines: [
          { account: expenseAccount, debit: amount },
          { account: methodAccountKey(pm), credit: amount },
        ],
      });
      return row;
    });
    return NextResponse.json({ success: true, data: updated, message: 'تم تعديل المصروف بنجاح' });
  } catch (error) {
    console.error('Error updating expense:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ أثناء تعديل المصروف' }, { status: 500 });
  }
}
