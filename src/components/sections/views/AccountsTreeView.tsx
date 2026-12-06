'use client';
import StatRow from '@/design/primitives/StatRow';

/**
 * شجرة الحسابات — المرحلة 1 من المحاسبة.
 * بتقرأ الوضع من settings (accounting_mode) وتعرض بطاقة تنبيه لو الوضع مبسط.
 * الأرصدة بتيجي من /api/accounting/accounts؛ وفي نسخة المعاينة الثابتة (مفيش API)
 * بتعرض الشجرة الافتراضية بأرصدة صفر مع لافتة واضحة إنها معاينة.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronLeft, Calculator, BookOpen, RefreshCw, ListTree, Scale, Users, Truck } from 'lucide-react';
import { Button, HeaderActionButton } from '@/design/primitives/Button';
import { StatCard } from '@/design/primitives/Card';
import { ACCOUNT_SEED } from '@/lib/accounting-chart-seed';
import OpeningBalancesModal from '../OpeningBalancesModal';
import PageHeader from '@/components/shell/PageHeader';
import DataTable from '@/design/primitives/table/DataTable';
import { StatusBadge } from '@/design/primitives/Badge';
import { NUM_CELL } from '@/design/primitives/table/numCell';
import { formatMoney } from '../money';

interface AccountNode {
  id: string;
  code: string;
  name: string;
  type: string;
  normalBalance: string;
  isPostable: boolean;
  isSystem: boolean;
  systemKey: string | null;
  balance: string;
  children: AccountNode[];
}

const TYPE_LABEL: Record<string, string> = {
  asset: 'أصول',
  liability: 'خصوم',
  equity: 'حقوق ملكية',
  revenue: 'إيرادات',
  expense: 'مصروفات',
};

const TYPE_TONE: Record<string, 'blue' | 'orange' | 'indigo' | 'green' | 'red'> = {
  asset: 'blue',
  liability: 'orange',
  equity: 'indigo',
  revenue: 'green',
  expense: 'red',
};

const money = (v: string) => formatMoney(v as string | number);

/** الشجرة الافتراضية كعرض احتياطي في المعاينة */
function seedTree(): AccountNode[] {
  const byCode = new Map<string, AccountNode>();
  for (const [code, name, type, normal, , systemKey, postable] of ACCOUNT_SEED) {
    byCode.set(code, {
      id: code,
      code,
      name,
      type,
      normalBalance: normal,
      isPostable: postable,
      isSystem: true,
      systemKey: systemKey ?? null,
      balance: '0.00',
      children: [],
    });
  }
  const roots: AccountNode[] = [];
  for (const [code, , , , parent] of ACCOUNT_SEED) {
    const node = byCode.get(code)!;
    if (parent && byCode.has(parent)) byCode.get(parent)!.children.push(node);
    else roots.push(node);
  }
  return roots;
}

