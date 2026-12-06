/**
 * أعمار ديون الموردين — تقديري.
 * مفيش dueDate ولا ربط دفعة بإيصال، فبنوزّع رصيد كل مورد على إيصالات الاستلام
 * الآجلة من الأحدث للأقدم، وأي باقي مش مغطّى بيتحط في الشريحة الأولى بوسم تقديري.
 */
import { sql } from 'drizzle-orm';
import type { DbExecutor } from './server-db';

export interface AgingRow {
  id: string;
  name: string;
  b0_30: string;
  b31_60: string;
  b61_90: string;
  b90p: string;
  total: string;
}

export async function getSupplierAging(tx: DbExecutor): Promise<AgingRow[]> {
  const res = await tx.execute(sql`
    with rec as (
      select g.supplier_id, g.receipt_date::date as d, g.total::numeric as amt,
             sum(g.total::numeric) over (partition by g.supplier_id order by g.receipt_date desc, g.id) as cum
      from goods_receipts g
      where g.is_credit and g.status <> 'cancelled'
    ),
    bal as (select id, name, balance::numeric as b from suppliers where balance > 0),
    alloc as (
      select bal.id, bal.name, bal.b, rec.d,
             greatest(0, least(rec.amt, bal.b - (rec.cum - rec.amt))) as allocated
      from bal join rec on rec.supplier_id = bal.id
    )
    select id, name,
           coalesce(sum(allocated) filter (where current_date - d <= 30), 0) as b0_30,
           coalesce(sum(allocated) filter (where current_date - d between 31 and 60), 0) as b31_60,
           coalesce(sum(allocated) filter (where current_date - d between 61 and 90), 0) as b61_90,
           coalesce(sum(allocated) filter (where current_date - d > 90), 0) as b90p,
           coalesce(sum(allocated), 0) as allocated,
           max(b) as balance
    from alloc group by id, name
    union all
    select s.id, s.name, 0, 0, 0, 0, 0, s.balance::numeric
    from suppliers s
    where s.balance > 0
      and not exists (select 1 from goods_receipts g where g.supplier_id = s.id and g.is_credit and g.status <> 'cancelled')
  `);
  const rows = (res as unknown as { rows: Record<string, string>[] }).rows || [];
  const nameOf = (n: unknown): string => {
    if (!n) return '';
    if (typeof n === 'string') return n;
    const o = n as { ar?: string; en?: string };
    return o.ar || o.en || '';
  };
  return rows.map((r) => {
    const balance = Number(r.balance || 0);
    const allocated = Number(r.allocated || 0);
    const rest = Math.max(0, balance - allocated);
    return {
      id: String(r.id),
      name: nameOf(r.name),
      b0_30: (Number(r.b0_30 || 0) + rest).toFixed(2),
      b31_60: Number(r.b31_60 || 0).toFixed(2),
      b61_90: Number(r.b61_90 || 0).toFixed(2),
      b90p: Number(r.b90p || 0).toFixed(2),
      total: balance.toFixed(2),
    };
  });
}
