'use client';

import { useCallback, useEffect, useState } from 'react';
import { getLocalizedName } from '@/lib/localization';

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
  inventory: { value: number; rawValue: number; productValue: number; lowStock: number; items: number };
  production: { running: number; completed: number; total: number };
}

const sum = (rows: unknown[], key: string) =>
  rows.reduce<number>((total, row) => total + (Number((row as Record<string, unknown>)?.[key]) || 0), 0);

const rowsOf = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value) ? (value as Record<string, unknown>[]) : [];

/** قيمة المخزون بالتكلفة: كمية × سعر التكلفة/الشراء. */
const stockValue = (rows: unknown[], priceKeys: string[]) =>
  rows.reduce<number>((total, row) => {
    const quantity = Number((row as Record<string, unknown>).currentQuantity) || 0;
    const price = priceKeys.reduce((found, key) => found || Number((row as Record<string, unknown>)[key]) || 0, 0);
    return total + quantity * price;
  }, 0);

const lowStockCount = (rows: unknown[]) =>
  rows.filter((row) => {
    const current = Number((row as Record<string, unknown>).currentQuantity) || 0;
    const min = Number((row as Record<string, unknown>).minStock) || 0;
    return min > 0 && current <= min;
  }).length;

export function useSectionInsights(sectionId: string) {
  const [insights, setInsights] = useState<SectionInsights | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const query = `section=${encodeURIComponent(sectionId)}`;

    const get = async (url: string) => {
      const response = await fetch(url, { signal: controller.signal, cache: 'no-store' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const json = (await response.json()) as Record<string, unknown>;
      if (json?.success === false) throw new Error(String(json.error || 'API error'));
      return json;
    };

    (async () => {
      setLoading(true);
      setError(false);
      const [report, purchases, expenses, debts, rawMaterials, products, batches] = await Promise.allSettled([
        get(`/api/reports/summary?${query}`),
        get(`/api/purchases/summary?${query}`),
        get(`/api/expenses?${query}&limit=1`),
        get(`/api/debts?${query}`),
        get(`/api/raw-materials?${query}&limit=100`),
        get(`/api/products?${query}&limit=100`),
        get(`/api/production-batches?${query}&limit=100`),
      ]);

      const settled = [report, purchases, expenses, debts, rawMaterials, products, batches];
      const reportData = (report.status === 'fulfilled' ? report.value?.data ?? {} : {}) as Record<string, unknown>;
      const reportStats = (reportData.stats ?? {}) as Record<string, unknown>;
      const purchaseRows = purchases.status === 'fulfilled' ? rowsOf(purchases.value?.data) : [];
      const debtRows = debts.status === 'fulfilled' ? rowsOf(debts.value?.data) : [];
      const rawRows = rawMaterials.status === 'fulfilled' ? rowsOf(rawMaterials.value?.data) : [];
      const productRows = products.status === 'fulfilled' ? rowsOf(products.value?.data) : [];
      const batchRows = batches.status === 'fulfilled' ? rowsOf(batches.value?.data) : [];
      const expenseSummary = (expenses.status === 'fulfilled' ? expenses.value?.summary ?? {} : {}) as Record<string, unknown>;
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
          rawValue: stockValue(rawRows, ['currentPrice']),
          productValue: stockValue(productRows, ['productionCost', 'purchasePrice']),
          value: stockValue(rawRows, ['currentPrice']) + stockValue(productRows, ['productionCost', 'purchasePrice']),
          lowStock: lowStockCount(rawRows) + lowStockCount(productRows),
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
        setError(settled.every((result) => result.status === 'rejected'));
        setLoading(false);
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
