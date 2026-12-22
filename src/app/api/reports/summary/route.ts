import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { invoices, invoiceItems, products, expenses, customers, salesReturns, salesReturnItems } from '@/db/schema';
import { eq, and, gte, lte, inArray, or, isNull, sql, type SQL, type Column } from 'drizzle-orm';
import { parseSectionValue } from '@/lib/api-section';
import { add, dec, mul, sub, div, toFixed, gt, type Dec } from '@/lib/decimal';
import { getSessionFromRequest } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const monthNames = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export async function GET(request: NextRequest) {
  try {
    // ملخص مالي: جلسة مطلوبة ونطاق المؤسسة على كل استعلام (صفوف قديمة بلا مؤسسة تبقى ظاهرة).
    const session = await getSessionFromRequest(request.headers);
    if (!session) {
      return NextResponse.json({ success: false, error: 'غير مصرح' }, { status: 401 });
    }
    const orgId = session.organizationId;
    const orgScope = (col: Column) => or(eq(col, orgId), isNull(col))!;
    const searchParams = request.nextUrl.searchParams;
    const section = parseSectionValue(searchParams.get('section'));
    // قسم مكتوب وغير صالح لا يعني «كل الأقسام» — وإلا ظهرت أرقام شاملة كأنها أرقام القسم.
    if (searchParams.get('section') && !section) {
      return NextResponse.json({ success: false, error: 'القسم غير صالح' }, { status: 400 });
    }
    const now = new Date();
    const from = searchParams.get('from')
      ? new Date(searchParams.get('from') as string)
      : startOfMonth(now);
    const to = searchParams.get('to') ? new Date(searchParams.get('to') as string) : now;
    if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to) {
      return NextResponse.json(
        { success: false, error: 'نطاق التاريخ غير صالح' },
        { status: 400 }
      );
    }
    const toEnd = new Date(to);
    toEnd.setHours(23, 59, 59, 999);

    // Phase 1d D9: الإيرادات المحققة تستبعد draft/cancelled؛ المرتجعات تُطرح من الصافي.
    // (invoice.profit لا يُعتمد هنا قبل إثباته — D8-Proof.)
    const invoiceConditions: SQL[] = [
      orgScope(invoices.organizationId),
      inArray(invoices.status, ['confirmed', 'paid', 'partially_paid']),
      gte(invoices.invoiceDate, from),
      lte(invoices.invoiceDate, toEnd),
    ];
    if (section) invoiceConditions.push(eq(invoices.section, section));

    const expenseConditions: SQL[] = [
      orgScope(expenses.organizationId),
      gte(expenses.expenseDate, from),
      lte(expenses.expenseDate, toEnd),
    ];
    if (section) expenseConditions.push(eq(expenses.section, section));

    const [expensesList, customerCount] = await Promise.all([
      db.select({ id: expenses.id, amount: expenses.amount, description: expenses.description, expenseDate: expenses.expenseDate }).from(expenses).where(and(...expenseConditions)),
      db
        .select({ count: sql<number>`count(*)` })
        .from(customers)
        .where(section ? and(eq(customers.isActive, true), eq(customers.section, section), orgScope(customers.organizationId)) : and(eq(customers.isActive, true), orgScope(customers.organizationId))),
    ]);

    // Phase 1d D9: مرتجعات نفس الفترة (تُطرح من صافي المبيعات).
    const returnConditions: SQL[] = [orgScope(salesReturns.organizationId), eq(salesReturns.status, 'confirmed'), gte(salesReturns.returnDate, from), lte(salesReturns.returnDate, toEnd)];
    if (section) returnConditions.push(eq(salesReturns.section, section));

    const invoicesList = await db.select({ id: invoices.id, invoiceDate: invoices.invoiceDate, total: invoices.total, profit: invoices.profit, costTotal: invoices.costTotal }).from(invoices).where(and(...invoiceConditions));
  const returnsList = await db
    .select({ returnDate: salesReturns.returnDate, total: salesReturns.total })
    .from(salesReturns)
    .where(and(...returnConditions));
  // الحسابات المالية الداخلية بدقة عشرية: لا اعتماد على تقريب العرض.
  const returnsTotalD = returnsList.reduce<Dec>((sum, r) => add(sum, dec(r.total || '0')), 0n);
  const grossSalesD = invoicesList.reduce<Dec>((sum, invoice) => add(sum, dec(invoice.total || '0')), 0n);
  const totalSalesD = sub(grossSalesD, returnsTotalD);
  const totalCostD = expensesList.reduce<Dec>((sum, expense) => add(sum, dec(expense.amount || '0')), 0n);
  // COGS: تكلفة البضاعة المباعة المخزنة في الفواتير (costTotal) ناقص تكلفة المرتجعات المخزنة في بنود المرتجع.
  // لا يغيّر هذا السلوك التاريخي لـ totalCost (المصروفات) — يُضاف كعنصر مستقل.
  // نفس أساس returnsTotal: مرتجعات الفترة/القسم كلها، حتى لو فاتورتها الأصلية
  // قبل الفترة — وإلا طُرحت إيرادات المرتجع دون تكلفته فانخفض الربح خطأً.
  const returnCogsRows = await db
    // Unit cost from the original invoice item: legacy return rows stored
    // line-total cost in costAtTime, so qty x that double-counted.
    .select({
      costAtTime: sql<string>`coalesce(${invoiceItems.costAtTime}, ${salesReturnItems.costAtTime})`,
      quantity: salesReturnItems.quantity,
      productId: salesReturnItems.productId,
      total: salesReturnItems.total,
    })
    .from(salesReturnItems)
    .innerJoin(salesReturns, eq(salesReturnItems.returnId, salesReturns.id))
    .leftJoin(invoiceItems, eq(salesReturnItems.invoiceItemId, invoiceItems.id))
    .where(and(...returnConditions));
  const returnsCogsD = returnCogsRows.reduce<Dec>((sum, r) => add(sum, mul(dec(r.quantity || '0'), dec(r.costAtTime || '0'))), 0n);
  const invoicesCostD = invoicesList.reduce<Dec>((sum, i) => add(sum, dec(i.costTotal || '0')), 0n);
  const cogsRaw = sub(invoicesCostD, returnsCogsD);
  const cogsTotalD = cogsRaw < 0n ? 0n : cogsRaw;
  const grossProfitD = sub(totalSalesD, add(totalCostD, cogsTotalD));
  const returnsTotal = Number(toFixed(returnsTotalD, 4));
  const grossSales = Number(toFixed(grossSalesD, 4));
  const totalSales = Number(toFixed(totalSalesD, 4));
  const totalCost = Number(toFixed(totalCostD, 4));
  const returnsCogs = Number(toFixed(returnsCogsD, 4));
  const cogsTotal = Number(toFixed(cogsTotalD, 4));
  const grossProfit = Number(toFixed(grossProfitD, 4));
  const profitMargin = gt(totalSalesD, 0n) ? Number(toFixed(div(mul(grossProfitD, dec('100')), totalSalesD), 6)) : 0;

  const invoiceIds = invoicesList.map((invoice) => invoice.id);
    const itemRows =
      invoiceIds.length > 0
        ? await db
            .select({
              productId: invoiceItems.productId,
              quantity: invoiceItems.quantity,
              total: invoiceItems.total,
              productName: products.name,
            })
            .from(invoiceItems)
            .leftJoin(products, and(eq(invoiceItems.productId, products.id), orgScope(products.organizationId)))
            .where(inArray(invoiceItems.invoiceId, invoiceIds))
        : [];

    const productMap = new Map<
      string,
      { name: { ar: string; en?: string } | null; quantity: number; revenue: Dec }
    >();
    let totalUnitsSold = 0;
    for (const row of itemRows) {
      const entry = productMap.get(row.productId) || {
        name: row.productName,
        quantity: 0,
        revenue: 0n,
      };
      const quantity = Number(row.quantity || 0);
      entry.quantity += quantity;
      totalUnitsSold += quantity;
      entry.revenue = add(entry.revenue, dec(row.total || '0'));
      productMap.set(row.productId, entry);
    }
    // المرتجعات تنقص الكمية والإيراد من «الأكثر مبيعًا» كما تنقص صافي المبيعات.
    for (const row of returnCogsRows) {
      const entry = productMap.get(row.productId);
      const quantity = Number(row.quantity || 0);
      totalUnitsSold -= quantity;
      if (!entry) continue;
      entry.quantity -= quantity;
      entry.revenue = sub(entry.revenue, dec(row.total || '0'));
    }
    const topProducts = Array.from(productMap.values())
      .filter((p) => p.quantity > 0 || p.revenue > 0n)
      .sort((a, b) => (a.revenue > b.revenue ? -1 : a.revenue < b.revenue ? 1 : 0))
      .slice(0, 10)
      .map((p) => ({ ...p, revenue: Number(toFixed(p.revenue, 4)) }));

    const months: { key: string; label: string; from: Date; to: Date }[] = [];
    for (let offset = 5; offset >= 0; offset -= 1) {
      const start = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const end = new Date(now.getFullYear(), now.getMonth() - offset + 1, 0, 23, 59, 59, 999);
      months.push({
        key: `${start.getFullYear()}-${start.getMonth() + 1}`,
        label: monthNames[start.getMonth()],
        from: start,
        to: end,
      });
    }

    const monthlyConditions: SQL[] = [
      orgScope(invoices.organizationId),
      inArray(invoices.status, ['confirmed', 'paid', 'partially_paid']),
      gte(invoices.invoiceDate, months[0].from),
    ];
    if (section) monthlyConditions.push(eq(invoices.section, section));
    const monthlyInvoices = await db
      .select({ invoiceDate: invoices.invoiceDate, total: invoices.total })
      .from(invoices)
      .where(and(...monthlyConditions));

    const monthlyExpenseConditions: SQL[] = [orgScope(expenses.organizationId), gte(expenses.expenseDate, months[0].from)];
    if (section) monthlyExpenseConditions.push(eq(expenses.section, section));
    const monthlyExpenses = await db
      .select({ expenseDate: expenses.expenseDate, amount: expenses.amount })
      .from(expenses)
      .where(and(...monthlyExpenseConditions));

    const monthlyReturns = await db
      .select({ returnDate: salesReturns.returnDate, total: salesReturns.total })
      .from(salesReturns)
      .where(
        and(
          orgScope(salesReturns.organizationId),
          eq(salesReturns.status, 'confirmed'),
          gte(salesReturns.returnDate, months[0].from),
          section ? eq(salesReturns.section, section) : undefined,
        ),
      );

    const salesData = months.map((month) => {
      const grossD = monthlyInvoices
        .filter((invoice) => {
          const date = new Date(invoice.invoiceDate);
          return date >= month.from && date <= month.to;
        })
        .reduce<Dec>((sum, invoice) => add(sum, dec(invoice.total || '0')), 0n);
      const retD = monthlyReturns
        .filter((r) => {
          const date = new Date(r.returnDate);
          return date >= month.from && date <= month.to;
        })
        .reduce<Dec>((sum, r) => add(sum, dec(r.total || '0')), 0n);
      const salesD = sub(grossD, retD);
      const costD = monthlyExpenses
        .filter((expense) => {
          const date = new Date(expense.expenseDate);
          return date >= month.from && date <= month.to;
        })
        .reduce<Dec>((sum, expense) => add(sum, dec(expense.amount || '0')), 0n);
      return {
        month: month.label,
        sales: Number(toFixed(salesD, 4)),
        cost: Number(toFixed(costD, 4)),
      };
    });

    return NextResponse.json({
      success: true,
      data: {
        stats: {
          totalSales,
          grossSales,
          netSales: totalSales,
          returnsTotal,
          returnsCogs,
          cogsTotal,
          totalCost,
          totalExpenses: totalCost,
          grossProfit,
          profitMargin,
          totalInvoices: invoicesList.length,
          totalCustomers: Number(customerCount[0]?.count || 0),
          totalUnitsSold,
        },
        salesData,
        topProducts,
        recentExpenses: expensesList
          .slice()
          .sort((a, b) => +new Date(b.expenseDate) - +new Date(a.expenseDate))
          .slice(0, 20)
          .map((expense) => ({
            id: expense.id,
            amount: expense.amount,
            description: expense.description,
            date: expense.expenseDate,
          })),
      },
    });
  } catch (error) {
    console.error('Error building report summary:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء إنشاء التقرير' },
      { status: 500 }
    );
  }
}
