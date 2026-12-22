import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { sql } from 'drizzle-orm';
import { getSessionFromRequest } from '@/lib/auth';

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
      and e.status = 'posted'
      and e.entry_date >= ${from}::date and e.entry_date < (${to}::date + interval '1 day')
      ${section ? sql`and e.section = ${section}` : sql``}
    group by a.id, a.code, a.name, a.type, a.normal_balance
    order by a.code
  `);
  const list = (rows as unknown as { rows: Array<{ code: string; type: string; d: string; c: string; normal_balance: string }> }).rows;
  const natural = (r: { d: string; c: string; normal_balance: string }) =>
    r.normal_balance === 'credit' ? Number(r.c) - Number(r.d) : Number(r.d) - Number(r.c);
  const sumBy = (codes: string[]) => list.filter((r) => codes.includes(r.code)).reduce((s, r) => s + natural(r), 0);
  const revenue = list.filter((r) => r.type === 'revenue').reduce((s, r) => s + natural(r), 0);
  const expenses = list.filter((r) => r.type === 'expense').reduce((s, r) => s + natural(r), 0);
  const salesReturns = sumBy(['4200']);
  const cogs = sumBy(['5100']);
  const operating = expenses - cogs;
  const netSales = revenue - salesReturns;
  return NextResponse.json({
    success: true,
    data: {
      from,
      to,
      rows: list,
      totals: {
        netSales: netSales.toFixed(2),
        grossProfit: (netSales - cogs).toFixed(2),
        operatingExpenses: operating.toFixed(2),
        netProfit: (netSales - cogs - operating).toFixed(2),
      },
    },
  });
}
