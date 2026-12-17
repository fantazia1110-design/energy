'use client';

import { useCallback, useEffect, useState } from 'react';
import { getLocalizedName } from '@/lib/localization';
import { loadSectionInsightsSources } from '@/lib/section-insights-loader.mjs';
import { estimateStockValue, countLowStock } from '@/lib/section-inventory-estimate.mjs';
import type { SectionId } from '@/config/sections';

/** مؤشرات لوحة التحكم — تُحسب من واجهات البرنامج الموجودة، لا من أرقام تجريبية. */
export interface SectionInsights {
  sales: {
    net: number;
    profit: number;
    margin: number;
    invoices: number;
    units: number;
    monthly: { month: string; sales: number; cost: number }[];
    topProducts: { name: string; quantity: number; revenue: number }[];
  };
  purchases: {
    received: number;
    paid: number;
    balances: number;
    suppliers: number;
    orders: number;
  };
  expenses: number;
  debts: { total: number; overdue: number; customers: number };
  inventory: { value: number | null; rawValue: number | null; productValue: number | null; lowStock: number | null; items: number };
  production: { running: number; completed: number; total: number };
}

const sum = (rows: unknown[], key: string) =>
  rows.reduce<number>((total, row) => total + (Number((row as Record<string, unknown>)?.[key]) || 0), 0);

const rowsOf = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value) ? (value as Record<string, unknown>[]) : [];

export function useSectionInsights(sectionId: SectionId) {
  const [insights, setInsights] = useState<SectionInsights | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    (async () => {
      setLoading(true);
      setError(false);
      setInsights(null);
      try {
      const { report, purchases, expenses, debts, rawMaterials, products, batches } = await loadSectionInsightsSources(sectionId, {signal: controller.signal});
      const reportData = report.data as Record<string, unknown>;
      const reportStats = reportData.stats as Record<string, unknown>;
      const purchaseRows = rowsOf(purchases.data);
      const debtRows = rowsOf(debts.data);
      const rawRows = rowsOf(rawMaterials.data);
      const productRows = rowsOf(products.data);
      const batchRows = rowsOf(batches.data);
      const expenseSummary = expenses.summary as Record<string, unknown>;
      const monthly = rowsOf(reportData.salesData).slice(-6).map((row) => ({
        month: String(row.month ?? ''),
        sales: Number(row.sales) || 0,
        cost: Number(row.cost) || 0,
      }));
      const topProducts = rowsOf(reportData.topProducts).slice(0, 5).map((product) => ({
        name: getLocalizedName(product.name as { ar: string; en?: string; fr?: string } | string),
        quantity: Number(product.quantity) || 0,
        revenue: Number(product.revenue) || 0,
      }));

      const rawValue = estimateStockValue(rawRows, ['currentPrice']);
      const productValue = estimateStockValue(productRows, ['productionCost', 'purchasePrice']);
      const rawLow = countLowStock(rawRows), productLow = countLowStock(productRows);
      const next: SectionInsights = {
        sales: {
          net: Number(reportStats.netSales) || 0,
          profit: Number(reportStats.grossProfit) || 0,
          margin: Number(reportStats.profitMargin) || 0,
          invoices: Number(reportStats.totalInvoices) || 0,
          units: Number(reportStats.totalUnitsSold) || 0,
          monthly,
          topProducts,
        },
        purchases: {
          received: sum(purchaseRows, 'totalReceived'),
          paid: sum(purchaseRows, 'totalPaid'),
          balances: sum(purchaseRows, 'balance'),
          suppliers: purchaseRows.length,
          orders: sum(purchaseRows, 'ordersCount'),
        },
        expenses: Number(expenseSummary.totalAmount) || 0,
        debts: {
          total: sum(debtRows, 'remainingDebt'),
          overdue: debtRows.filter((row) => row.status === 'warning' || row.status === 'critical').length,
          customers: debtRows.length,
        },
        inventory: {
          rawValue, productValue,
          value: rawValue === null || productValue === null ? null : rawValue + productValue,
          lowStock: rawLow === null || productLow === null ? null : rawLow + productLow,
          items: rawRows.length + productRows.length,
        },
        production: {
          running: batchRows.filter((row) => row.status === 'in_progress').length,
          completed: batchRows.filter((row) => row.status === 'completed').length,
          total: batchRows.length,
        },
      };

      if (active) {
        setInsights(next);
        setError(false);
        setLoading(false);
      }
      } catch {
        if (active && !controller.signal.aborted) {
          setInsights(null);
          setError(true);
          setLoading(false);
        }
      }
    })();

    return () => {
      active = false;
      controller.abort();
    };
  }, [sectionId, reloadKey]);

  const retry = useCallback(() => setReloadKey((key) => key + 1), []);

  return { insights, loading, error, retry };
}
