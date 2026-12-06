import { test, expect } from '@playwright/test';

/**
 * E2E — live API smoke checks.
 * Verifies the running Next.js app can reach PostgreSQL and returns the
 * standard `{ success, data }` envelope for the core ERP endpoints.
 */
test.describe('BRAVO ERP — live API smoke', () => {
  const endpoints = [
    '/api/products?limit=1',
    '/api/inventory/movements?limit=1',
    '/api/packaging?limit=1',
    '/api/pos/lookup?search=a',
    '/api/warehouses',
    '/api/warehouses/transfers?limit=1',
    '/api/warehouses/stocktakes?limit=1',
    '/api/purchase-orders?limit=1',
    '/api/goods-receipts?limit=1',
    '/api/purchases/summary',
    '/api/production-batches?limit=1',
    '/api/pos/shifts?section=detergents',
    '/api/pos/held?section=detergents',
    '/api/settings?key=pos.tax_percentage',
  ];

  test('E2E-7 | core APIs return success + data (DB reachable)', async ({ request }) => {
    for (const path of endpoints) {
      const res = await request.get(path);
      expect(res.status(), `${path} status`).toBe(200);
      const json = await res.json();
      expect(json.success, `${path} success`).toBe(true);
      expect(json.data, `${path} data`).toBeDefined();
    }
  });

  test('E2E-15 | protected endpoints reject requests without a session', async ({ request }) => {
    const res = await request.get('/api/formulas?limit=1');
    expect(res.status()).toBe(401);
    const json = await res.json();
    expect(json.success).toBe(false);
  });

  test('E2E-14 | production preview endpoint validates input', async ({ request }) => {
    const res = await request.post('/api/production-batches/preview', { data: {} });
    expect(res.status()).toBe(400);
    const json = await res.json();
    expect(json.success).toBe(false);
    expect(json.error).toBeTruthy();
  });
});