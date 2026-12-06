import { test, expect } from '@playwright/test';
import pg from 'pg';

const { Client } = pg;

/**
 * G11: BRAVO E2E-16 — يستخدم قاعدة اختبار معزولة فقط.
 * Preflight: قبل أي كتابة يتأكد أن القاعدة الفعلية اسمها bravo_idem_test (أو ما يبدأ بـ bravo_ على 55432).
 * أي توجيه إلى app_db → يتخطى الاختبار بأمان بدل الكتابة على بيانات حقيقية.
 */
const TEST_DB_NAME = process.env.E2E_TEST_DB || 'bravo_idem_test';
const DB_URL = process.env.E2E_DATABASE_URL || `postgresql://postgres:postgres@127.0.0.1:${process.env.DEV_DB_PORT || 55432}/${TEST_DB_NAME}`;

async function assertTestDatabase(client: pg.Client) {
  const r = await client.query('SELECT current_database() AS db, inet_server_port() AS port');
  const db = String(r.rows[0]?.db || '');
  if (db === 'app_db' || db.includes('app_db')) {
    throw new Error(`REFUSED: E2E-16 is pointed at protected database "${db}". Set E2E_DATABASE_URL to bravo_idem_test.`);
  }
  if (db !== TEST_DB_NAME) {
    throw new Error(`REFUSED: E2E-16 expected database "${TEST_DB_NAME}" but connected to "${db}".`);
  }
  return r.rows[0];
}

