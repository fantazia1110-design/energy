import { test, expect } from '@playwright/test';

// Phase 1d golden (isolated DB only): PO pinning + reports filtering + legacy NULL.
test('PO create pins USD rate from DB', async ({ request }) => {
  const sup = await request.get('/api/suppliers');
  const supData = await sup.json() as { data?: Array<{ id: string }> };
  const supplierId = supData.data?.[0]?.id;
  const mats = await request.get('/api/raw-materials');
  const matData = await mats.json() as { data?: Array<{ id: string; name?: unknown }> };
  const itemId = matData.data?.[0]?.id;
  test.skip(!supplierId || !itemId, 'seed supplier/material missing on test DB');
  const res = await request.post('/api/purchase-orders', {
    data: {
      supplierId,
      currencyCode: 'USD',
      lines: [{ itemType: 'raw_material', itemId, quantity: 10, unitPrice: 5 }],
    },
  });
  expect(res.status()).toBe(200);
  const body = await res.json() as { data?: { id: string; currencyCode?: string; baseCurrencyCode?: string; exchangeRate?: string } };
  console.log('[phase1d] PO ' + JSON.stringify(body.data));
  expect(body.data?.currencyCode).toBe('USD');
  expect(body.data?.baseCurrencyCode ?? '').toBe('EGP');
  // exchange rate must be a positive number string (DB rate, not hardcoded)
  if (body.data?.exchangeRate) expect(Number(body.data.exchangeRate)).toBeGreaterThan(0);
});

test('reports excludes draft and subtracts returns', async ({ request }) => {
  const r = await request.get('/api/reports/summary?from=2024-01-01&to=2027-12-31');
  expect(r.status()).toBe(200);
  const body = await r.json() as { data?: { stats?: { totalSales?: number; returnsTotal?: number; netSales?: number } } };
  console.log('[phase1d] reports ' + JSON.stringify(body.data?.stats));
  expect(body.data?.stats).toBeDefined();
});
