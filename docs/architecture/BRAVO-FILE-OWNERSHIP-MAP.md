# BRAVO — File Ownership Map

One row per audited file. Logical owner describes CURRENT location, not a completed physical move. Complete consumers are recorded in source-audit.json edges.

| Path | Current responsibility | Lines |
|---|---|---:|
| `src/app/academy/[id]/page.tsx` | Next route entry | 15 |
| `src/app/academy/page.tsx` | Next route entry | 8 |
| `src/app/accounting/accounts/page.tsx` | Next route entry | 8 |
| `src/app/accounting/aging/page.tsx` | Next route entry | 8 |
| `src/app/accounting/balance-sheet/page.tsx` | Next route entry | 8 |
| `src/app/accounting/income-statement/page.tsx` | Next route entry | 8 |
| `src/app/accounting/journal/page.tsx` | Next route entry | 8 |
| `src/app/accounting/layout.tsx` | Next route entry | 9 |
| `src/app/accounting/ledger/page.tsx` | Next route entry | 8 |
| `src/app/accounting/page.tsx` | Next route entry | 9 |
| `src/app/accounting/trial-balance/page.tsx` | Next route entry | 8 |
| `src/app/api/academy/lessons/[id]/route.ts` | API adapter: academy | 56 |
| `src/app/api/academy/lessons/route.ts` | API adapter: academy | 60 |
| `src/app/api/accounting/accounts/route.ts` | API adapter: accounting | 82 |
| `src/app/api/accounting/aging/route.ts` | API adapter: accounting | 45 |
| `src/app/api/accounting/balance-sheet/route.ts` | API adapter: accounting | 48 |
| `src/app/api/accounting/income-statement/route.ts` | API adapter: accounting | 55 |
| `src/app/api/accounting/journal/route.ts` | API adapter: accounting | 118 |
| `src/app/api/accounting/ledger/route.ts` | API adapter: accounting | 64 |
| `src/app/api/accounting/opening/route.ts` | API adapter: accounting | 69 |
| `src/app/api/accounting/trial-balance/route.ts` | API adapter: accounting | 41 |
| `src/app/api/app-version/route.ts` | API adapter: app-version | 20 |
| `src/app/api/audit-logs/route.ts` | API adapter: audit-logs | 81 |
| `src/app/api/auth/can/route.ts` | API adapter: auth | 29 |
| `src/app/api/auth/csrf/route.ts` | API adapter: auth | 13 |
| `src/app/api/auth/login/route.ts` | API adapter: auth | 80 |
| `src/app/api/auth/logout/route.ts` | API adapter: auth | 20 |
| `src/app/api/auth/session/route.ts` | API adapter: auth | 31 |
| `src/app/api/auth/setup/route.ts` | API adapter: auth | 98 |
| `src/app/api/backups/analysis/route.ts` | API adapter: backups | 34 |
| `src/app/api/backups/log/route.ts` | API adapter: backups | 24 |
| `src/app/api/backups/restore/route.ts` | API adapter: backups | 132 |
| `src/app/api/backups/snapshots/route.ts` | API adapter: backups | 22 |
| `src/app/api/backups/stats/route.ts` | API adapter: backups | 19 |
| `src/app/api/backups/verify/route.ts` | API adapter: backups | 112 |
| `src/app/api/books/[id]/download/route.ts` | API adapter: books | 22 |
| `src/app/api/books/[id]/route.ts` | API adapter: books | 54 |
| `src/app/api/books/route.ts` | API adapter: books | 83 |
| `src/app/api/categories/[id]/route.ts` | API adapter: categories | 168 |
| `src/app/api/categories/route.ts` | API adapter: categories | 124 |
| `src/app/api/currencies/[id]/route.ts` | API adapter: currencies | 115 |
| `src/app/api/currencies/route.ts` | API adapter: currencies | 80 |
| `src/app/api/currencies/sync/route.ts` | API adapter: currencies | 135 |
| `src/app/api/customers/[id]/payments/route.ts` | API adapter: customers | 217 |
| `src/app/api/customers/[id]/route.ts` | API adapter: customers | 146 |
| `src/app/api/customers/route.ts` | API adapter: customers | 124 |
| `src/app/api/debts/route.ts` | API adapter: debts | 131 |
| `src/app/api/expenses/[id]/route.ts` | API adapter: expenses | 175 |
| `src/app/api/expenses/route.ts` | API adapter: expenses | 184 |
| `src/app/api/formulas/[id]/route.ts` | API adapter: formulas | 156 |
| `src/app/api/formulas/route.ts` | API adapter: formulas | 149 |
| `src/app/api/goods-receipts/[id]/route.ts` | API adapter: goods-receipts | 26 |
| `src/app/api/goods-receipts/route.ts` | API adapter: goods-receipts | 88 |
| `src/app/api/health/route.ts` | API adapter: health | 14 |
| `src/app/api/inventory/adjust/route.ts` | API adapter: inventory | 44 |
| `src/app/api/inventory/movements/route.ts` | API adapter: inventory | 161 |
| `src/app/api/invoices/[id]/returns/route.ts` | API adapter: invoices | 146 |
| `src/app/api/invoices/[id]/route.ts` | API adapter: invoices | 206 |
| `src/app/api/invoices/route.ts` | API adapter: invoices | 211 |
| `src/app/api/notifications/route.ts` | API adapter: notifications | 75 |
| `src/app/api/packaging/[id]/route.ts` | API adapter: packaging | 239 |
| `src/app/api/packaging/route.ts` | API adapter: packaging | 204 |
| `src/app/api/pos/held/[id]/route.ts` | API adapter: pos | 46 |
| `src/app/api/pos/held/route.ts` | API adapter: pos | 49 |
| `src/app/api/pos/lookup/route.ts` | API adapter: pos | 98 |
| `src/app/api/pos/shifts/[id]/route.ts` | API adapter: pos | 29 |
| `src/app/api/pos/shifts/route.ts` | API adapter: pos | 126 |
| `src/app/api/pos/system-customer/route.ts` | API adapter: pos | 30 |
| `src/app/api/production-batches/[id]/availability/route.ts` | API adapter: production-batches | 47 |
| `src/app/api/production-batches/[id]/purchase-orders/route.ts` | API adapter: production-batches | 151 |
| `src/app/api/production-batches/[id]/route.ts` | API adapter: production-batches | 401 |
| `src/app/api/production-batches/preview/route.ts` | API adapter: production-batches | 59 |
| `src/app/api/production-batches/route.ts` | API adapter: production-batches | 207 |
| `src/app/api/products/[id]/barcodes/[barcodeId]/route.ts` | API adapter: products | 85 |
| `src/app/api/products/[id]/barcodes/route.ts` | API adapter: products | 87 |
| `src/app/api/products/[id]/packaging/route.ts` | API adapter: products | 185 |
| `src/app/api/products/[id]/route.ts` | API adapter: products | 236 |
| `src/app/api/products/route.ts` | API adapter: products | 229 |
| `src/app/api/purchase-orders/[id]/route.ts` | API adapter: purchase-orders | 128 |
| `src/app/api/purchase-orders/route.ts` | API adapter: purchase-orders | 81 |
| `src/app/api/purchases/summary/route.ts` | API adapter: purchases | 21 |
| `src/app/api/rates/route.ts` | API adapter: rates | 47 |
| `src/app/api/raw-material-form-options/route.ts` | API adapter: raw-material-form-options | 57 |
| `src/app/api/raw-materials/[id]/prices/route.ts` | API adapter: raw-materials | 110 |
| `src/app/api/raw-materials/[id]/route.ts` | API adapter: raw-materials | 314 |
| `src/app/api/raw-materials/route.ts` | API adapter: raw-materials | 305 |
| `src/app/api/reports/summary/route.ts` | API adapter: reports | 251 |
| `src/app/api/settings/route.ts` | API adapter: settings | 102 |
| `src/app/api/suppliers/[id]/account/route.ts` | API adapter: suppliers | 26 |
| `src/app/api/suppliers/[id]/payments/route.ts` | API adapter: suppliers | 114 |
| `src/app/api/suppliers/[id]/route.ts` | API adapter: suppliers | 173 |
| `src/app/api/suppliers/route.ts` | API adapter: suppliers | 167 |
| `src/app/api/units/[id]/route.ts` | API adapter: units | 152 |
| `src/app/api/units/route.ts` | API adapter: units | 84 |
| `src/app/api/units/sync/route.ts` | API adapter: units | 127 |
| `src/app/api/users/[id]/route.ts` | API adapter: users | 100 |
| `src/app/api/users/route.ts` | API adapter: users | 66 |
| `src/app/api/v1/audit/route.ts` | API adapter: v1 | 47 |
| `src/app/api/v1/control/runtime/route.ts` | API adapter: v1 | 50 |
| `src/app/api/v1/settings/route.ts` | API adapter: v1 | 501 |
| `src/app/api/warehouses/[id]/route.ts` | API adapter: warehouses | 85 |
| `src/app/api/warehouses/[id]/seed/route.ts` | API adapter: warehouses | 30 |
| `src/app/api/warehouses/route.ts` | API adapter: warehouses | 62 |
| `src/app/api/warehouses/stocktakes/[id]/post/route.ts` | API adapter: warehouses | 26 |
| `src/app/api/warehouses/stocktakes/[id]/route.ts` | API adapter: warehouses | 46 |
| `src/app/api/warehouses/stocktakes/route.ts` | API adapter: warehouses | 53 |
| `src/app/api/warehouses/transfers/route.ts` | API adapter: warehouses | 66 |
| `src/app/books/page.tsx` | Next route entry | 8 |
| `src/app/cosmetics/academy/[id]/page.tsx` | Next route entry | 15 |
| `src/app/cosmetics/academy/page.tsx` | Next route entry | 8 |
| `src/app/cosmetics/accounting/accounts/page.tsx` | Next route entry | 8 |
| `src/app/cosmetics/accounting/aging/page.tsx` | Next route entry | 8 |
| `src/app/cosmetics/accounting/balance-sheet/page.tsx` | Next route entry | 8 |
| `src/app/cosmetics/accounting/income-statement/page.tsx` | Next route entry | 8 |
| `src/app/cosmetics/accounting/journal/page.tsx` | Next route entry | 8 |
| `src/app/cosmetics/accounting/layout.tsx` | Next route entry | 9 |
| `src/app/cosmetics/accounting/ledger/page.tsx` | Next route entry | 8 |
| `src/app/cosmetics/accounting/page.tsx` | Next route entry | 9 |
| `src/app/cosmetics/accounting/trial-balance/page.tsx` | Next route entry | 8 |
| `src/app/cosmetics/books/page.tsx` | Next route entry | 8 |
| `src/app/cosmetics/customers/[id]/edit/page.tsx` | Next route entry | 15 |
| `src/app/cosmetics/customers/[id]/page.tsx` | Next route entry | 15 |
| `src/app/cosmetics/customers/[id]/payment/page.tsx` | Next route entry | 15 |
| `src/app/cosmetics/customers/[id]/statement/page.tsx` | Next route entry | 15 |
| `src/app/cosmetics/customers/page.tsx` | Next route entry | 7 |
| `src/app/cosmetics/debts/[id]/collect/page.tsx` | Next route entry | 13 |
| `src/app/cosmetics/debts/[id]/collect/view.tsx` | Next route entry | 9 |
| `src/app/cosmetics/debts/collect/page.tsx` | Next route entry | 7 |
| `src/app/cosmetics/debts/page.tsx` | Next route entry | 7 |
| `src/app/cosmetics/expenses/[id]/edit/page.tsx` | Next route entry | 15 |
| `src/app/cosmetics/expenses/new/page.tsx` | Next route entry | 7 |
| `src/app/cosmetics/expenses/page.tsx` | Next route entry | 7 |
| `src/app/cosmetics/formula-lab/drafts/page.tsx` | Next route entry | 7 |
| `src/app/cosmetics/formula-lab/filter-designs/page.tsx` | Next route entry | 28 |
| `src/app/cosmetics/formula-lab/page.tsx` | Next route entry | 7 |
| `src/app/cosmetics/formulas/[id]/edit/page.tsx` | Next route entry | 16 |
| `src/app/cosmetics/formulas/[id]/page.tsx` | Next route entry | 16 |
| `src/app/cosmetics/formulas/[id]/versions/page.tsx` | Next route entry | 15 |
| `src/app/cosmetics/formulas/categories/page.tsx` | Next route entry | 7 |
| `src/app/cosmetics/formulas/new/page.tsx` | Next route entry | 7 |
| `src/app/cosmetics/formulas/page.tsx` | Next route entry | 7 |
| `src/app/cosmetics/formulas/qualities/page.tsx` | Next route entry | 7 |
| `src/app/cosmetics/inventory/add/page.tsx` | Next route entry | 6 |
| `src/app/cosmetics/inventory/movements/page.tsx` | Next route entry | 6 |
| `src/app/cosmetics/inventory/page.tsx` | Next route entry | 7 |
| `src/app/cosmetics/invoices/[id]/page.tsx` | Next route entry | 15 |
| `src/app/cosmetics/invoices/new/page.tsx` | Next route entry | 6 |
| `src/app/cosmetics/invoices/page.tsx` | Next route entry | 7 |
| `src/app/cosmetics/packaging/new/page.tsx` | Next route entry | 7 |
| `src/app/cosmetics/packaging/page.tsx` | Next route entry | 7 |
| `src/app/cosmetics/page.tsx` | Next route entry | 62 |
| `src/app/cosmetics/pos/page.tsx` | Next route entry | 7 |
| `src/app/cosmetics/production/[id]/edit/page.tsx` | Next route entry | 15 |
| `src/app/cosmetics/production/[id]/page.tsx` | Next route entry | 15 |
| `src/app/cosmetics/production/new/page.tsx` | Next route entry | 6 |
| `src/app/cosmetics/production/page.tsx` | Next route entry | 7 |
| `src/app/cosmetics/products/[id]/edit/page.tsx` | Next route entry | 15 |
| `src/app/cosmetics/products/[id]/page.tsx` | Next route entry | 16 |
| `src/app/cosmetics/products/new/page.tsx` | Next route entry | 6 |
| `src/app/cosmetics/products/page.tsx` | Next route entry | 7 |
| `src/app/cosmetics/purchases/accounts/page.tsx` | Next route entry | 6 |
| `src/app/cosmetics/purchases/new/page.tsx` | Next route entry | 6 |
| `src/app/cosmetics/purchases/page.tsx` | Next route entry | 6 |
| `src/app/cosmetics/purchases/receipts/page.tsx` | Next route entry | 6 |
| `src/app/cosmetics/purchases/report/page.tsx` | Next route entry | 6 |
| `src/app/cosmetics/raw-materials/[id]/edit/page.tsx` | Next route entry | 13 |
| `src/app/cosmetics/raw-materials/[id]/edit/view.tsx` | Next route entry | 11 |
| `src/app/cosmetics/raw-materials/[id]/page.tsx` | Next route entry | 14 |
| `src/app/cosmetics/raw-materials/[id]/prices/page.tsx` | Next route entry | 14 |
| `src/app/cosmetics/raw-materials/new/page.tsx` | Next route entry | 6 |
| `src/app/cosmetics/raw-materials/page.tsx` | Next route entry | 7 |
| `src/app/cosmetics/raw-materials/prices/page.tsx` | Next route entry | 7 |
| `src/app/cosmetics/reports/[...type]/page.tsx` | Next route entry | 19 |
| `src/app/cosmetics/reports/page.tsx` | Next route entry | 7 |
| `src/app/cosmetics/sales/new/page.tsx` | Next route entry | 6 |
| `src/app/cosmetics/sales/page.tsx` | Next route entry | 7 |
| `src/app/cosmetics/settings/page.tsx` | Next route entry | 8 |
| `src/app/cosmetics/suppliers/[id]/edit/page.tsx` | Next route entry | 13 |
| `src/app/cosmetics/suppliers/[id]/edit/view.tsx` | Next route entry | 11 |
| `src/app/cosmetics/suppliers/[id]/materials/page.tsx` | Next route entry | 15 |
| `src/app/cosmetics/suppliers/[id]/page.tsx` | Next route entry | 14 |
| `src/app/cosmetics/suppliers/new/page.tsx` | Next route entry | 6 |
| `src/app/cosmetics/suppliers/page.tsx` | Next route entry | 7 |
| `src/app/cosmetics/warehouses/page.tsx` | Next route entry | 7 |
| `src/app/customers/[id]/edit/page.tsx` | Next route entry | 15 |
| `src/app/customers/[id]/page.tsx` | Next route entry | 15 |
| `src/app/customers/[id]/payment/page.tsx` | Next route entry | 15 |
| `src/app/customers/[id]/statement/page.tsx` | Next route entry | 15 |
| `src/app/customers/page.tsx` | Next route entry | 9 |
| `src/app/debts/[id]/collect/page.tsx` | Next route entry | 13 |
| `src/app/debts/[id]/collect/view.tsx` | Next route entry | 9 |
| `src/app/debts/collect/page.tsx` | Next route entry | 7 |
| `src/app/debts/page.tsx` | Next route entry | 7 |
| `src/app/design-system/page.tsx` | Next route entry | 8 |
| `src/app/detergents/academy/[id]/page.tsx` | Next route entry | 15 |
| `src/app/detergents/academy/page.tsx` | Next route entry | 8 |
| `src/app/detergents/accounting/accounts/page.tsx` | Next route entry | 8 |
| `src/app/detergents/accounting/aging/page.tsx` | Next route entry | 8 |
| `src/app/detergents/accounting/balance-sheet/page.tsx` | Next route entry | 8 |
| `src/app/detergents/accounting/income-statement/page.tsx` | Next route entry | 8 |
| `src/app/detergents/accounting/journal/page.tsx` | Next route entry | 8 |
| `src/app/detergents/accounting/layout.tsx` | Next route entry | 9 |
| `src/app/detergents/accounting/ledger/page.tsx` | Next route entry | 8 |
| `src/app/detergents/accounting/page.tsx` | Next route entry | 9 |
| `src/app/detergents/accounting/trial-balance/page.tsx` | Next route entry | 8 |
| `src/app/detergents/books/page.tsx` | Next route entry | 8 |
| `src/app/detergents/customers/[id]/edit/page.tsx` | Next route entry | 15 |
| `src/app/detergents/customers/[id]/page.tsx` | Next route entry | 15 |
| `src/app/detergents/customers/[id]/payment/page.tsx` | Next route entry | 15 |
| `src/app/detergents/customers/[id]/statement/page.tsx` | Next route entry | 15 |
| `src/app/detergents/customers/page.tsx` | Next route entry | 7 |
| `src/app/detergents/debts/[id]/collect/page.tsx` | Next route entry | 13 |
| `src/app/detergents/debts/[id]/collect/view.tsx` | Next route entry | 9 |
| `src/app/detergents/debts/collect/page.tsx` | Next route entry | 7 |
| `src/app/detergents/debts/page.tsx` | Next route entry | 7 |
| `src/app/detergents/expenses/[id]/edit/page.tsx` | Next route entry | 15 |
| `src/app/detergents/expenses/new/page.tsx` | Next route entry | 7 |
| `src/app/detergents/expenses/page.tsx` | Next route entry | 7 |
| `src/app/detergents/formula-lab/drafts/page.tsx` | Next route entry | 7 |
| `src/app/detergents/formula-lab/filter-designs/page.tsx` | Next route entry | 28 |
| `src/app/detergents/formula-lab/page.tsx` | Next route entry | 7 |
| `src/app/detergents/formulas/[id]/edit/page.tsx` | Next route entry | 16 |
| `src/app/detergents/formulas/[id]/page.tsx` | Next route entry | 16 |
| `src/app/detergents/formulas/[id]/versions/page.tsx` | Next route entry | 15 |
| `src/app/detergents/formulas/categories/page.tsx` | Next route entry | 7 |
| `src/app/detergents/formulas/new/page.tsx` | Next route entry | 7 |
| `src/app/detergents/formulas/page.tsx` | Next route entry | 7 |
| `src/app/detergents/formulas/qualities/page.tsx` | Next route entry | 7 |
| `src/app/detergents/inventory/add/page.tsx` | Next route entry | 6 |
| `src/app/detergents/inventory/movements/page.tsx` | Next route entry | 6 |
| `src/app/detergents/inventory/page.tsx` | Next route entry | 7 |
| `src/app/detergents/invoices/[id]/page.tsx` | Next route entry | 15 |
| `src/app/detergents/invoices/new/page.tsx` | Next route entry | 6 |
| `src/app/detergents/invoices/page.tsx` | Next route entry | 7 |
| `src/app/detergents/packaging/new/page.tsx` | Next route entry | 7 |
| `src/app/detergents/packaging/page.tsx` | Next route entry | 7 |
| `src/app/detergents/page.tsx` | Next route entry | 62 |
| `src/app/detergents/pos/page.tsx` | Next route entry | 7 |
| `src/app/detergents/production/[id]/edit/page.tsx` | Next route entry | 15 |
| `src/app/detergents/production/[id]/page.tsx` | Next route entry | 15 |
| `src/app/detergents/production/new/page.tsx` | Next route entry | 6 |
| `src/app/detergents/production/page.tsx` | Next route entry | 7 |
| `src/app/detergents/products/[id]/edit/page.tsx` | Next route entry | 15 |
| `src/app/detergents/products/[id]/page.tsx` | Next route entry | 16 |
| `src/app/detergents/products/new/page.tsx` | Next route entry | 6 |
| `src/app/detergents/products/page.tsx` | Next route entry | 7 |
| `src/app/detergents/purchases/accounts/page.tsx` | Next route entry | 6 |
| `src/app/detergents/purchases/new/page.tsx` | Next route entry | 6 |
| `src/app/detergents/purchases/page.tsx` | Next route entry | 6 |
| `src/app/detergents/purchases/receipts/page.tsx` | Next route entry | 6 |
| `src/app/detergents/purchases/report/page.tsx` | Next route entry | 6 |
| `src/app/detergents/raw-materials/[id]/edit/page.tsx` | Next route entry | 13 |
| `src/app/detergents/raw-materials/[id]/edit/view.tsx` | Next route entry | 11 |
| `src/app/detergents/raw-materials/[id]/page.tsx` | Next route entry | 14 |
| `src/app/detergents/raw-materials/[id]/prices/page.tsx` | Next route entry | 14 |
| `src/app/detergents/raw-materials/new/page.tsx` | Next route entry | 6 |
| `src/app/detergents/raw-materials/page.tsx` | Next route entry | 7 |
| `src/app/detergents/raw-materials/prices/page.tsx` | Next route entry | 7 |
| `src/app/detergents/reports/[...type]/page.tsx` | Next route entry | 19 |
| `src/app/detergents/reports/page.tsx` | Next route entry | 7 |
| `src/app/detergents/sales/new/page.tsx` | Next route entry | 6 |
| `src/app/detergents/sales/page.tsx` | Next route entry | 7 |
| `src/app/detergents/settings/control/page.tsx` | Next route entry | 13 |
| `src/app/detergents/settings/page.tsx` | Next route entry | 8 |
| `src/app/detergents/suppliers/[id]/edit/page.tsx` | Next route entry | 13 |
| `src/app/detergents/suppliers/[id]/edit/view.tsx` | Next route entry | 11 |
| `src/app/detergents/suppliers/[id]/materials/page.tsx` | Next route entry | 15 |
| `src/app/detergents/suppliers/[id]/page.tsx` | Next route entry | 14 |
| `src/app/detergents/suppliers/new/page.tsx` | Next route entry | 6 |
| `src/app/detergents/suppliers/page.tsx` | Next route entry | 7 |
| `src/app/detergents/warehouses/page.tsx` | Next route entry | 7 |
| `src/app/expenses/new/page.tsx` | Next route entry | 7 |
| `src/app/expenses/page.tsx` | Next route entry | 7 |
| `src/app/forbidden/page.tsx` | Next route entry | 24 |
| `src/app/formula-lab/drafts/page.tsx` | Next route entry | 7 |
| `src/app/formula-lab/page.tsx` | Next route entry | 7 |
| `src/app/formulas/[id]/edit/page.tsx` | Next route entry | 16 |
| `src/app/formulas/[id]/page.tsx` | Next route entry | 16 |
| `src/app/formulas/[id]/versions/page.tsx` | Next route entry | 15 |
| `src/app/formulas/categories/page.tsx` | Next route entry | 7 |
| `src/app/formulas/new/page.tsx` | Next route entry | 7 |
| `src/app/formulas/page.tsx` | Next route entry | 8 |
| `src/app/formulas/qualities/page.tsx` | Next route entry | 7 |
| `src/app/inventory/add/page.tsx` | Next route entry | 6 |
| `src/app/inventory/movements/page.tsx` | Next route entry | 6 |
| `src/app/inventory/page.tsx` | Next route entry | 7 |
| `src/app/invoices/[id]/page.tsx` | Next route entry | 15 |
| `src/app/invoices/new/page.tsx` | Next route entry | 6 |
| `src/app/invoices/page.tsx` | Next route entry | 7 |
| `src/app/layout.tsx` | Next route entry | 153 |
| `src/app/login/page.tsx` | Next route entry | 128 |
| `src/app/packaging/new/page.tsx` | Next route entry | 7 |
| `src/app/packaging/page.tsx` | Next route entry | 7 |
| `src/app/page.tsx` | Next route entry | 195 |
| `src/app/perfumes/academy/[id]/page.tsx` | Next route entry | 15 |
| `src/app/perfumes/academy/page.tsx` | Next route entry | 8 |
| `src/app/perfumes/accounting/accounts/page.tsx` | Next route entry | 8 |
| `src/app/perfumes/accounting/aging/page.tsx` | Next route entry | 8 |
| `src/app/perfumes/accounting/balance-sheet/page.tsx` | Next route entry | 8 |
| `src/app/perfumes/accounting/income-statement/page.tsx` | Next route entry | 8 |
| `src/app/perfumes/accounting/journal/page.tsx` | Next route entry | 8 |
| `src/app/perfumes/accounting/layout.tsx` | Next route entry | 9 |
| `src/app/perfumes/accounting/ledger/page.tsx` | Next route entry | 8 |
| `src/app/perfumes/accounting/page.tsx` | Next route entry | 9 |
| `src/app/perfumes/accounting/trial-balance/page.tsx` | Next route entry | 8 |
| `src/app/perfumes/books/page.tsx` | Next route entry | 8 |
| `src/app/perfumes/customers/[id]/edit/page.tsx` | Next route entry | 15 |
| `src/app/perfumes/customers/[id]/page.tsx` | Next route entry | 15 |
| `src/app/perfumes/customers/[id]/payment/page.tsx` | Next route entry | 15 |
| `src/app/perfumes/customers/[id]/statement/page.tsx` | Next route entry | 15 |
| `src/app/perfumes/customers/page.tsx` | Next route entry | 7 |
| `src/app/perfumes/debts/[id]/collect/page.tsx` | Next route entry | 13 |
| `src/app/perfumes/debts/[id]/collect/view.tsx` | Next route entry | 9 |
| `src/app/perfumes/debts/collect/page.tsx` | Next route entry | 7 |
| `src/app/perfumes/debts/page.tsx` | Next route entry | 7 |
| `src/app/perfumes/expenses/[id]/edit/page.tsx` | Next route entry | 15 |
| `src/app/perfumes/expenses/new/page.tsx` | Next route entry | 7 |
| `src/app/perfumes/expenses/page.tsx` | Next route entry | 7 |
| `src/app/perfumes/formula-lab/drafts/page.tsx` | Next route entry | 7 |
| `src/app/perfumes/formula-lab/filter-designs/page.tsx` | Next route entry | 28 |
| `src/app/perfumes/formula-lab/page.tsx` | Next route entry | 7 |
| `src/app/perfumes/formulas/[id]/edit/page.tsx` | Next route entry | 16 |
| `src/app/perfumes/formulas/[id]/page.tsx` | Next route entry | 16 |
| `src/app/perfumes/formulas/[id]/versions/page.tsx` | Next route entry | 15 |
| `src/app/perfumes/formulas/categories/page.tsx` | Next route entry | 7 |
| `src/app/perfumes/formulas/new/page.tsx` | Next route entry | 7 |
| `src/app/perfumes/formulas/page.tsx` | Next route entry | 7 |
| `src/app/perfumes/formulas/qualities/page.tsx` | Next route entry | 7 |
| `src/app/perfumes/inventory/add/page.tsx` | Next route entry | 6 |
| `src/app/perfumes/inventory/movements/page.tsx` | Next route entry | 6 |
| `src/app/perfumes/inventory/page.tsx` | Next route entry | 7 |
| `src/app/perfumes/invoices/[id]/page.tsx` | Next route entry | 15 |
| `src/app/perfumes/invoices/new/page.tsx` | Next route entry | 6 |
| `src/app/perfumes/invoices/page.tsx` | Next route entry | 7 |
| `src/app/perfumes/packaging/new/page.tsx` | Next route entry | 7 |
| `src/app/perfumes/packaging/page.tsx` | Next route entry | 7 |
| `src/app/perfumes/page.tsx` | Next route entry | 62 |
| `src/app/perfumes/pos/page.tsx` | Next route entry | 7 |
| `src/app/perfumes/production/[id]/edit/page.tsx` | Next route entry | 15 |
| `src/app/perfumes/production/[id]/page.tsx` | Next route entry | 15 |
| `src/app/perfumes/production/new/page.tsx` | Next route entry | 6 |
| `src/app/perfumes/production/page.tsx` | Next route entry | 7 |
| `src/app/perfumes/products/[id]/edit/page.tsx` | Next route entry | 15 |
| `src/app/perfumes/products/[id]/page.tsx` | Next route entry | 16 |
| `src/app/perfumes/products/new/page.tsx` | Next route entry | 6 |
| `src/app/perfumes/products/page.tsx` | Next route entry | 7 |
| `src/app/perfumes/purchases/accounts/page.tsx` | Next route entry | 6 |
| `src/app/perfumes/purchases/new/page.tsx` | Next route entry | 6 |
| `src/app/perfumes/purchases/page.tsx` | Next route entry | 6 |
| `src/app/perfumes/purchases/receipts/page.tsx` | Next route entry | 6 |
| `src/app/perfumes/purchases/report/page.tsx` | Next route entry | 6 |
| `src/app/perfumes/raw-materials/[id]/edit/page.tsx` | Next route entry | 13 |
| `src/app/perfumes/raw-materials/[id]/edit/view.tsx` | Next route entry | 11 |
| `src/app/perfumes/raw-materials/[id]/page.tsx` | Next route entry | 14 |
| `src/app/perfumes/raw-materials/[id]/prices/page.tsx` | Next route entry | 14 |
| `src/app/perfumes/raw-materials/new/page.tsx` | Next route entry | 6 |
| `src/app/perfumes/raw-materials/page.tsx` | Next route entry | 7 |
| `src/app/perfumes/raw-materials/prices/page.tsx` | Next route entry | 7 |
| `src/app/perfumes/reports/[...type]/page.tsx` | Next route entry | 19 |
| `src/app/perfumes/reports/page.tsx` | Next route entry | 7 |
| `src/app/perfumes/sales/new/page.tsx` | Next route entry | 6 |
| `src/app/perfumes/sales/page.tsx` | Next route entry | 7 |
| `src/app/perfumes/settings/page.tsx` | Next route entry | 8 |
| `src/app/perfumes/suppliers/[id]/edit/page.tsx` | Next route entry | 13 |
| `src/app/perfumes/suppliers/[id]/edit/view.tsx` | Next route entry | 11 |
| `src/app/perfumes/suppliers/[id]/materials/page.tsx` | Next route entry | 15 |
| `src/app/perfumes/suppliers/[id]/page.tsx` | Next route entry | 14 |
| `src/app/perfumes/suppliers/new/page.tsx` | Next route entry | 6 |
| `src/app/perfumes/suppliers/page.tsx` | Next route entry | 7 |
| `src/app/perfumes/warehouses/page.tsx` | Next route entry | 7 |
| `src/app/pos/page.tsx` | Next route entry | 7 |
| `src/app/print/PrintActions.tsx` | Next route entry | 27 |
| `src/app/print/invoice/[id]/page.tsx` | Next route entry | 399 |
| `src/app/print/production-shortage/[id]/page.tsx` | Next route entry | 104 |
| `src/app/print/purchase-order/[id]/page.tsx` | Next route entry | 46 |
| `src/app/production/[id]/edit/page.tsx` | Next route entry | 15 |
| `src/app/production/[id]/page.tsx` | Next route entry | 15 |
| `src/app/production/new/page.tsx` | Next route entry | 6 |
| `src/app/production/page.tsx` | Next route entry | 7 |
| `src/app/products/[id]/edit/page.tsx` | Next route entry | 15 |
| `src/app/products/[id]/page.tsx` | Next route entry | 16 |
| `src/app/products/new/page.tsx` | Next route entry | 6 |
| `src/app/products/page.tsx` | Next route entry | 7 |
| `src/app/purchases/accounts/page.tsx` | Next route entry | 6 |
| `src/app/purchases/new/page.tsx` | Next route entry | 6 |
| `src/app/purchases/page.tsx` | Next route entry | 6 |
| `src/app/purchases/receipts/page.tsx` | Next route entry | 6 |
| `src/app/purchases/report/page.tsx` | Next route entry | 6 |
| `src/app/raw-materials/[id]/edit/page.tsx` | Next route entry | 14 |
| `src/app/raw-materials/[id]/edit/view.tsx` | Next route entry | 11 |
| `src/app/raw-materials/[id]/page.tsx` | Next route entry | 14 |
| `src/app/raw-materials/[id]/prices/page.tsx` | Next route entry | 14 |
| `src/app/raw-materials/new/page.tsx` | Next route entry | 6 |
| `src/app/raw-materials/page.tsx` | Next route entry | 7 |
| `src/app/raw-materials/prices/page.tsx` | Next route entry | 7 |
| `src/app/reports/[...type]/page.tsx` | Next route entry | 18 |
| `src/app/reports/page.tsx` | Next route entry | 7 |
| `src/app/sales/new/page.tsx` | Next route entry | 6 |
| `src/app/sales/page.tsx` | Next route entry | 7 |
| `src/app/settings/page.tsx` | Next route entry | 8 |
| `src/app/suppliers/[id]/edit/page.tsx` | Next route entry | 14 |
| `src/app/suppliers/[id]/edit/view.tsx` | Next route entry | 11 |
| `src/app/suppliers/[id]/materials/page.tsx` | Next route entry | 15 |
| `src/app/suppliers/[id]/page.tsx` | Next route entry | 14 |
| `src/app/suppliers/new/page.tsx` | Next route entry | 6 |
| `src/app/suppliers/page.tsx` | Next route entry | 7 |
| `src/app/templates/page.tsx` | Next route entry | 91 |
| `src/app/warehouses/page.tsx` | Next route entry | 7 |
| `src/components/design-system/DesignSystemView.tsx` | src/components | 347 |
| `src/components/formula/CostEntryTables/index.ts` | src/components | 3 |
| `src/components/formula/CostEntryTables/logic.ts` | src/components | 98 |
| `src/components/formula/CostEntryTables/types.ts` | src/components | 73 |
| `src/components/formula/CostEntryTables/view.tsx` | src/components | 1265 |
| `src/components/formula/CostIntelligenceSection.tsx` | src/components | 73 |
| `src/components/formula/CostTable.tsx` | src/components | 513 |
| `src/components/formula/FormulaDesignCard.tsx` | src/components | 173 |
| `src/components/formula/IngredientTemplate.tsx` | src/components | 364 |
| `src/components/formula/LabWizard.tsx` | src/components | 445 |
| `src/components/formula/LinesNoteCard.tsx` | src/components | 124 |
| `src/components/formula/MaterialPickerModal.tsx` | src/components | 530 |
| `src/components/formula/MethodStepsCard.tsx` | src/components | 187 |
| `src/components/formula/ProductPricingSection.math.ts` | src/components | 84 |
| `src/components/formula/ProductPricingSection.presentation.tsx` | src/components | 514 |
| `src/components/formula/ProductPricingSection.tsx` | src/components | 1546 |
| `src/components/formula/SectionFilterGallery.tsx` | src/components | 192 |
| `src/components/formula/costEngine.ts` | src/components | 198 |
| `src/components/formula/quality.tsx` | src/components | 8 |
| `src/components/production/ProductionShortageDocument.tsx` | src/components | 387 |
| `src/components/production/production-ui.tsx` | src/components | 528 |
| `src/components/products/ProductBarcodesPanel.tsx` | src/components | 458 |
| `src/components/providers/ClientVersionSync.tsx` | src/components | 54 |
| `src/components/providers/DesignProvider.tsx` | src/components | 275 |
| `src/components/providers/SettingsProvider.tsx` | src/components | 175 |
| `src/components/purchases/PurchaseOrderDocument.tsx` | src/components | 532 |
| `src/components/purchases/PurchaseOrderInvoice.tsx` | src/components | 155 |
| `src/components/sections/AccountingModeGate.tsx` | src/components | 52 |
| `src/components/sections/DateField.tsx` | src/components | 68 |
| `src/components/sections/ExportButtons.tsx` | src/components | 101 |
| `src/components/sections/FormulaLabTabs.tsx` | src/components | 35 |
| `src/components/sections/InventoryWarehousesTabs.tsx` | src/components | 54 |
| `src/components/sections/ManualEntryModal.tsx` | src/components | 207 |
| `src/components/sections/OpeningBalancesModal.tsx` | src/components | 173 |
| `src/components/sections/RawMaterialsTabs.tsx` | src/components | 36 |
| `src/components/sections/SalesInvoicesTabs.tsx` | src/components | 39 |
| `src/components/sections/money.ts` | src/components | 17 |
| `src/components/sections/views/AcademyLessonView.tsx` | Domain view: AcademyLesson | 208 |
| `src/components/sections/views/AccountsTreeView.tsx` | Domain view: AccountsTree | 250 |
| `src/components/sections/views/AgingView.tsx` | Domain view: Aging | 172 |
| `src/components/sections/views/BalanceSheetView.tsx` | Domain view: BalanceSheet | 125 |
| `src/components/sections/views/CategoryManagerView.tsx` | Domain view: CategoryManager | 275 |
| `src/components/sections/views/CustomerDetailView.tsx` | Domain view: CustomerDetail | 313 |
| `src/components/sections/views/CustomerFormView.tsx` | Domain view: CustomerForm | 230 |
| `src/components/sections/views/CustomerPaymentView.tsx` | Domain view: CustomerPayment | 327 |
| `src/components/sections/views/CustomerStatementView.tsx` | Domain view: CustomerStatement | 184 |
| `src/components/sections/views/CustomersView.tsx` | Domain view: Customers | 644 |
| `src/components/sections/views/DebtsCollectDetailView.tsx` | Domain view: DebtsCollectDetail | 459 |
| `src/components/sections/views/DebtsCollectView.tsx` | Domain view: DebtsCollect | 732 |
| `src/components/sections/views/DebtsView.tsx` | Domain view: Debts | 475 |
| `src/components/sections/views/ExpenseForm.tsx` | Domain view: Expense | 420 |
| `src/components/sections/views/ExpensesView.tsx` | Domain view: Expenses | 595 |
| `src/components/sections/views/FormulaCalculatorView.tsx` | Domain view: FormulaCalculator | 290 |
| `src/components/sections/views/FormulaDetailView.tsx` | Domain view: FormulaDetail | 785 |
| `src/components/sections/views/FormulaFormView/index.ts` | Domain view: index.ts | 4 |
| `src/components/sections/views/FormulaFormView/model.ts` | Domain view: model.ts | 50 |
| `src/components/sections/views/FormulaFormView/view.tsx` | Domain view: view | 1168 |
| `src/components/sections/views/FormulaLabView.parts.tsx` | Domain view: FormulaLabView.parts | 244 |
| `src/components/sections/views/FormulaLabView.tsx` | Domain view: FormulaLab | 1902 |
| `src/components/sections/views/FormulaVersionsView.tsx` | Domain view: FormulaVersions | 276 |
| `src/components/sections/views/FormulasView.tsx` | Domain view: Formulas | 665 |
| `src/components/sections/views/IncomeStatementView.tsx` | Domain view: IncomeStatement | 109 |
| `src/components/sections/views/InventoryAddView.tsx` | Domain view: InventoryAdd | 259 |
| `src/components/sections/views/InventoryMovementsView.tsx` | Domain view: InventoryMovements | 231 |
| `src/components/sections/views/InventoryView.tsx` | Domain view: Inventory | 619 |
| `src/components/sections/views/InvoiceDetailView.tsx` | Domain view: InvoiceDetail | 373 |
| `src/components/sections/views/InvoiceFormView.tsx` | Domain view: InvoiceForm | 511 |
| `src/components/sections/views/InvoicesView.tsx` | Domain view: Invoices | 564 |
| `src/components/sections/views/JournalView.tsx` | Domain view: Journal | 201 |
| `src/components/sections/views/LedgerView.tsx` | Domain view: Ledger | 144 |
| `src/components/sections/views/PackagingView.tsx` | Domain view: Packaging | 906 |
| `src/components/sections/views/PosView.parts.ts` | Domain view: PosView.parts.ts | 219 |
| `src/components/sections/views/PosView.tsx` | Domain view: Pos | 1853 |
| `src/components/sections/views/PricingDraftsView.tsx` | Domain view: PricingDrafts | 946 |
| `src/components/sections/views/ProductDetailView.tsx` | Domain view: ProductDetail | 260 |
| `src/components/sections/views/ProductFormView.tsx` | Domain view: ProductForm | 709 |
| `src/components/sections/views/ProductionDetailView.tsx` | Domain view: ProductionDetail | 1103 |
| `src/components/sections/views/ProductionFormView.tsx` | Domain view: ProductionForm | 897 |
| `src/components/sections/views/ProductionView.tsx` | Domain view: Production | 703 |
| `src/components/sections/views/ProductsView.tsx` | Domain view: Products | 622 |
| `src/components/sections/views/PurchasesView.constants.ts` | Domain view: PurchasesView.constants.ts | 21 |
| `src/components/sections/views/PurchasesView.tsx` | Domain view: Purchases | 1732 |
| `src/components/sections/views/PurchasesView.types.ts` | Domain view: PurchasesView.types.ts | 137 |
| `src/components/sections/views/QualityManagerView.tsx` | Domain view: QualityManager | 267 |
| `src/components/sections/views/RawMaterialDetailsView.tsx` | Domain view: RawMaterialDetails | 681 |
| `src/components/sections/views/RawMaterialForm/index.ts` | Domain view: index.ts | 4 |
| `src/components/sections/views/RawMaterialForm/types.ts` | Domain view: types.ts | 57 |
| `src/components/sections/views/RawMaterialForm/view.tsx` | Domain view: view | 1622 |
| `src/components/sections/views/RawMaterialPricesListView.tsx` | Domain view: RawMaterialPricesList | 184 |
| `src/components/sections/views/RawMaterialPricesView.tsx` | Domain view: RawMaterialPrices | 351 |
| `src/components/sections/views/RawMaterialsView/index.ts` | Domain view: index.ts | 4 |
| `src/components/sections/views/RawMaterialsView/utils.ts` | Domain view: utils.ts | 85 |
| `src/components/sections/views/RawMaterialsView/view.tsx` | Domain view: view | 1472 |
| `src/components/sections/views/ReportDetailView.tsx` | Domain view: ReportDetail | 556 |
| `src/components/sections/views/ReportsView.tsx` | Domain view: Reports | 380 |
| `src/components/sections/views/SalesView.tsx` | Domain view: Sales | 551 |
| `src/components/sections/views/SupplierDetailsView.tsx` | Domain view: SupplierDetails | 329 |
| `src/components/sections/views/SupplierMaterialsView.tsx` | Domain view: SupplierMaterials | 206 |
| `src/components/sections/views/SuppliersForm.tsx` | Domain view: Suppliers | 404 |
| `src/components/sections/views/SuppliersView.tsx` | Domain view: Suppliers | 1063 |
| `src/components/sections/views/TrialBalanceView.tsx` | Domain view: TrialBalance | 127 |
| `src/components/sections/views/WarehousesView.tsx` | Domain view: Warehouses | 1174 |
| `src/components/sections/views/warehouse-select.tsx` | Domain view: warehouse-select | 91 |
| `src/components/settings/AcademyView.tsx` | src/components | 345 |
| `src/components/settings/AccountingModeSection.tsx` | src/components | 114 |
| `src/components/settings/AuditLogsView.tsx` | src/components | 252 |
| `src/components/settings/BackupHistoryView.tsx` | src/components | 782 |
| `src/components/settings/BadgeSection.tsx` | src/components | 68 |
| `src/components/settings/BooksView.tsx` | src/components | 293 |
| `src/components/settings/CategoriesManagerView.tsx` | src/components | 278 |
| `src/components/settings/ColorSourceSection.tsx` | src/components | 157 |
| `src/components/settings/ColorsSection.tsx` | src/components | 73 |
| `src/components/settings/CurrenciesManagerView.tsx` | src/components | 961 |
| `src/components/settings/DesignSection.tsx` | src/components | 285 |
| `src/components/settings/FeaturedCurrenciesCard.tsx` | src/components | 279 |
| `src/components/settings/GlowSection.tsx` | src/components | 47 |
| `src/components/settings/HoverSection.tsx` | src/components | 91 |
| `src/components/settings/NavSection.tsx` | src/components | 69 |
| `src/components/settings/NotificationSettingsSection.tsx` | src/components | 65 |
| `src/components/settings/PopupSection.tsx` | src/components | 75 |
| `src/components/settings/SettingsCardHead.tsx` | src/components | 37 |
| `src/components/settings/SettingsView.tsx` | src/components | 852 |
| `src/components/settings/ShapesSection.tsx` | src/components | 43 |
| `src/components/settings/StyleControlsSection.tsx` | src/components | 155 |
| `src/components/settings/TableSection.tsx` | src/components | 86 |
| `src/components/settings/TaxInvoiceSettingsSections.tsx` | src/components | 131 |
| `src/components/settings/UnitsManagerView.tsx` | src/components | 993 |
| `src/components/settings/UsersRolesSections.tsx` | src/components | 299 |
| `src/components/shell/AcademyBooksTabs.tsx` | src/components | 25 |
| `src/components/shell/AppShell.tsx` | src/components | 151 |
| `src/components/shell/BottomNav.tsx` | src/components | 50 |
| `src/components/shell/BottomNavItems.tsx` | src/components | 33 |
| `src/components/shell/Brand.tsx` | src/components | 74 |
| `src/components/shell/HomeWelcomeBanner.tsx` | src/components | 72 |
| `src/components/shell/Icon3d.tsx` | src/components | 13 |
| `src/components/shell/MobileSidebarToggle.tsx` | src/components | 38 |
| `src/components/shell/NotificationBell.tsx` | src/components | 199 |
| `src/components/shell/PageHeader.tsx` | src/components | 86 |
| `src/components/shell/PageHeaderChrome.tsx` | src/components | 40 |
| `src/components/shell/ScrollButtons.tsx` | src/components | 143 |
| `src/components/shell/SectionAreasGrid.tsx` | src/components | 33 |
| `src/components/shell/SectionDashboardInsights.tsx` | src/components | 206 |
| `src/components/shell/SectionHeaderBar.tsx` | src/components | 241 |
| `src/components/shell/SectionPage.parts.tsx` | src/components | 135 |
| `src/components/shell/SectionPage.tsx` | src/components | 924 |
| `src/components/shell/SectionSidebar.tsx` | src/components | 295 |
| `src/components/shell/Sidebar.tsx` | src/components | 110 |
| `src/components/shell/SidebarCollapseButton.tsx` | src/components | 74 |
| `src/components/shell/SidebarLogoutButton.tsx` | src/components | 81 |
| `src/components/shell/SmoothScroll.tsx` | src/components | 114 |
| `src/components/shell/TabsDock.tsx` | src/components | 22 |
| `src/components/shell/TemplatesSidebar.tsx` | src/components | 135 |
| `src/components/shell/colors.ts` | src/components | 15 |
| `src/components/shell/index.ts` | src/components | 30 |
| `src/components/templates/DashboardTemplate.tsx` | Shared templates | 27 |
| `src/components/templates/DomainTemplates.tsx` | Shared templates | 12 |
| `src/components/templates/FormTemplates.tsx` | Shared templates | 47 |
| `src/components/templates/ListPageTemplate.tsx` | Shared templates | 119 |
| `src/components/templates/PageArchetypes.tsx` | Shared templates | 35 |
| `src/components/templates/TablePresets.tsx` | Shared templates | 16 |
| `src/config/category-filter.ts` | src/config | 45 |
| `src/config/component-registry.ts` | src/config | 635 |
| `src/config/demoTables.ts` | src/config | 323 |
| `src/config/formula-card-designs.ts` | src/config | 25 |
| `src/config/navigation.ts` | src/config | 224 |
| `src/config/page-recipes.ts` | src/config | 77 |
| `src/config/section-stats.tsx` | src/config | 118 |
| `src/config/sections.ts` | src/config | 406 |
| `src/config/templates.ts` | src/config | 592 |
| `src/db/index.ts` | Persistence schema/adapter | 159 |
| `src/db/schema.ts` | Persistence schema/adapter | 1337 |
| `src/design/bcd-palette.ts` | src/design | 8 |
| `src/design/bkv-palette.ts` | src/design | 14 |
| `src/design/blocks/BlockRenderer.tsx` | src/design | 50 |
| `src/design/blocks/TemplateBlockView.palette.ts` | src/design | 29 |
| `src/design/blocks/TemplateBlockView.tsx` | src/design | 772 |
| `src/design/blocks/filter-bar/filter-bar.palette.ts` | src/design | 85 |
| `src/design/blocks/filter-bar/filter-bar.types.ts` | src/design | 51 |
| `src/design/blocks/filter-bar/index.tsx` | src/design | 55 |
| `src/design/blocks/index.ts` | src/design | 10 |
| `src/design/blocks/list-selection-actions/index.tsx` | src/design | 114 |
| `src/design/blocks/list-selection-actions/list-selection-actions.palette.ts` | src/design | 8 |
| `src/design/blocks/list-selection-actions/list-selection-actions.types.ts` | src/design | 48 |
| `src/design/blocks/overlay/index.tsx` | src/design | 58 |
| `src/design/blocks/overlay/overlay.types.ts` | src/design | 43 |
| `src/design/blocks/quality-family/index.tsx` | src/design | 319 |
| `src/design/blocks/quality-family/quality-family.palette.ts` | src/design | 94 |
| `src/design/blocks/quality-family/quality-family.types.ts` | src/design | 65 |
| `src/design/blocks/registry.ts` | src/design | 102 |
| `src/design/blocks/restore-choice/index.tsx` | src/design | 60 |
| `src/design/blocks/restore-choice/restore-choice.palette.ts` | src/design | 35 |
| `src/design/blocks/restore-choice/restore-choice.types.ts` | src/design | 35 |
| `src/design/blocks/types.ts` | src/design | 42 |
| `src/design/cdv-palette.ts` | src/design | 14 |
| `src/design/cmr-palette.ts` | src/design | 14 |
| `src/design/control/BackupVerifyPanel.tsx` | src/design | 145 |
| `src/design/control/CentralAuditPanel.tsx` | src/design | 102 |
| `src/design/control/ControlCenter.tsx` | src/design | 389 |
| `src/design/control/ControlProvider.tsx` | src/design | 207 |
| `src/design/control/FontStudio.tsx` | src/design | 112 |
| `src/design/control/FxStudio.tsx` | src/design | 400 |
| `src/design/control/RoleComposer.tsx` | src/design | 173 |
| `src/design/control/SeatCapPanel.tsx` | src/design | 95 |
| `src/design/control/ThemeStudio.tsx` | src/design | 187 |
| `src/design/control/controls.tsx` | src/design | 202 |
| `src/design/control/icons.tsx` | src/design | 73 |
| `src/design/control/usePolicyViewMode.ts` | src/design | 27 |
| `src/design/cost-entry-palette.ts` | src/design | 108 |
| `src/design/cpv-palette.ts` | src/design | 13 |
| `src/design/cst-palette.ts` | src/design | 38 |
| `src/design/csv-palette.ts` | src/design | 12 |
| `src/design/cus-palette.ts` | src/design | 16 |
| `src/design/cusf-palette.ts` | src/design | 8 |
| `src/design/dbc-palette.ts` | src/design | 23 |
| `src/design/dbv-palette.ts` | src/design | 22 |
| `src/design/dcv-palette.ts` | src/design | 18 |
| `src/design/deck-palette.ts` | src/design | 31 |
| `src/design/default-palette.ts` | src/design | 61 |
| `src/design/demot-palette.ts` | src/design | 22 |
| `src/design/exf-palette.ts` | src/design | 17 |
| `src/design/expv-palette.ts` | src/design | 10 |
| `src/design/fcv-palette.ts` | src/design | 7 |
| `src/design/ff-palette.ts` | src/design | 27 |
| `src/design/flvp-palette.ts` | src/design | 8 |
| `src/design/form/FormRenderer.tsx` | src/design | 250 |
| `src/design/form/schema.ts` | src/design | 69 |
| `src/design/formula-lab-palette.ts` | src/design | 37 |
| `src/design/formulas-palette.ts` | src/design | 16 |
| `src/design/fst-palette.ts` | src/design | 9 |
| `src/design/idv-palette.ts` | src/design | 14 |
| `src/design/infv-palette.ts` | src/design | 8 |
| `src/design/ingredient-palette.ts` | src/design | 19 |
| `src/design/inv-palette.ts` | src/design | 21 |
| `src/design/inva-palette.ts` | src/design | 8 |
| `src/design/iv-palette.ts` | src/design | 19 |
| `src/design/lw-palette.ts` | src/design | 17 |
| `src/design/mp-palette.ts` | src/design | 28 |
| `src/design/msc-palette.ts` | src/design | 10 |
| `src/design/palette-core.ts` | src/design | 150 |
| `src/design/pbp-palette.ts` | src/design | 11 |
| `src/design/pdtl-palette.ts` | src/design | 12 |
| `src/design/pdv-palette.ts` | src/design | 26 |
| `src/design/pfv-palette.ts` | src/design | 13 |
| `src/design/pg-palette.ts` | src/design | 12 |
| `src/design/pkg-palette.ts` | src/design | 21 |
| `src/design/posp-palette.ts` | src/design | 8 |
| `src/design/pps-palette.ts` | src/design | 32 |
| `src/design/ppsp-palette.ts` | src/design | 12 |
| `src/design/prdf-palette.ts` | src/design | 8 |
| `src/design/primitives/AutoFitText.tsx` | src/design | 63 |
| `src/design/primitives/Badge.tsx` | src/design | 402 |
| `src/design/primitives/Button.tsx` | src/design | 535 |
| `src/design/primitives/Card.tsx` | src/design | 239 |
| `src/design/primitives/Chips.tsx` | src/design | 140 |
| `src/design/primitives/CountryFlag.tsx` | src/design | 49 |
| `src/design/primitives/Display.tsx` | src/design | 119 |
| `src/design/primitives/Feedback.tsx` | src/design | 22 |
| `src/design/primitives/Field.tsx` | src/design | 32 |
| `src/design/primitives/FilterBar.tsx` | src/design | 175 |
| `src/design/primitives/FormTabs.tsx` | src/design | 56 |
| `src/design/primitives/HeaderImportExport.tsx` | src/design | 173 |
| `src/design/primitives/Image.tsx` | src/design | 36 |
| `src/design/primitives/Overlay.tsx` | src/design | 10 |
| `src/design/primitives/PageTabs.tsx` | src/design | 60 |
| `src/design/primitives/Pagination.tsx` | src/design | 70 |
| `src/design/primitives/StableSpan.tsx` | src/design | 19 |
| `src/design/primitives/StatRow.tsx` | src/design | 7 |
| `src/design/primitives/Table.tsx` | src/design | 67 |
| `src/design/primitives/Text.tsx` | src/design | 125 |
| `src/design/primitives/ThemeCard.tsx` | src/design | 44 |
| `src/design/primitives/Tooltip.tsx` | src/design | 31 |
| `src/design/primitives/UnitBadge.tsx` | src/design | 12 |
| `src/design/primitives/ViewModeToggle.tsx` | src/design | 50 |
| `src/design/primitives/badgeTone.ts` | src/design | 93 |
| `src/design/primitives/card/ProductCard.parts.ts` | src/design | 84 |
| `src/design/primitives/card/ProductCard.tsx` | src/design | 632 |
| `src/design/primitives/card/SupplierCard.tsx` | src/design | 350 |
| `src/design/primitives/feedback/EmptyState.tsx` | src/design | 50 |
| `src/design/primitives/feedback/Feedback.tsx` | src/design | 43 |
| `src/design/primitives/feedback/Progress.tsx` | src/design | 44 |
| `src/design/primitives/feedback/Skeleton.tsx` | src/design | 44 |
| `src/design/primitives/feedback/Spinner.tsx` | src/design | 8 |
| `src/design/primitives/feedback/Toast.tsx` | src/design | 145 |
| `src/design/primitives/field/AutoGrowTextarea.tsx` | src/design | 20 |
| `src/design/primitives/field/ChoiceFields.tsx` | src/design | 175 |
| `src/design/primitives/field/ColorFamilies.tsx` | src/design | 61 |
| `src/design/primitives/field/ColorField.tsx` | src/design | 195 |
| `src/design/primitives/field/ColorPickerField.tsx` | src/design | 10 |
| `src/design/primitives/field/ColorSwatches.tsx` | src/design | 71 |
| `src/design/primitives/field/DateTimePicker.tsx` | src/design | 553 |
| `src/design/primitives/field/Field.tsx` | src/design | 103 |
| `src/design/primitives/field/FieldAddon.tsx` | src/design | 47 |
| `src/design/primitives/field/FieldIcon.tsx` | src/design | 12 |
| `src/design/primitives/field/ImagePicker.tsx` | src/design | 199 |
| `src/design/primitives/field/ImageUploadButton.tsx` | src/design | 63 |
| `src/design/primitives/field/MeasureField.tsx` | src/design | 101 |
| `src/design/primitives/field/NumberField.tsx` | src/design | 49 |
| `src/design/primitives/field/SearchField.tsx` | src/design | 51 |
| `src/design/primitives/field/Select.tsx` | src/design | 246 |
| `src/design/primitives/field/TextField.tsx` | src/design | 171 |
| `src/design/primitives/field/Textarea.tsx` | src/design | 99 |
| `src/design/primitives/field/UnitSelect.tsx` | src/design | 242 |
| `src/design/primitives/overlay/ActionMenu.tsx` | src/design | 196 |
| `src/design/primitives/overlay/DeleteConfirm.tsx` | src/design | 64 |
| `src/design/primitives/overlay/Dialogs.tsx` | src/design | 152 |
| `src/design/primitives/overlay/EntityDetailsModal.tsx` | src/design | 669 |
| `src/design/primitives/overlay/Modal.tsx` | src/design | 301 |
| `src/design/primitives/overlay/useConfirm.tsx` | src/design | 62 |
| `src/design/primitives/overlay/useFocusTrap.ts` | src/design | 96 |
| `src/design/primitives/overlay/usePortalPopup.ts` | src/design | 215 |
| `src/design/primitives/table/DataTable.tsx` | src/design | 252 |
| `src/design/primitives/table/TableDetailRow.tsx` | src/design | 15 |
| `src/design/primitives/table/numCell.ts` | src/design | 6 |
| `src/design/primitives/table/viewColumns.tsx` | src/design | 101 |
| `src/design/production-palette.ts` | src/design | 46 |
| `src/design/products-palette.ts` | src/design | 34 |
| `src/design/purchases-palette.ts` | src/design | 24 |
| `src/design/qm-palette.ts` | src/design | 60 |
| `src/design/qs-palette.ts` | src/design | 12 |
| `src/design/quality/quality-meta.tsx` | src/design | 216 |
| `src/design/rdv-palette.ts` | src/design | 18 |
| `src/design/registry.ts` | src/design | 331 |
| `src/design/rmf-palette.ts` | src/design | 127 |
| `src/design/rmp-palette.ts` | src/design | 13 |
| `src/design/rmpl-palette.ts` | src/design | 12 |
| `src/design/rmv-palette.ts` | src/design | 22 |
| `src/design/rpv-palette.ts` | src/design | 13 |
| `src/design/sbr-palette.ts` | src/design | 8 |
| `src/design/sd-palette.ts` | src/design | 25 |
| `src/design/sections-palette.ts` | src/design | 49 |
| `src/design/shell-palette.ts` | src/design | 9 |
| `src/design/sls-palette.ts` | src/design | 23 |
| `src/design/stats-palette.ts` | src/design | 41 |
| `src/design/supf-palette.ts` | src/design | 8 |
| `src/design/supv-palette.ts` | src/design | 11 |
| `src/design/system/Alert.tsx` | src/design | 42 |
| `src/design/system/FormModal.tsx` | src/design | 61 |
| `src/design/system/FormPage.tsx` | src/design | 136 |
| `src/design/system/control/fonts.ts` | src/design | 61 |
| `src/design/system/control/policy.ts` | src/design | 525 |
| `src/design/system/control/runtime-defaults.ts` | src/design | 26 |
| `src/design/system/control/sections.ts` | src/design | 175 |
| `src/design/system/control/specs.ts` | src/design | 282 |
| `src/design/system/control/themes.ts` | src/design | 52 |
| `src/design/system/control/types.ts` | src/design | 131 |
| `src/design/system/field-icons.ts` | src/design | 119 |
| `src/design/system/icons3d.ts` | src/design | 27 |
| `src/design/system/index.ts` | src/design | 52 |
| `src/design/system/palette-usage.ts` | src/design | 109 |
| `src/design/system/palette.ts` | src/design | 1279 |
| `src/design/system/scale.ts` | src/design | 402 |
| `src/design/table/TablePresets.tsx` | src/design | 128 |
| `src/design/table/cellRenderers.tsx` | src/design | 205 |
| `src/design/table/columns.ts` | src/design | 82 |
| `src/design/theme-palette.ts` | src/design | 41 |
| `src/design/token-palette.ts` | src/design | 35 |
| `src/design/visual-control-palette.ts` | src/design | 76 |
| `src/design/wh-palette.ts` | src/design | 18 |
| `src/lib/academy-api.ts` | Shared/domain helper (inspect boundaries) | 59 |
| `src/lib/academy-lesson-body.ts` | Shared/domain helper (inspect boundaries) | 29 |
| `src/lib/accounting-aging.ts` | Shared/domain helper (inspect boundaries) | 69 |
| `src/lib/accounting-chart-seed.ts` | Shared/domain helper (inspect boundaries) | 33 |
| `src/lib/accounting-opening.ts` | Shared/domain helper (inspect boundaries) | 189 |
| `src/lib/accounting-report-excel.ts` | Shared/domain helper (inspect boundaries) | 101 |
| `src/lib/accounting-service.ts` | Domain service | 384 |
| `src/lib/api-section.ts` | Shared/domain helper (inspect boundaries) | 11 |
| `src/lib/audit-service.ts` | Domain service | 80 |
| `src/lib/auth.ts` | Shared/domain helper (inspect boundaries) | 142 |
| `src/lib/backup-analysis-meta.ts` | Shared/domain helper (inspect boundaries) | 61 |
| `src/lib/backup-analysis.ts` | Shared/domain helper (inspect boundaries) | 516 |
| `src/lib/backup-guard.ts` | Shared/domain helper (inspect boundaries) | 115 |
| `src/lib/backup-store.ts` | Shared/domain helper (inspect boundaries) | 200 |
| `src/lib/barcode-service.ts` | Domain service | 414 |
| `src/lib/barcode.ts` | Shared/domain helper (inspect boundaries) | 81 |
| `src/lib/button-scale.ts` | Shared/domain helper (inspect boundaries) | 61 |
| `src/lib/category-store.ts` | Shared/domain helper (inspect boundaries) | 175 |
| `src/lib/client-csrf.ts` | Shared/domain helper (inspect boundaries) | 36 |
| `src/lib/color-source.ts` | Shared/domain helper (inspect boundaries) | 69 |
| `src/lib/control-policy-server.ts` | Shared/domain helper (inspect boundaries) | 51 |
| `src/lib/control-sync.ts` | Shared/domain helper (inspect boundaries) | 67 |
| `src/lib/currencies.ts` | Shared/domain helper (inspect boundaries) | 280 |
| `src/lib/currency-code.ts` | Shared/domain helper (inspect boundaries) | 4 |
| `src/lib/currency-style.ts` | Shared/domain helper (inspect boundaries) | 29 |
| `src/lib/currency-symbol.ts` | Shared/domain helper (inspect boundaries) | 43 |
| `src/lib/decimal.ts` | Shared/domain helper (inspect boundaries) | 169 |
| `src/lib/demo-static-params.ts` | Shared/domain helper (inspect boundaries) | 53 |
| `src/lib/density.ts` | Shared/domain helper (inspect boundaries) | 64 |
| `src/lib/design-tokens.ts` | Shared/domain helper (inspect boundaries) | 219 |
| `src/lib/display-format.ts` | Shared/domain helper (inspect boundaries) | 227 |
| `src/lib/download-file.ts` | Shared/domain helper (inspect boundaries) | 56 |
| `src/lib/encoding.ts` | Shared/domain helper (inspect boundaries) | 260 |
| `src/lib/expense-category-defaults.ts` | Shared/domain helper (inspect boundaries) | 39 |
| `src/lib/font-scale.ts` | Shared/domain helper (inspect boundaries) | 57 |
| `src/lib/font-stack.ts` | Shared/domain helper (inspect boundaries) | 20 |
| `src/lib/formula-service.ts` | Domain service | 505 |
| `src/lib/formula-store.ts` | Shared/domain helper (inspect boundaries) | 676 |
| `src/lib/idempotency.ts` | Shared/domain helper (inspect boundaries) | 149 |
| `src/lib/image-upload.ts` | Shared/domain helper (inspect boundaries) | 556 |
| `src/lib/inventory-service.ts` | Domain service | 422 |
| `src/lib/invoice-print-settings.ts` | Shared/domain helper (inspect boundaries) | 29 |
| `src/lib/localization.ts` | Shared/domain helper (inspect boundaries) | 551 |
| `src/lib/material-name-display.ts` | Shared/domain helper (inspect boundaries) | 93 |
| `src/lib/measurement-units.ts` | Shared/domain helper (inspect boundaries) | 192 |
| `src/lib/notification-prefs.ts` | Shared/domain helper (inspect boundaries) | 16 |
| `src/lib/notification-style.ts` | Shared/domain helper (inspect boundaries) | 29 |
| `src/lib/number-format.ts` | Shared/domain helper (inspect boundaries) | 352 |
| `src/lib/offline-images.ts` | Shared/domain helper (inspect boundaries) | 81 |
| `src/lib/offline-thresholds.ts` | Shared/domain helper (inspect boundaries) | 124 |
| `src/lib/organization-profile.ts` | Shared/domain helper (inspect boundaries) | 47 |
| `src/lib/password-core.mjs` | Shared/domain helper (inspect boundaries) | 102 |
| `src/lib/password.ts` | Shared/domain helper (inspect boundaries) | 22 |
| `src/lib/permission-routes.ts` | Shared/domain helper (inspect boundaries) | 79 |
| `src/lib/permissions.ts` | Shared/domain helper (inspect boundaries) | 120 |
| `src/lib/pos-service.ts` | Domain service | 386 |
| `src/lib/pricing-deck-excel.ts` | Shared/domain helper (inspect boundaries) | 303 |
| `src/lib/pricing-deck.ts` | Shared/domain helper (inspect boundaries) | 411 |
| `src/lib/pricing-drafts.ts` | Shared/domain helper (inspect boundaries) | 859 |
| `src/lib/pricing-totals.ts` | Shared/domain helper (inspect boundaries) | 188 |
| `src/lib/pricing.ts` | Shared/domain helper (inspect boundaries) | 32 |
| `src/lib/product-media.ts` | Shared/domain helper (inspect boundaries) | 58 |
| `src/lib/production-service.ts` | Domain service | 1061 |
| `src/lib/purchasing-service.ts` | Domain service | 1129 |
| `src/lib/quality-store.ts` | Shared/domain helper (inspect boundaries) | 98 |
| `src/lib/rate-limit.ts` | Shared/domain helper (inspect boundaries) | 80 |
| `src/lib/raw-materials-sample.ts` | Shared/domain helper (inspect boundaries) | 44 |
| `src/lib/rbac.ts` | Shared/domain helper (inspect boundaries) | 30 |
| `src/lib/sales-service.ts` | Domain service | 894 |
| `src/lib/section-api.ts` | Shared/domain helper (inspect boundaries) | 35 |
| `src/lib/security-settings.ts` | Shared/domain helper (inspect boundaries) | 21 |
| `src/lib/seq-number.ts` | Shared/domain helper (inspect boundaries) | 26 |
| `src/lib/server-db.ts` | Shared/domain helper (inspect boundaries) | 10 |
| `src/lib/session.ts` | Shared/domain helper (inspect boundaries) | 172 |
| `src/lib/settings-sync.ts` | Shared/domain helper (inspect boundaries) | 84 |
| `src/lib/shadow-scale.ts` | Shared/domain helper (inspect boundaries) | 67 |
| `src/lib/style-controls.ts` | Shared/domain helper (inspect boundaries) | 115 |
| `src/lib/unit-defaults.ts` | Shared/domain helper (inspect boundaries) | 14 |
| `src/lib/unit-order.ts` | Shared/domain helper (inspect boundaries) | 101 |
| `src/lib/units-server.ts` | Shared/domain helper (inspect boundaries) | 96 |
| `src/lib/units.ts` | Shared/domain helper (inspect boundaries) | 67 |
| `src/lib/use-academy-data.ts` | Shared/domain helper (inspect boundaries) | 72 |
| `src/lib/use-db-units.ts` | Shared/domain helper (inspect boundaries) | 74 |
| `src/lib/use-expense-categories.ts` | Shared/domain helper (inspect boundaries) | 56 |
| `src/lib/use-format.ts` | Shared/domain helper (inspect boundaries) | 34 |
| `src/lib/use-idempotency-key.ts` | Shared/domain helper (inspect boundaries) | 37 |
| `src/lib/use-permissions.ts` | Shared/domain helper (inspect boundaries) | 54 |
| `src/lib/use-section-insights.ts` | Shared/domain helper (inspect boundaries) | 157 |
| `src/lib/use-section-list.ts` | Shared/domain helper (inspect boundaries) | 53 |
| `src/lib/user-admin-guard.ts` | Shared/domain helper (inspect boundaries) | 67 |
| `src/lib/utils.ts` | Shared/domain helper (inspect boundaries) | 130 |
| `src/lib/visual-control.ts` | Shared/domain helper (inspect boundaries) | 515 |
| `src/lib/warehouse-service.ts` | Domain service | 840 |
| `src/proxy.ts` | src/proxy.ts | 197 |
| `src/sections/academy/components.ts` | src/sections | 13 |
| `src/sections/academy/pages/academy-lesson-page.tsx` | src/sections | 10 |
| `src/sections/academy/pages/academy-list-page.tsx` | src/sections | 10 |
| `src/sections/academy/pages/index.ts` | src/sections | 3 |
| `src/sections/books/components.ts` | src/sections | 13 |
| `src/sections/books/pages/books-page.tsx` | src/sections | 10 |
| `src/sections/books/pages/index.ts` | src/sections | 2 |
| `src/sections/customers/components.ts` | src/sections | 13 |
| `src/sections/customers/pages/details.tsx` | src/sections | 10 |
| `src/sections/customers/pages/form.tsx` | src/sections | 10 |
| `src/sections/customers/pages/index.ts` | src/sections | 6 |
| `src/sections/customers/pages/list.tsx` | src/sections | 10 |
| `src/sections/customers/pages/payment.tsx` | src/sections | 10 |
| `src/sections/customers/pages/statement.tsx` | src/sections | 10 |
| `src/sections/debts/components.ts` | src/sections | 13 |
| `src/sections/debts/pages/debts-collect-detail-page.tsx` | src/sections | 10 |
| `src/sections/debts/pages/debts-collect-page.tsx` | src/sections | 10 |
| `src/sections/debts/pages/debts-list-page.tsx` | src/sections | 10 |
| `src/sections/debts/pages/index.ts` | src/sections | 4 |
| `src/sections/expenses/components.ts` | src/sections | 13 |
| `src/sections/expenses/pages/expense-form-page.tsx` | src/sections | 10 |
| `src/sections/expenses/pages/expenses-list-page.tsx` | src/sections | 10 |
| `src/sections/expenses/pages/index.ts` | src/sections | 3 |
| `src/sections/formula-lab/components.ts` | src/sections | 13 |
| `src/sections/formula-lab/pages/formula-lab-page.tsx` | src/sections | 10 |
| `src/sections/formula-lab/pages/index.ts` | src/sections | 3 |
| `src/sections/formula-lab/pages/pricing-drafts-page.tsx` | src/sections | 10 |
| `src/sections/formulas/components.ts` | src/sections | 13 |
| `src/sections/formulas/pages/category-manager-page.tsx` | src/sections | 10 |
| `src/sections/formulas/pages/formula-detail-page.tsx` | src/sections | 15 |
| `src/sections/formulas/pages/formula-form-page.tsx` | src/sections | 18 |
| `src/sections/formulas/pages/formula-store-gate.tsx` | src/sections | 34 |
| `src/sections/formulas/pages/formula-versions-page.tsx` | src/sections | 15 |
| `src/sections/formulas/pages/formulas-list-page.tsx` | src/sections | 10 |
| `src/sections/formulas/pages/index.ts` | src/sections | 7 |
| `src/sections/formulas/pages/quality-manager-page.tsx` | src/sections | 10 |
| `src/sections/inventory/components.ts` | src/sections | 13 |
| `src/sections/inventory/pages/add.tsx` | src/sections | 10 |
| `src/sections/inventory/pages/index.ts` | src/sections | 4 |
| `src/sections/inventory/pages/list.tsx` | src/sections | 10 |
| `src/sections/inventory/pages/movements.tsx` | src/sections | 10 |
| `src/sections/invoices/components.ts` | src/sections | 13 |
| `src/sections/invoices/pages/detail.tsx` | src/sections | 10 |
| `src/sections/invoices/pages/form.tsx` | src/sections | 10 |
| `src/sections/invoices/pages/index.ts` | src/sections | 4 |
| `src/sections/invoices/pages/list.tsx` | src/sections | 10 |
| `src/sections/packaging/components.ts` | src/sections | 13 |
| `src/sections/packaging/pages/index.ts` | src/sections | 2 |
| `src/sections/packaging/pages/packaging-page.tsx` | src/sections | 10 |
| `src/sections/pos/components.ts` | src/sections | 13 |
| `src/sections/pos/pages/index.ts` | src/sections | 2 |
| `src/sections/pos/pages/pos-page.tsx` | src/sections | 10 |
| `src/sections/production/components.ts` | src/sections | 13 |
| `src/sections/production/pages/index.ts` | src/sections | 4 |
| `src/sections/production/pages/production-detail-page.tsx` | src/sections | 10 |
| `src/sections/production/pages/production-form-page.tsx` | src/sections | 10 |
| `src/sections/production/pages/production-list-page.tsx` | src/sections | 10 |
| `src/sections/products/components.ts` | src/sections | 13 |
| `src/sections/products/pages/detail.tsx` | src/sections | 10 |
| `src/sections/products/pages/form.tsx` | src/sections | 10 |
| `src/sections/products/pages/index.ts` | src/sections | 4 |
| `src/sections/products/pages/list.tsx` | src/sections | 10 |
| `src/sections/purchases/components.ts` | src/sections | 13 |
| `src/sections/purchases/pages/index.ts` | src/sections | 2 |
| `src/sections/purchases/pages/purchases.tsx` | src/sections | 18 |
| `src/sections/raw-materials/components.ts` | src/sections | 26 |
| `src/sections/raw-materials/data/fields.tsx` | src/sections | 55 |
| `src/sections/raw-materials/pages/details.tsx` | src/sections | 10 |
| `src/sections/raw-materials/pages/form.tsx` | src/sections | 10 |
| `src/sections/raw-materials/pages/index.ts` | src/sections | 6 |
| `src/sections/raw-materials/pages/list.tsx` | src/sections | 10 |
| `src/sections/raw-materials/pages/price-list.tsx` | src/sections | 10 |
| `src/sections/raw-materials/pages/prices.tsx` | src/sections | 10 |
| `src/sections/reports/components.ts` | src/sections | 13 |
| `src/sections/reports/pages/index.ts` | src/sections | 3 |
| `src/sections/reports/pages/report-detail-page.tsx` | src/sections | 10 |
| `src/sections/reports/pages/reports-list-page.tsx` | src/sections | 10 |
| `src/sections/sales/components.ts` | src/sections | 13 |
| `src/sections/sales/pages/index.ts` | src/sections | 3 |
| `src/sections/sales/pages/sales-form-page.tsx` | src/sections | 10 |
| `src/sections/sales/pages/sales-list-page.tsx` | src/sections | 10 |
| `src/sections/settings/components.ts` | src/sections | 13 |
| `src/sections/settings/pages/index.ts` | src/sections | 2 |
| `src/sections/settings/pages/settings-page.tsx` | src/sections | 9 |
| `src/sections/suppliers/components.ts` | src/sections | 13 |
| `src/sections/suppliers/pages/details.tsx` | src/sections | 10 |
| `src/sections/suppliers/pages/form.tsx` | src/sections | 10 |
| `src/sections/suppliers/pages/index.ts` | src/sections | 5 |
| `src/sections/suppliers/pages/list.tsx` | src/sections | 10 |
| `src/sections/suppliers/pages/materials.tsx` | src/sections | 10 |
| `src/sections/warehouses/components.ts` | src/sections | 13 |
| `src/sections/warehouses/pages/index.ts` | src/sections | 2 |
| `src/sections/warehouses/pages/warehouses-list-page.tsx` | src/sections | 10 |
| `scripts/agents-parallel.mjs` | scripts/agents-parallel.mjs | 14 |
| `scripts/auto-commit.mjs` | scripts/auto-commit.mjs | 79 |
| `scripts/backup-core.mjs` | scripts/backup-core.mjs | 388 |
| `scripts/backup-e2e-test.mjs` | scripts/backup-e2e-test.mjs | 64 |
| `scripts/backup-guard-test.mjs` | scripts/backup-guard-test.mjs | 58 |
| `scripts/backup-guard.mjs` | scripts/backup-guard.mjs | 140 |
| `scripts/backup-integrity-test.mjs` | scripts/backup-integrity-test.mjs | 38 |
| `scripts/backup-link-commit.mjs` | scripts/backup-link-commit.mjs | 109 |
| `scripts/backup-phase5-test.mjs` | scripts/backup-phase5-test.mjs | 45 |
| `scripts/backup-safety-real-test.mjs` | scripts/backup-safety-real-test.mjs | 44 |
| `scripts/backup-safety-test.mjs` | scripts/backup-safety-test.mjs | 52 |
| `scripts/backup-symlink-test.mjs` | scripts/backup-symlink-test.mjs | 16 |
| `scripts/backup-watch.mjs` | scripts/backup-watch.mjs | 182 |
| `scripts/browser-css-audit.js` | scripts/browser-css-audit.js | 126 |
| `scripts/central-button-guard.mjs` | scripts/central-button-guard.mjs | 271 |
| `scripts/centralization-guard.mjs` | scripts/centralization-guard.mjs | 373 |
| `scripts/color-resolve-check.mjs` | scripts/color-resolve-check.mjs | 184 |
| `scripts/control-policy.mjs` | scripts/control-policy.mjs | 119 |
| `scripts/control-wiring-test.mjs` | scripts/control-wiring-test.mjs | 104 |
| `scripts/create-first-admin.mjs` | scripts/create-first-admin.mjs | 123 |
| `scripts/css-dedupe.mjs` | scripts/css-dedupe.mjs | 375 |
| `scripts/css-dupes-report.mjs` | scripts/css-dupes-report.mjs | 167 |
| `scripts/css-integrity.mjs` | scripts/css-integrity.mjs | 335 |
| `scripts/css-priority-prune.mjs` | scripts/css-priority-prune.mjs | 233 |
| `scripts/css-root-merge.mjs` | scripts/css-root-merge.mjs | 241 |
| `scripts/db-status.cjs` | scripts/db-status.cjs | 108 |
| `scripts/db-watch.cjs` | scripts/db-watch.cjs | 189 |
| `scripts/design-centralize-fix.mjs` | scripts/design-centralize-fix.mjs | 31 |
| `scripts/design-centralize-fix2.mjs` | scripts/design-centralize-fix2.mjs | 28 |
| `scripts/design-centralize-sizes.mjs` | scripts/design-centralize-sizes.mjs | 75 |
| `scripts/design-centralize-tailwind.mjs` | scripts/design-centralize-tailwind.mjs | 123 |
| `scripts/design-centralize-ts.mjs` | scripts/design-centralize-ts.mjs | 76 |
| `scripts/design-centralize.mjs` | scripts/design-centralize.mjs | 133 |
| `scripts/design-guard.mjs` | scripts/design-guard.mjs | 141 |
| `scripts/design-lint.mjs` | scripts/design-lint.mjs | 175 |
| `scripts/design-marker-guard.mjs` | scripts/design-marker-guard.mjs | 187 |
| `scripts/design-surfaces.mjs` | scripts/design-surfaces.mjs | 127 |
| `scripts/desktop-build.mjs` | scripts/desktop-build.mjs | 41 |
| `scripts/dev-db.cjs` | scripts/dev-db.cjs | 326 |
| `scripts/dev-run.mjs` | scripts/dev-run.mjs | 77 |
| `scripts/dev-warmup.mjs` | scripts/dev-warmup.mjs | 124 |
| `scripts/dev-watch.mjs` | scripts/dev-watch.mjs | 172 |
| `scripts/extract-inline-styles.cjs` | scripts/extract-inline-styles.cjs | 232 |
| `scripts/finalization-audit.cjs` | scripts/finalization-audit.cjs | 135 |
| `scripts/formula-migration-verify.mjs` | scripts/formula-migration-verify.mjs | 39 |
| `scripts/gen-palette-ts.mjs` | scripts/gen-palette-ts.mjs | 48 |
| `scripts/gen-palette-usage.mjs` | scripts/gen-palette-usage.mjs | 63 |
| `scripts/guard-design.mjs` | scripts/guard-design.mjs | 169 |
| `scripts/lib/css-parse.mjs` | scripts/lib | 217 |
| `scripts/lib/css-selector.mjs` | scripts/lib | 162 |
| `scripts/lint-scope.mjs` | scripts/lint-scope.mjs | 164 |
| `scripts/migrate.mjs` | scripts/migrate.mjs | 75 |
| `scripts/migrations/000_erp_packaging_items.sql` | Migration: approval required | 35 |
| `scripts/migrations/001_add_section.sql` | Migration: approval required | 47 |
| `scripts/migrations/002_add_category_section.sql` | Migration: approval required | 14 |
| `scripts/migrations/003_add_currencies.sql` | Migration: approval required | 111 |
| `scripts/migrations/004_erp_completion.sql` | Migration: approval required | 146 |
| `scripts/migrations/005_warehouses.sql` | Migration: approval required | 109 |
| `scripts/migrations/006_audit_indexes.sql` | Migration: approval required | 19 |
| `scripts/migrations/007_purchases.sql` | Migration: approval required | 132 |
| `scripts/migrations/008_production_statuses.sql` | Migration: approval required | 18 |
| `scripts/migrations/009_pos.sql` | Migration: approval required | 66 |
| `scripts/migrations/010_barcodes.sql` | Migration: approval required | 39 |
| `scripts/migrations/011_user_sessions.sql` | Migration: approval required | 22 |
| `scripts/migrations/012_bootstrap.sql` | Migration: approval required | 13 |
| `scripts/migrations/013_phase1_currency_pinning.sql` | Migration: approval required | 16 |
| `scripts/migrations/014_idempotency_keys.down.sql` | Migration: approval required | 6 |
| `scripts/migrations/014_idempotency_keys.sql` | Migration: approval required | 43 |
| `scripts/migrations/015_unique_document_numbers.down.sql` | Migration: approval required | 4 |
| `scripts/migrations/015_unique_document_numbers.sql` | Migration: approval required | 24 |
| `scripts/migrations/016_warehouse_selection.down.sql` | Migration: approval required | 7 |
| `scripts/migrations/016_warehouse_selection.sql` | Migration: approval required | 19 |
| `scripts/migrations/017_accounting_accounts.down.sql` | Migration: approval required | 3 |
| `scripts/migrations/017_accounting_accounts.sql` | Migration: approval required | 31 |
| `scripts/migrations/018_accounting_journal.down.sql` | Migration: approval required | 4 |
| `scripts/migrations/018_accounting_journal.sql` | Migration: approval required | 51 |
| `scripts/purge-idempotency.mjs` | scripts/purge-idempotency.mjs | 34 |
| `scripts/qa/analyze-important.mjs` | scripts/qa | 53 |
| `scripts/qa/btn-audit.mjs` | scripts/qa | 25 |
| `scripts/qa/diff.mjs` | scripts/qa | 24 |
| `scripts/qa/extract-important.mjs` | scripts/qa | 15 |
| `scripts/qa/icon-audit.mjs` | scripts/qa | 31 |
| `scripts/qa/mshots.mjs` | scripts/qa | 41 |
| `scripts/qa/shots-d.mjs` | scripts/qa | 32 |
| `scripts/qa/shots.mjs` | scripts/qa | 31 |
| `scripts/report-design-debt.mjs` | scripts/report-design-debt.mjs | 128 |
| `scripts/seed-categories.mjs` | scripts/seed-categories.mjs | 83 |
| `scripts/seed-demo-data.mjs` | scripts/seed-demo-data.mjs | 1997 |
| `scripts/seed.mjs` | scripts/seed.mjs | 90 |
| `scripts/start-standalone.mjs` | scripts/start-standalone.mjs | 52 |
| `scripts/template-check.cjs` | scripts/template-check.cjs | 44 |
| `scripts/template-guard.mjs` | scripts/template-guard.mjs | 72 |
| `scripts/tests/apply-014.cjs` | scripts/tests | 22 |
| `scripts/tests/blocks-check.cjs` | scripts/tests | 145 |
| `scripts/tests/blocks-guards.cjs` | scripts/tests | 225 |
| `scripts/tests/blocks-inventory.cjs` | scripts/tests | 196 |
| `scripts/tests/cancel-refund.mjs` | scripts/tests | 126 |
| `scripts/tests/clone-schema.cjs` | scripts/tests | 110 |
| `scripts/tests/design-consistency.cjs` | scripts/tests | 147 |
| `scripts/tests/domain-golden.mjs` | scripts/tests | 135 |
| `scripts/tests/duplicate-functions.cjs` | scripts/tests | 128 |
| `scripts/tests/duplicates-guard.cjs` | scripts/tests | 181 |
| `scripts/tests/e2e-count.mjs` | scripts/tests | 16 |
| `scripts/tests/e2e-inspect.mjs` | scripts/tests | 25 |
| `scripts/tests/e2e-integration.mjs` | scripts/tests | 125 |
| `scripts/tests/e2e-preflight-refusal.mjs` | scripts/tests | 19 |
| `scripts/tests/e2e-preflight.mjs` | scripts/tests | 31 |
| `scripts/tests/electron-cdp.mjs` | scripts/tests | 43 |
| `scripts/tests/electron-viewport.mjs` | scripts/tests | 32 |
| `scripts/tests/grn-draft-test.mjs` | scripts/tests | 46 |
| `scripts/tests/http-idempotency-test.mjs` | scripts/tests | 285 |
| `scripts/tests/idempotency-test.mjs` | scripts/tests | 253 |
| `scripts/tests/inventory-concurrency.mjs` | scripts/tests | 94 |
| `scripts/tests/mk-test-db.cjs` | scripts/tests | 34 |
| `scripts/tests/module-integrity.cjs` | scripts/tests | 262 |
| `scripts/tests/move-stock-concurrency.mjs` | scripts/tests | 82 |
| `scripts/tests/page-coverage.cjs` | scripts/tests | 195 |
| `scripts/tests/qa-audit.cjs` | scripts/tests | 72 |
| `scripts/tests/render-safety.cjs` | scripts/tests | 220 |
| `scripts/tests/reports-debug.mjs` | scripts/tests | 21 |
| `scripts/tests/returns-refund.mjs` | scripts/tests | 152 |
| `scripts/tests/route-coverage.cjs` | scripts/tests | 183 |
| `scripts/tests/table-layout-audit.mjs` | scripts/tests | 137 |
| `scripts/tests/template-inventory.cjs` | scripts/tests | 228 |
| `scripts/tests/ui-idempotency-test.mjs` | scripts/tests | 119 |
| `scripts/tests/visual-parity-diff.cjs` | scripts/tests | 41 |
| `scripts/tests/visual-parity-only-paths.cjs` | scripts/tests | 22 |
| `scripts/tests/visual-parity-route-diff.cjs` | scripts/tests | 42 |
| `scripts/tests/visual-parity-snapshot.cjs` | scripts/tests | 96 |
| `scripts/tests/warehouse-selection.mjs` | scripts/tests | 228 |
| `scripts/verify.mjs` | scripts/verify.mjs | 299 |
| `scripts/visual-control-verify.mjs` | scripts/visual-control-verify.mjs | 82 |
| `scripts/visual-css-verify.cjs` | scripts/visual-css-verify.cjs | 407 |
| `electron/main.cjs` | electron/main.cjs | 230 |
| `electron/pg-manager.cjs` | electron/pg-manager.cjs | 161 |
| `electron/preload.cjs` | electron/preload.cjs | 136 |
| `electron/window-ipc.cjs` | electron/window-ipc.cjs | 272 |
| `electron/window-state.cjs` | electron/window-state.cjs | 85 |
| `e2e/adaptive-visual-audit.spec.ts` | e2e/adaptive-visual-audit.spec.ts | 308 |
| `e2e/adaptive.spec.ts` | e2e/adaptive.spec.ts | 105 |
| `e2e/api-smoke.spec.ts` | e2e/api-smoke.spec.ts | 50 |
| `e2e/bravo-erp.spec.ts` | e2e/bravo-erp.spec.ts | 286 |
| `e2e/complete-system.spec.ts` | e2e/complete-system.spec.ts | 44 |
| `e2e/design-system.spec.ts` | e2e/design-system.spec.ts | 18 |
| `e2e/full-ui-interaction.spec.ts` | e2e/full-ui-interaction.spec.ts | 146 |
| `e2e/full-width.spec.ts` | e2e/full-width.spec.ts | 152 |
| `e2e/mobile-matrix.spec.ts` | e2e/mobile-matrix.spec.ts | 100 |
| `e2e/phase0-template-system.spec.ts` | e2e/phase0-template-system.spec.ts | 208 |
| `e2e/phase1-golden2.spec.ts` | e2e/phase1-golden2.spec.ts | 32 |
| `e2e/phase1d-golden.spec.ts` | e2e/phase1d-golden.spec.ts | 35 |
| `e2e/playwright.permanent.config.ts` | e2e/playwright.permanent.config.ts | 19 |
| `e2e/verify-fixes.spec.ts` | e2e/verify-fixes.spec.ts | 49 |
