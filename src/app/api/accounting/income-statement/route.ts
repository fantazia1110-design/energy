import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { sql } from 'drizzle-orm';
import { getSessionFromRequest } from '@/lib/auth';
import { incomeStatementTotals } from '@/lib/costing-integrity';
import { toFixed } from '@/lib/decimal';

export const dynamic = 'force-dynamic';

/** قائمة الدخل: إيرادات ومصروفات فترة، بصافي مبيعات ومجمل ربح وصافي ربح. */
export async function GET(request: NextRequest) {
  const session = await getSessionFromRequest(request.headers);
  if (!session) return NextResponse.json({ success: false, error: 'غير مصرح' }, { status: 401 });
  const params = request.nextUrl.searchParams;
  const from = params.get('from') || new Date(new Date().getFullYear(), 0, 1).toISOString().slice(0, 10);
  const to = params.get('to') || new Date().toISOString().slice(0, 10);
  const section = params.get('section');

  const rows = await db.execute(sql`
    select a.code, a.name, a.type, a.normal_balance,
           coalesce(sum(l.debit), 0) as d, coalesce(sum(l.credit), 0) as c
    from accounts a
    join journal_lines l on l.account_id = a.id
    join journal_entries e on e.id = l.entry_id
    where a.type in ('revenue', 'expense')
      and e.status in ('posted','reversed')
      and e.entry_date >= ${from}::date and e.entry_date < (${to}::date + interval '1 day')
      ${section ? sql`and e.section = ${section}` : sql``}
    group by a.id, a.code, a.name, a.type, a.normal_balance
    order by a.code
  `);
  const list = (rows as unknown as { rows: Array<{ code: string; type: string; d: string; c: string; normal_balance: string }> }).rows;
  // Returns (4200, debit-normal) are deducted from sales, not added to revenue.
  const t = incomeStatementTotals(list);
  return NextResponse.json({
    success: true,
    data: {
      from,
      to,
      rows: list,
      totals: {
        netSales: toFixed(t.netSales, 2),
        salesReturns: toFixed(t.salesReturns, 2),
        grossProfit: toFixed(t.grossProfit, 2),
        operatingExpenses: toFixed(t.operating, 2),
        netProfit: toFixed(t.netProfit, 2),
      },
    },
  });
}