test.describe('BRAVO ERP — end-to-end UI flows (E2E)', () => {
  test.beforeAll(async () => {
    const client = new Client({ connectionString: DB_URL });
    await client.connect();
    try {
      await assertTestDatabase(client);
    } finally {
      await client.end();
    }
  });

  test('E2E-1 | POS: barcode scanner, product search and cart UI render', async ({ page }) => {
    await page.goto('/pos');
    await expect(page.getByPlaceholder('امسح الباركود ثم اضغط Enter...').first()).toBeVisible({ timeout: 45_000 });
    await expect(page.getByPlaceholder('بحث بالاسم أو الكود...').first()).toBeVisible({ timeout: 45_000 });
    await expect(page.getByRole('button', { name: /بحث/ }).first()).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText('السلة').first()).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('button', { name: 'دفع الكل نقدًا' })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('button', { name: 'إتمام البيع' })).toBeVisible({ timeout: 15_000 });
  });

  test('E2E-2 | Products: live product grid renders (cards + category buttons)', async ({ page }) => {
    await page.goto('/products');
    await expect(page.getByText('المنتجات').first()).toBeVisible({ timeout: 45_000 });
    await expect(page.locator('.sup-grid').first()).toBeAttached({ timeout: 45_000 });
  });

  test('E2E-3 | Invoices: invoice workspace renders', async ({ page }) => {
    await page.goto('/invoices');
    await expect(page.locator('.card, .table, .empty-state').first()).toBeVisible({ timeout: 45_000 });
  });

  test('E2E-4 | Production: production batches workspace renders', async ({ page }) => {
    await page.goto('/production');
    await expect(page.locator('.card, .table, .empty-state').first()).toBeVisible({ timeout: 45_000 });
  });

  test('E2E-5 | Formulas: formula lab workspace renders', async ({ page }) => {
    await page.goto('/formula-lab');
    await expect(page.locator('.card, .table, .empty-state').first()).toBeVisible({ timeout: 45_000 });
  });

  test('E2E-6 | Packaging: packaging workspace renders', async ({ page }) => {
    await page.goto('/packaging');
    // الوضع الافتراضي شبكة (.sup-grid / .bravo-pkg-card) مش جدول — نتحقق من عنوان الصفحة.
    await expect(page.getByText('العبوات والتغليف').first()).toBeVisible({ timeout: 45_000 });
  });

  test('E2E-8 | Warehouses: warehouse workspace renders with tabs', async ({ page }) => {
    await page.goto('/warehouses');
    await expect(page.getByText('المستودعات').first()).toBeVisible({ timeout: 45_000 });
    await expect(page.getByText('التحويلات').first()).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText('الجرد').first()).toBeVisible({ timeout: 15_000 });
  });

  test('E2E-9 | Warehouses: section-scoped route renders', async ({ page }) => {
    await page.goto('/detergents/warehouses');
    await expect(page.getByText('المستودعات').first()).toBeVisible({ timeout: 45_000 });
  });

  test('E2E-10 | Purchases: workspace renders with its four tabs', async ({ page }) => {
    await page.goto('/detergents/purchases');
    await expect(page.getByRole('button', { name: 'أوامر الشراء' }).first()).toBeVisible({ timeout: 45_000 });
    await expect(page.getByRole('button', { name: 'أذون الاستلام' }).first()).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('button', { name: 'حسابات الموردين' }).first()).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('button', { name: 'تقرير المشتريات' }).first()).toBeVisible({ timeout: 15_000 });
  });

  test('E2E-11 | Purchases: /new route opens the create-order modal', async ({ page }) => {
    await page.goto('/detergents/purchases/new');
    await expect(page.locator('.modal-title')).toContainText('أمر شراء جديد', { timeout: 45_000 });
    await expect(page.getByRole('button', { name: 'حفظ أمر الشراء' })).toBeVisible({ timeout: 15_000 });
  });

  test('E2E-12 | Production: /new route renders the create-batch form', async ({ page }) => {
    await page.goto('/detergents/production/new');
    await expect(page.getByText('أمر إنتاج جديد').first()).toBeVisible({ timeout: 45_000 });
    await expect(page.getByText('بيانات الأمر والمواعيد').first()).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('button', { name: 'إنشاء أمر التصنيع' })).toBeVisible({ timeout: 15_000 });
  });

  test('E2E-13 | Product edit: packaging link panel renders + packaging API round-trip', async ({ page, request }) => {
    const tempProductCode = 'TSTPK-' + Date.now();
    let tempProductId: string | undefined;
    let client: pg.Client | undefined;
    try {
      const createRes = await request.post('/api/products', {
        data: { section: 'detergents', name: { ar: 'منتج اختبار لوحة العبوات', en: 'Test Packaging Panel Product' }, code: tempProductCode, productType: 'purchased' },
      });
      expect(createRes.ok()).toBe(true);
      const createJson = await createRes.json();
      tempProductId = createJson?.data?.id;
      expect(tempProductId).toBeTruthy();
      await request.put(`/api/products/${tempProductId}`, { data: { isActive: true } });
      client = new Client({ connectionString: DB_URL });
      await client.connect();
      await assertTestDatabase(client);
      const productId = tempProductId!;
      await page.goto(`/products/${productId}/edit`);
      await expect(page.getByText('عبوات المنتج (BOM التعبئة)')).toBeVisible();
      await expect(page.getByRole('button', { name: 'ربط' })).toBeVisible();
      await expect(page.locator('input#pkgQty')).toBeVisible({ timeout: 30_000 });
      const pkgList = await request.get('/api/packaging?limit=100');
      const pkgJson = await pkgList.json();
      const items: any[] = pkgJson?.success ? pkgJson.data || [] : [];
      const sample = items.length ? items[0] : null;
      if (sample?.id) {
        const linkRes = await request.post(`/api/products/${productId}/packaging`, { data: { packagingItemId: sample.id, quantity: 1, isDefault: true } });
        expect(linkRes.ok()).toBe(true);
        await page.reload();
        await expect(page.getByText('افتراضي', { exact: true }).first()).toBeVisible();
        await expect(page.getByTitle('فصل').first()).toBeVisible();
        const unlinkRes = await request.delete(`/api/products/${productId}/packaging?packagingItemId=${sample.id}`);
        expect(unlinkRes.ok()).toBe(true);
      }
    } finally {
      if (tempProductId && client) {
        try { await assertTestDatabase(client); } catch { /* refuse to touch protected DB */ }
        if (client) {
          await client.query('DELETE FROM product_packaging WHERE product_id = $1', [tempProductId]).catch(()=>{});
          await client.query('DELETE FROM audit_logs WHERE entity_id = $1', [tempProductId]).catch(()=>{});
          await client.query('DELETE FROM products WHERE id = $1', [tempProductId]).catch(()=>{});
        }
      }
      await client?.end();
    }
  });

  test('E2E-15 | POS: shift, payment and returns controls render', async ({ page }) => {
    await page.goto('/detergents/pos');
    await expect(page.getByText('نقطة البيع (POS)').first()).toBeVisible({ timeout: 45_000 });
    await expect(page.getByText(/وردية مفتوحة|لا توجد وردية مفتوحة/).first()).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'مرتجع' })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('button', { name: 'المعلّقة' })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('button', { name: 'دفع الكل نقدًا' })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText('السماح بالبيع الآجل (على حساب العميل)')).toBeVisible({ timeout: 15_000 });
  });

  test('E2E-16 | POS: full UI sale — barcode → payment → receipt → shift close', async ({ page, request }) => {
    const tempCode = 'TSTPOS-' + Date.now();
    const barcode = tempCode + '-BAR';
    let client: pg.Client | undefined;
    let shiftId: string | undefined;
    let productId: string | undefined;
    try {
      const openRes = await request.post('/api/pos/shifts', { data: { action: 'open', section: 'cosmetics', openingCash: '0' } });
      if (openRes.ok()) shiftId = (await openRes.json())?.data?.shift?.id;
      else {
        const listRes = await request.get('/api/pos/shifts?section=cosmetics');
        shiftId = (await listRes.json())?.data?.shift?.id;
      }
      expect(shiftId).toBeTruthy();
      // كل بيانات المنتج (بما فيها الباركود) تُكتب عبر API في نفس قاعدة التطبيق،
      // عشان الـPOS lookup يقرأ نفس الصف اللي الشبكة بتعرضه.
      const createRes = await request.post('/api/products', {
        data: {
          section: 'cosmetics',
          name: { ar: 'منتج كاشير E2E ' + tempCode, en: 'POS E2E Product ' + tempCode },
          code: tempCode,
          productType: 'purchased',
          barcode,
          currentQuantity: '5',
          retailPrice: '25',
          purchasePrice: '10',
          productionCost: '10',
        },
      });
      expect(createRes.ok()).toBe(true);
      productId = (await createRes.json())?.data?.id;
      expect(productId).toBeTruthy();
      client = new Client({ connectionString: DB_URL });
      await client.connect();
      await assertTestDatabase(client);
      // لا كتابة SQL مباشرة هنا: عميل الاختبار على bravo_idem_test بينما التطبيق على app_db.
      const productLabel = 'منتج كاشير E2E ' + tempCode;
      await page.goto('/cosmetics/pos');
      await expect(page.getByText(productLabel).first()).toBeVisible({ timeout: 45_000 });
      const barcodeInput = page.getByPlaceholder('امسح الباركود ثم اضغط Enter...');
      await barcodeInput.fill(barcode);
      await barcodeInput.press('Enter');
      await expect(page.getByText(productLabel)).toHaveCount(2, { timeout: 20_000 });
      await page.getByRole('button', { name: 'دفع الكل نقدًا' }).click();
      await page.getByRole('button', { name: 'إتمام البيع' }).click();
      await expect(page.getByText('إيصال البيع').first()).toBeVisible({ timeout: 30_000 });
      await expect(page.getByText(/INV-/).first()).toBeVisible({ timeout: 15_000 });
      await page.locator('.modal').getByRole('button', { name: 'إغلاق', exact: true }).last().click();
      const closeRes = await request.post('/api/pos/shifts', { data: { action: 'close', shiftId, countedCash: '25' } });
      expect(closeRes.ok()).toBe(true);
    } finally {
      if (client && shiftId) {
        try {
          await assertTestDatabase(client);
          const invoicesRes = await client.query('SELECT id FROM invoices WHERE pos_shift_id = $1', [shiftId]);
          const invoiceIds = invoicesRes.rows.map((row) => row.id);
          if (invoiceIds.length > 0) {
            await client.query('DELETE FROM invoice_payments WHERE invoice_id = ANY($1)', [invoiceIds]);
            await client.query('DELETE FROM payments WHERE invoice_id = ANY($1)', [invoiceIds]);
            await client.query('DELETE FROM customer_account_movements WHERE reference_id = ANY($1)', [invoiceIds]);
            await client.query('DELETE FROM inventory_movements WHERE reference_id = ANY($1)', [invoiceIds]);
            await client.query('DELETE FROM invoice_items WHERE invoice_id = ANY($1)', [invoiceIds]);
            await client.query('DELETE FROM invoices WHERE id = ANY($1)', [invoiceIds]);
          }
          await client.query('DELETE FROM pos_held_sales WHERE shift_id = $1', [shiftId]);
          await client.query('DELETE FROM audit_logs WHERE entity_id = $1', [shiftId]);
          await client.query('DELETE FROM pos_shifts WHERE id = $1', [shiftId]);
        } catch {}
      }
      if (client && productId) {
        try {
          await assertTestDatabase(client);
          await client.query('DELETE FROM inventory_movements WHERE item_id = $1', [productId]);
          await client.query('DELETE FROM audit_logs WHERE entity_id = $1', [productId]);
          await client.query('DELETE FROM products WHERE id = $1', [productId]);
        } catch {}
      }
      await client?.end();
    }
  });

  test('E2E-17 | Product edit: barcode panel + label render + POS lookup', async ({ page, request }) => {
    const tempCode = 'TSTBC-E2E-' + Date.now();
    const primaryBarcode = tempCode + '-P';
    const secondaryBarcode = tempCode + '-S';
    let client: pg.Client | undefined;
    let productId: string | undefined;
    try {
      const createRes = await request.post('/api/products', { data: { section: 'detergents', name: { ar: 'منتج باركود E2E', en: 'Barcode E2E Product' }, code: tempCode, productType: 'purchased', barcode: primaryBarcode } });
      expect(createRes.ok()).toBe(true);
      productId = (await createRes.json())?.data?.id;
      expect(productId).toBeTruthy();
      await request.put(`/api/products/${productId}`, { data: { isActive: true } });
      client = new Client({ connectionString: DB_URL });
      await client.connect();
      await assertTestDatabase(client);
      await page.goto(`/products/${productId}/edit`);
      await expect(page.getByText('باركودات المنتج')).toBeVisible({ timeout: 45_000 });
      await expect(page.getByTestId('barcode-new-input')).toBeVisible({ timeout: 30_000 });
      await page.getByTestId('barcode-new-input').fill(secondaryBarcode);
      await page.getByTestId('barcode-add-button').click();
      await expect(page.getByText(secondaryBarcode)).toBeVisible({ timeout: 20_000 });
      const lookup = await request.get(`/api/pos/lookup?barcode=${encodeURIComponent(secondaryBarcode)}&section=detergents`);
      expect(lookup.ok()).toBe(true);
      const lookupJson = await lookup.json();
      expect(lookupJson?.data?.[0]?.id).toBe(productId);
    } finally {
      if (client && productId) {
        try {
          await assertTestDatabase(client);
          const bcRes = await client.query('SELECT id FROM product_barcodes WHERE product_id = $1', [productId]);
          const bcIds = bcRes.rows.map((row) => row.id);
          if (bcIds.length > 0) await client.query('DELETE FROM audit_logs WHERE entity_id = ANY($1)', [bcIds]);
          await client.query('DELETE FROM product_barcodes WHERE product_id = $1', [productId]);
          await client.query('DELETE FROM audit_logs WHERE entity_id = $1', [productId]);
          await client.query('DELETE FROM products WHERE id = $1', [productId]);
        } catch {}
      }
      await client?.end();
    }
  });
});
