import { test, expect } from '@playwright/test';

// Phase1 extended golden (isolated test DB only).
test('GRN cross-family unit is rejected (no silent conversion)', async ({ request }) => {
  const sup = await request.get('/api/suppliers');
  const supData = await sup.json() as { data?: Array<{ id: string }> };
  const supplierId = supData.data?.[0]?.id;
  const mats = await request.get('/api/raw-materials');
  const matData = await mats.json() as { data?: Array<{ id: string }> };
  const itemId = matData.data?.[0]?.id;
  test.skip(!supplierId || !itemId, 'seed missing');
  // لتر = volume vs stock كجم = weight (known from test DB units)
  const res = await request.post('/api/goods-receipts', {
    data: {
      supplierId,
      currencyCode: 'USD',
      lines: [{ itemType: 'raw_material', itemId, unitId: 'f1b02146-f074-4328-a8ab-53ef519a33c2', quantity: 2, unitPrice: 5 }],
    },
  });
  console.log('[phase1] GRN cross status=' + res.status());
  expect([400, 409, 422]).toContain(res.status());
});

test('legacy PO keeps NULL currency (not auto-EGP)', async ({ request }) => {
  const r = await request.get('/api/purchase-orders?limit=100');
  expect(r.status()).toBe(200);
  const body = await r.json() as { data?: Array<{ poNumber?: string; currencyCode?: string | null }> };
  const legacy = body.data?.find((p) => p.poNumber === 'PO-2026-0001');
  console.log('[phase1] legacy ' + JSON.stringify(legacy));
  expect(legacy?.currencyCode ?? null).toBeNull();
});