export default function AccountsTreeView() {
  const [mode, setMode] = useState<'simple' | 'full' | null>(null);
  const [roots, setRoots] = useState<AccountNode[]>([]);
  const [totals, setTotals] = useState<{ ar: string; ap: string } | null>(null);
  const [preview, setPreview] = useState(false);
  const [openingOpen, setOpeningOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const r = await fetch('/api/settings?key=accounting_mode', { cache: 'no-store' });
        const j = (await r.json()) as { values?: Record<string, unknown> };
        if (alive) setMode(j?.values?.accounting_mode === 'full' ? 'full' : 'simple');
      } catch {
        // نسخة المعاينة الثابتة: مفيش API للقراءة، فبنعرض الشجرة كمعاينة بدل بطاقة التنبيه
        if (alive) {
          setMode('full');
          setPreview(true);
        }
      }
      try {
        const r = await fetch('/api/accounting/accounts', { cache: 'no-store' });
        const j = (await r.json()) as { success?: boolean; data?: { roots: AccountNode[]; totals: { ar: string; ap: string } } };
        if (alive && j?.success && j.data?.roots?.length) {
          setRoots(j.data.roots);
          setTotals(j.data.totals);
        } else if (alive) {
          setRoots(seedTree());
          setPreview(true);
        }
      } catch {
        if (alive) {
          setRoots(seedTree());
          setPreview(true);
        }
      }
      if (alive) setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, []);

  const count = useMemo(() => {
    let n = 0;
    const walk = (list: AccountNode[]) => list.forEach((a) => { n += 1; walk(a.children); });
    walk(roots);
    return n;
  }, [roots]);

  if (loading) {
    return (
      <div className="p-6 text-sm text-[color:var(--sys-text-3)]" dir="rtl">جاري تحميل شجرة الحسابات…</div>
    );
  }

  if (mode === 'simple') {
    return (
      <div className="p-4 md:p-6" dir="rtl">
        <div className="mx-auto max-w-2xl rounded-[var(--r-card)] border border-[color:var(--sys-border)] bg-[color:var(--sys-surface)] p-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-[var(--p-px-999)] bg-[color:var(--sys-surface-3)] text-[color:var(--sys-text-2)]">
            <Calculator size={26} />
          </div>
          <h1 className="text-lg font-bold text-[color:var(--sys-text)]">الوضع المحاسبي غير مفعّل</h1>
          <p className="mt-2 text-sm leading-6 text-[color:var(--sys-text-2)]">
            البرنامج شغال الآن على الوضع المبسط: حسابات العملاء والموردين وكشوف الحساب والتحصيل من غير مصطلحات محاسبية.
            لفتح شجرة الحسابات والقيود والتقارير، فعّل «الوضع المحاسبي» من الإعدادات.
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            <a
              href="/settings"
              className="inline-flex h-12 items-center gap-2 rounded-[var(--p-px-10)] bg-[color:var(--sys-text-2)] px-5 text-sm font-semibold text-[color:var(--sys-surface)]"
            >
              <BookOpen size={18} />
              افتح الإعدادات
            </a>
          </div>
        </div>
      </div>
    );
  }

  const sumRoots = (type: string) => roots.filter((r) => r.type === type).reduce((acc, r) => acc + Number(r.balance || 0), 0);

  type FlatNode = { node: AccountNode; depth: number };
  const flat: FlatNode[] = [];
  const walkVisible = (list: AccountNode[], depth: number) => {
    list.forEach((n) => {
      flat.push({ node: n, depth });
      if (n.children.length > 0 && !(collapsed[n.id] ?? false)) walkVisible(n.children, depth + 1);
    });
  };
  walkVisible(roots, 0);

  return (
    <div className="p-4 md:p-6" dir="rtl">
      <PageHeader
        icon={<ListTree />}
        title="شجرة الحسابات"
        subtitle={`${count} حساب — الأرصدة مجمعة لأعلى الشجرة`}
        actions={
          <>
            <HeaderActionButton label="الوضع المحاسبي" icon={<ListTree size={20} />} color="var(--sc)" colorLight="var(--sc)" index={1} active />
            <HeaderActionButton label="الأرصدة الافتتاحية" icon={<Scale size={20} />} color="var(--sc)" colorLight="var(--sc)" index={2} onClick={() => setOpeningOpen(true)} />
            <HeaderActionButton label="تحديث" icon={<RefreshCw size={20} />} color="var(--sc)" colorLight="var(--sc)" index={3} onClick={() => window.location.reload()} />
          </>
        }
      />

      {preview && (
        <div className="mb-4 rounded-[var(--r-control)] border border-[color:var(--sys-warning-soft)] bg-[color:var(--sys-warning-soft)] px-4 py-3 text-xs leading-6 text-[color:var(--sys-warning)]">
          نسخة المعاينة الثابتة: الأرصدة هنا من الشجرة الافتراضية مش من قاعدة البيانات. على قاعدة البيانات الحقيقية
          الأرصدة بتتحسب من أرصدة العملاء والموردين.
        </div>
      )}

      <StatRow>
        <StatCard label="حساب العملاء (1200)" value={money(totals?.ar ?? '0')} subtitle="مطابق لمجموع أرصدة العملاء في كشف الحساب" icon={<Users size={20} />} index={0} color="var(--sc)" colorLight="var(--sc)" />
        <StatCard label="حساب الموردون (2100)" value={money(totals?.ap ?? '0')} subtitle="مطابق لمجموع أرصدة الموردين" icon={<Truck size={20} />} index={1} color="var(--sc)" colorLight="var(--sc)" />
        <StatCard label="إجمالي الأصول" value={money(String(sumRoots('asset')))} subtitle="مجموع أرصدة حسابات الأصول" icon={<Scale size={20} />} index={2} color="var(--sc)" colorLight="var(--sc)" />
        <StatCard label="إجمالي الخصوم" value={money(String(sumRoots('liability')))} subtitle="مجموع أرصدة حسابات الخصوم" icon={<ListTree size={20} />} index={3} color="var(--sc)" colorLight="var(--sc)" />
      </StatRow>

      <DataTable<FlatNode>
        autoPaginate={false}
        data={flat}
        keyExtractor={(f) => f.node.id}
        rowWrapper={({ children, item }) => (
          <tr className={item.depth === 0 ? 'bg-[color:var(--sys-surface-2)] font-bold' : 'default-hover'}>{children}</tr>
        )}
        columns={[
          {
            key: 'toggle',
            header: '',
            render: ({ node }) =>
              node.children.length > 0 ? (
                <Button
                  bare
                  type="button"
                  className="h-7 w-7 shrink-0 rounded-[var(--r-chip)] text-[color:var(--sys-text-3)]"
                  onClick={() => setCollapsed((c) => ({ ...c, [node.id]: !(collapsed[node.id] ?? false) }))}
                  aria-label={(collapsed[node.id] ?? false) ? 'توسيع' : 'طي'}
                >
                  {(collapsed[node.id] ?? false) ? <ChevronLeft size={16} /> : <ChevronDown size={16} />}
                </Button>
              ) : null,
          },
          { key: 'code', header: 'الكود', align: 'start', render: ({ node }) => node.code },
          {
            key: 'name',
            header: 'الحساب',
            align: 'start',
            render: ({ node, depth }) => (
              <span style={{ paddingInlineStart: depth * 18 }} className={node.isPostable ? '' : 'text-[color:var(--sys-text-2)]'}>
                {node.name}
              </span>
            ),
          },
          { key: 'type', header: 'النوع', render: ({ node }) => <StatusBadge tone={TYPE_TONE[node.type] || 'neutral'} label={TYPE_LABEL[node.type] || node.type} /> },
          { key: 'balance', header: 'الرصيد', cellAlign: 'start', render: ({ node }) => <span className={NUM_CELL}>{money(node.balance)}</span> },
        ]}
      />

      <p className="mt-3 text-[var(--p-px-11)] text-[color:var(--sys-text-3)]">القيود المزدوجة تبدأ من المرحلة الثانية — الأرصدة الآن من حركات العملاء والموردين فقط.</p>
      <OpeningBalancesModal isOpen={openingOpen} onClose={() => setOpeningOpen(false)} onPosted={() => window.location.reload()} />
    </div>
  );
}
