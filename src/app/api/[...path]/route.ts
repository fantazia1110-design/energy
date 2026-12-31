import { NextRequest, NextResponse } from 'next/server';
import { s_app_api_v1_control_runtime_route__GET, s_app_api_warehouses_stocktakes_id_post_route__POST, s_app_api_academy_lessons_route__GET, s_app_api_academy_lessons_route__POST, s_app_api_accounting_accounts_route__GET, s_app_api_accounting_accounts_route__POST, s_app_api_accounting_aging_route__GET, s_app_api_accounting_balance_sheet_route__GET, s_app_api_accounting_income_statement_route__GET, s_app_api_accounting_journal_route__GET, s_app_api_accounting_journal_route__POST, s_app_api_accounting_ledger_route__GET, s_app_api_accounting_opening_route__GET, s_app_api_accounting_opening_route__POST, s_app_api_accounting_trial_balance_route__GET, s_app_api_auth_can_route__GET, s_app_api_auth_csrf_route__GET, s_app_api_auth_login_route__POST, s_app_api_auth_logout_route__POST, s_app_api_auth_session_route__GET, s_app_api_auth_setup_route__GET, s_app_api_auth_setup_route__POST, s_app_api_backups_analysis_route__GET, s_app_api_backups_log_route__GET, s_app_api_backups_restore_route__POST, s_app_api_backups_snapshots_route__GET, s_app_api_backups_stats_route__GET, s_app_api_backups_verify_route__POST, s_app_api_currencies_sync_route__POST, s_app_api_eta_documents_route__GET, s_app_api_eta_documents_route__POST, s_app_api_eta_validate_route__POST, s_app_api_inventory_adjust_route__POST, s_app_api_inventory_lots_route__GET, s_app_api_inventory_movements_route__GET, s_app_api_inventory_movements_route__POST, s_app_api_platform_database_targets_route__GET, s_app_api_platform_login_route__POST, s_app_api_platform_logout_route__POST, s_app_api_platform_plans_route__GET, s_app_api_platform_plans_route__POST, s_app_api_platform_session_route__GET, s_app_api_platform_tenants_route__GET, s_app_api_platform_tenants_route__PATCH, s_app_api_platform_tenants_route__POST, s_app_api_pos_held_route__GET, s_app_api_pos_held_route__POST, s_app_api_pos_lookup_route__GET, s_app_api_pos_shifts_route__GET, s_app_api_pos_shifts_route__POST, s_app_api_pos_system_customer_route__GET, s_app_api_production_batches_preview_route__POST, s_app_api_purchases_summary_route__GET, s_app_api_reports_summary_route__GET, s_app_api_units_sync_route__POST, s_app_api_v1_audit_route__GET, s_app_api_v1_settings_route__GET, s_app_api_v1_settings_route__PUT, s_app_api_v1_settings_route__POST, s_app_api_warehouses_stocktakes_route__GET, s_app_api_warehouses_stocktakes_route__POST, s_app_api_warehouses_transfers_route__GET, s_app_api_warehouses_transfers_route__POST, s_app_api_academy_lessons_id_route__GET, s_app_api_academy_lessons_id_route__PUT, s_app_api_academy_lessons_id_route__DELETE, s_app_api_books_id_download_route__GET, s_app_api_cheques_id_transition_route__POST, s_app_api_customers_id_payments_route__POST, s_app_api_eta_documents_id_route__GET, s_app_api_invoices_id_returns_route__GET, s_app_api_invoices_id_returns_route__POST, s_app_api_pos_held_id_route__GET, s_app_api_pos_held_id_route__DELETE, s_app_api_pos_shifts_id_route__GET, s_app_api_production_batches_id_availability_route__GET, s_app_api_production_batches_id_purchase_orders_route__POST, s_app_api_products_id_barcodes_route__GET, s_app_api_products_id_barcodes_route__POST, s_app_api_products_id_packaging_route__GET, s_app_api_products_id_packaging_route__POST, s_app_api_products_id_packaging_route__DELETE, s_app_api_raw_materials_id_prices_route__GET, s_app_api_raw_materials_id_prices_route__POST, s_app_api_suppliers_id_account_route__GET, s_app_api_suppliers_id_payments_route__GET, s_app_api_suppliers_id_payments_route__POST, s_app_api_warehouses_id_seed_route__POST, s_app_api_warehouses_stocktakes_id_route__GET, s_app_api_products_id_barcodes_barcodeId_route__PATCH, s_app_api_products_id_barcodes_barcodeId_route__DELETE, s_app_api_app_version_route__GET, s_app_api_audit_logs_route__GET, s_app_api_books_route__GET, s_app_api_books_route__POST, s_app_api_categories_route__GET, s_app_api_categories_route__POST, s_app_api_cheques_route__GET, s_app_api_cheques_route__POST, s_app_api_currencies_route__GET, s_app_api_currencies_route__POST, s_app_api_customers_route__GET, s_app_api_customers_route__POST, s_app_api_debts_route__GET, s_app_api_expenses_route__GET, s_app_api_expenses_route__POST, s_app_api_formula_pricing_route__GET, s_app_api_formula_pricing_route__POST, s_app_api_formulas_route__GET, s_app_api_formulas_route__POST, s_app_api_goods_receipts_route__GET, s_app_api_goods_receipts_route__POST, s_app_api_health_route__GET, s_app_api_invoices_route__GET, s_app_api_invoices_route__POST, s_app_api_lab_formulas_route__POST, s_app_api_notifications_route__GET, s_app_api_packaging_route__GET, s_app_api_packaging_route__POST, s_app_api_price_lists_route__GET, s_app_api_price_lists_route__POST, s_app_api_production_batches_route__GET, s_app_api_production_batches_route__POST, s_app_api_products_route__GET, s_app_api_products_route__POST, s_app_api_purchase_orders_route__GET, s_app_api_purchase_orders_route__POST, s_app_api_purchase_returns_route__GET, s_app_api_purchase_returns_route__POST, s_app_api_rates_route__GET, s_app_api_raw_material_form_options_route__GET, s_app_api_raw_materials_route__GET, s_app_api_raw_materials_route__POST, s_app_api_settings_route__GET, s_app_api_settings_route__PUT, s_app_api_suppliers_route__GET, s_app_api_suppliers_route__POST, s_app_api_units_route__GET, s_app_api_units_route__POST, s_app_api_users_route__GET, s_app_api_users_route__POST, s_app_api_warehouse_sections_route__GET, s_app_api_warehouse_sections_route__PUT, s_app_api_warehouses_route__GET, s_app_api_warehouses_route__POST, s_app_api_books_id_route__GET, s_app_api_books_id_route__PUT, s_app_api_books_id_route__DELETE, s_app_api_categories_id_route__PUT, s_app_api_categories_id_route__DELETE, s_app_api_cheques_id_route__GET, s_app_api_currencies_id_route__PUT, s_app_api_currencies_id_route__DELETE, s_app_api_customers_id_route__GET, s_app_api_customers_id_route__PUT, s_app_api_customers_id_route__DELETE, s_app_api_expenses_id_route__DELETE, s_app_api_expenses_id_route__GET, s_app_api_expenses_id_route__PUT, s_app_api_formulas_id_route__GET, s_app_api_formulas_id_route__PUT, s_app_api_formulas_id_route__DELETE, s_app_api_goods_receipts_id_route__GET, s_app_api_invoices_id_route__GET, s_app_api_invoices_id_route__PUT, s_app_api_invoices_id_route__DELETE, s_app_api_packaging_id_route__GET, s_app_api_packaging_id_route__PUT, s_app_api_packaging_id_route__DELETE, s_app_api_price_lists_id_route__PUT, s_app_api_price_lists_id_route__DELETE, s_app_api_production_batches_id_route__GET, s_app_api_production_batches_id_route__PUT, s_app_api_production_batches_id_route__DELETE, s_app_api_products_id_route__GET, s_app_api_products_id_route__PUT, s_app_api_products_id_route__DELETE, s_app_api_purchase_orders_id_route__GET, s_app_api_purchase_orders_id_route__PUT, s_app_api_purchase_orders_id_route__DELETE, s_app_api_purchase_returns_id_route__GET, s_app_api_raw_materials_id_route__GET, s_app_api_raw_materials_id_route__PUT, s_app_api_raw_materials_id_route__DELETE, s_app_api_suppliers_id_route__GET, s_app_api_suppliers_id_route__PUT, s_app_api_suppliers_id_route__DELETE, s_app_api_tenant_pilot_kind_route__GET, s_app_api_units_id_route__PUT, s_app_api_units_id_route__DELETE, s_app_api_users_id_route__PUT, s_app_api_warehouses_id_route__GET, s_app_api_warehouses_id_route__PATCH, s_app_api_warehouses_id_route__DELETE } from '@/server';

export const dynamic = 'force-dynamic';

type H = (req: any, ctx: any) => Promise<Response> | Response;
const TABLE: [RegExp, string[], Record<string, H | undefined>][] = [
  [/^\/api\/v1\/control\/runtime\/?$/, [], { GET: s_app_api_v1_control_runtime_route__GET }],  /* src/app/api/v1/control/runtime/route.ts */
  [/^\/api\/warehouses\/stocktakes\/([^\/]+)\/post\/?$/, ['id'], { POST: s_app_api_warehouses_stocktakes_id_post_route__POST }],  /* src/app/api/warehouses/stocktakes/[id]/post/route.ts */
  [/^\/api\/academy\/lessons\/?$/, [], { GET: s_app_api_academy_lessons_route__GET, POST: s_app_api_academy_lessons_route__POST }],  /* src/app/api/academy/lessons/route.ts */
  [/^\/api\/accounting\/accounts\/?$/, [], { GET: s_app_api_accounting_accounts_route__GET, POST: s_app_api_accounting_accounts_route__POST }],  /* src/app/api/accounting/accounts/route.ts */
  [/^\/api\/accounting\/aging\/?$/, [], { GET: s_app_api_accounting_aging_route__GET }],  /* src/app/api/accounting/aging/route.ts */
  [/^\/api\/accounting\/balance\-sheet\/?$/, [], { GET: s_app_api_accounting_balance_sheet_route__GET }],  /* src/app/api/accounting/balance-sheet/route.ts */
  [/^\/api\/accounting\/income\-statement\/?$/, [], { GET: s_app_api_accounting_income_statement_route__GET }],  /* src/app/api/accounting/income-statement/route.ts */
  [/^\/api\/accounting\/journal\/?$/, [], { GET: s_app_api_accounting_journal_route__GET, POST: s_app_api_accounting_journal_route__POST }],  /* src/app/api/accounting/journal/route.ts */
  [/^\/api\/accounting\/ledger\/?$/, [], { GET: s_app_api_accounting_ledger_route__GET }],  /* src/app/api/accounting/ledger/route.ts */
  [/^\/api\/accounting\/opening\/?$/, [], { GET: s_app_api_accounting_opening_route__GET, POST: s_app_api_accounting_opening_route__POST }],  /* src/app/api/accounting/opening/route.ts */
  [/^\/api\/accounting\/trial\-balance\/?$/, [], { GET: s_app_api_accounting_trial_balance_route__GET }],  /* src/app/api/accounting/trial-balance/route.ts */
  [/^\/api\/auth\/can\/?$/, [], { GET: s_app_api_auth_can_route__GET }],  /* src/app/api/auth/can/route.ts */
  [/^\/api\/auth\/csrf\/?$/, [], { GET: s_app_api_auth_csrf_route__GET }],  /* src/app/api/auth/csrf/route.ts */
  [/^\/api\/auth\/login\/?$/, [], { POST: s_app_api_auth_login_route__POST }],  /* src/app/api/auth/login/route.ts */
  [/^\/api\/auth\/logout\/?$/, [], { POST: s_app_api_auth_logout_route__POST }],  /* src/app/api/auth/logout/route.ts */
  [/^\/api\/auth\/session\/?$/, [], { GET: s_app_api_auth_session_route__GET }],  /* src/app/api/auth/session/route.ts */
  [/^\/api\/auth\/setup\/?$/, [], { GET: s_app_api_auth_setup_route__GET, POST: s_app_api_auth_setup_route__POST }],  /* src/app/api/auth/setup/route.ts */
  [/^\/api\/backups\/analysis\/?$/, [], { GET: s_app_api_backups_analysis_route__GET }],  /* src/app/api/backups/analysis/route.ts */
  [/^\/api\/backups\/log\/?$/, [], { GET: s_app_api_backups_log_route__GET }],  /* src/app/api/backups/log/route.ts */
  [/^\/api\/backups\/restore\/?$/, [], { POST: s_app_api_backups_restore_route__POST }],  /* src/app/api/backups/restore/route.ts */
  [/^\/api\/backups\/snapshots\/?$/, [], { GET: s_app_api_backups_snapshots_route__GET }],  /* src/app/api/backups/snapshots/route.ts */
  [/^\/api\/backups\/stats\/?$/, [], { GET: s_app_api_backups_stats_route__GET }],  /* src/app/api/backups/stats/route.ts */
  [/^\/api\/backups\/verify\/?$/, [], { POST: s_app_api_backups_verify_route__POST }],  /* src/app/api/backups/verify/route.ts */
  [/^\/api\/currencies\/sync\/?$/, [], { POST: s_app_api_currencies_sync_route__POST }],  /* src/app/api/currencies/sync/route.ts */
  [/^\/api\/eta\/documents\/?$/, [], { GET: s_app_api_eta_documents_route__GET, POST: s_app_api_eta_documents_route__POST }],  /* src/app/api/eta/documents/route.ts */
  [/^\/api\/eta\/validate\/?$/, [], { POST: s_app_api_eta_validate_route__POST }],  /* src/app/api/eta/validate/route.ts */
  [/^\/api\/inventory\/adjust\/?$/, [], { POST: s_app_api_inventory_adjust_route__POST }],  /* src/app/api/inventory/adjust/route.ts */
  [/^\/api\/inventory\/lots\/?$/, [], { GET: s_app_api_inventory_lots_route__GET }],  /* src/app/api/inventory/lots/route.ts */
  [/^\/api\/inventory\/movements\/?$/, [], { GET: s_app_api_inventory_movements_route__GET, POST: s_app_api_inventory_movements_route__POST }],  /* src/app/api/inventory/movements/route.ts */
  [/^\/api\/platform\/database\-targets\/?$/, [], { GET: s_app_api_platform_database_targets_route__GET }],  /* src/app/api/platform/database-targets/route.ts */
  [/^\/api\/platform\/login\/?$/, [], { POST: s_app_api_platform_login_route__POST }],  /* src/app/api/platform/login/route.ts */
  [/^\/api\/platform\/logout\/?$/, [], { POST: s_app_api_platform_logout_route__POST }],  /* src/app/api/platform/logout/route.ts */
  [/^\/api\/platform\/plans\/?$/, [], { GET: s_app_api_platform_plans_route__GET, POST: s_app_api_platform_plans_route__POST }],  /* src/app/api/platform/plans/route.ts */
  [/^\/api\/platform\/session\/?$/, [], { GET: s_app_api_platform_session_route__GET }],  /* src/app/api/platform/session/route.ts */
  [/^\/api\/platform\/tenants\/?$/, [], { GET: s_app_api_platform_tenants_route__GET, PATCH: s_app_api_platform_tenants_route__PATCH, POST: s_app_api_platform_tenants_route__POST }],  /* src/app/api/platform/tenants/route.ts */
  [/^\/api\/pos\/held\/?$/, [], { GET: s_app_api_pos_held_route__GET, POST: s_app_api_pos_held_route__POST }],  /* src/app/api/pos/held/route.ts */
  [/^\/api\/pos\/lookup\/?$/, [], { GET: s_app_api_pos_lookup_route__GET }],  /* src/app/api/pos/lookup/route.ts */
  [/^\/api\/pos\/shifts\/?$/, [], { GET: s_app_api_pos_shifts_route__GET, POST: s_app_api_pos_shifts_route__POST }],  /* src/app/api/pos/shifts/route.ts */
  [/^\/api\/pos\/system\-customer\/?$/, [], { GET: s_app_api_pos_system_customer_route__GET }],  /* src/app/api/pos/system-customer/route.ts */
  [/^\/api\/production\-batches\/preview\/?$/, [], { POST: s_app_api_production_batches_preview_route__POST }],  /* src/app/api/production-batches/preview/route.ts */
  [/^\/api\/purchases\/summary\/?$/, [], { GET: s_app_api_purchases_summary_route__GET }],  /* src/app/api/purchases/summary/route.ts */
  [/^\/api\/reports\/summary\/?$/, [], { GET: s_app_api_reports_summary_route__GET }],  /* src/app/api/reports/summary/route.ts */
  [/^\/api\/units\/sync\/?$/, [], { POST: s_app_api_units_sync_route__POST }],  /* src/app/api/units/sync/route.ts */
  [/^\/api\/v1\/audit\/?$/, [], { GET: s_app_api_v1_audit_route__GET }],  /* src/app/api/v1/audit/route.ts */
  [/^\/api\/v1\/settings\/?$/, [], { GET: s_app_api_v1_settings_route__GET, PUT: s_app_api_v1_settings_route__PUT, POST: s_app_api_v1_settings_route__POST }],  /* src/app/api/v1/settings/route.ts */
  [/^\/api\/warehouses\/stocktakes\/?$/, [], { GET: s_app_api_warehouses_stocktakes_route__GET, POST: s_app_api_warehouses_stocktakes_route__POST }],  /* src/app/api/warehouses/stocktakes/route.ts */
  [/^\/api\/warehouses\/transfers\/?$/, [], { GET: s_app_api_warehouses_transfers_route__GET, POST: s_app_api_warehouses_transfers_route__POST }],  /* src/app/api/warehouses/transfers/route.ts */
  [/^\/api\/academy\/lessons\/([^\/]+)\/?$/, ['id'], { GET: s_app_api_academy_lessons_id_route__GET, PUT: s_app_api_academy_lessons_id_route__PUT, DELETE: s_app_api_academy_lessons_id_route__DELETE }],  /* src/app/api/academy/lessons/[id]/route.ts */
  [/^\/api\/books\/([^\/]+)\/download\/?$/, ['id'], { GET: s_app_api_books_id_download_route__GET }],  /* src/app/api/books/[id]/download/route.ts */
  [/^\/api\/cheques\/([^\/]+)\/transition\/?$/, ['id'], { POST: s_app_api_cheques_id_transition_route__POST }],  /* src/app/api/cheques/[id]/transition/route.ts */
  [/^\/api\/customers\/([^\/]+)\/payments\/?$/, ['id'], { POST: s_app_api_customers_id_payments_route__POST }],  /* src/app/api/customers/[id]/payments/route.ts */
  [/^\/api\/eta\/documents\/([^\/]+)\/?$/, ['id'], { GET: s_app_api_eta_documents_id_route__GET }],  /* src/app/api/eta/documents/[id]/route.ts */
  [/^\/api\/invoices\/([^\/]+)\/returns\/?$/, ['id'], { GET: s_app_api_invoices_id_returns_route__GET, POST: s_app_api_invoices_id_returns_route__POST }],  /* src/app/api/invoices/[id]/returns/route.ts */
  [/^\/api\/pos\/held\/([^\/]+)\/?$/, ['id'], { GET: s_app_api_pos_held_id_route__GET, DELETE: s_app_api_pos_held_id_route__DELETE }],  /* src/app/api/pos/held/[id]/route.ts */
  [/^\/api\/pos\/shifts\/([^\/]+)\/?$/, ['id'], { GET: s_app_api_pos_shifts_id_route__GET }],  /* src/app/api/pos/shifts/[id]/route.ts */
  [/^\/api\/production\-batches\/([^\/]+)\/availability\/?$/, ['id'], { GET: s_app_api_production_batches_id_availability_route__GET }],  /* src/app/api/production-batches/[id]/availability/route.ts */
  [/^\/api\/production\-batches\/([^\/]+)\/purchase\-orders\/?$/, ['id'], { POST: s_app_api_production_batches_id_purchase_orders_route__POST }],  /* src/app/api/production-batches/[id]/purchase-orders/route.ts */
  [/^\/api\/products\/([^\/]+)\/barcodes\/?$/, ['id'], { GET: s_app_api_products_id_barcodes_route__GET, POST: s_app_api_products_id_barcodes_route__POST }],  /* src/app/api/products/[id]/barcodes/route.ts */
  [/^\/api\/products\/([^\/]+)\/packaging\/?$/, ['id'], { GET: s_app_api_products_id_packaging_route__GET, POST: s_app_api_products_id_packaging_route__POST, DELETE: s_app_api_products_id_packaging_route__DELETE }],  /* src/app/api/products/[id]/packaging/route.ts */
  [/^\/api\/raw\-materials\/([^\/]+)\/prices\/?$/, ['id'], { GET: s_app_api_raw_materials_id_prices_route__GET, POST: s_app_api_raw_materials_id_prices_route__POST }],  /* src/app/api/raw-materials/[id]/prices/route.ts */
  [/^\/api\/suppliers\/([^\/]+)\/account\/?$/, ['id'], { GET: s_app_api_suppliers_id_account_route__GET }],  /* src/app/api/suppliers/[id]/account/route.ts */
  [/^\/api\/suppliers\/([^\/]+)\/payments\/?$/, ['id'], { GET: s_app_api_suppliers_id_payments_route__GET, POST: s_app_api_suppliers_id_payments_route__POST }],  /* src/app/api/suppliers/[id]/payments/route.ts */
  [/^\/api\/warehouses\/([^\/]+)\/seed\/?$/, ['id'], { POST: s_app_api_warehouses_id_seed_route__POST }],  /* src/app/api/warehouses/[id]/seed/route.ts */
  [/^\/api\/warehouses\/stocktakes\/([^\/]+)\/?$/, ['id'], { GET: s_app_api_warehouses_stocktakes_id_route__GET }],  /* src/app/api/warehouses/stocktakes/[id]/route.ts */
  [/^\/api\/products\/([^\/]+)\/barcodes\/([^\/]+)\/?$/, ['id', 'barcodeId'], { PATCH: s_app_api_products_id_barcodes_barcodeId_route__PATCH, DELETE: s_app_api_products_id_barcodes_barcodeId_route__DELETE }],  /* src/app/api/products/[id]/barcodes/[barcodeId]/route.ts */
  [/^\/api\/app\-version\/?$/, [], { GET: s_app_api_app_version_route__GET }],  /* src/app/api/app-version/route.ts */
  [/^\/api\/audit\-logs\/?$/, [], { GET: s_app_api_audit_logs_route__GET }],  /* src/app/api/audit-logs/route.ts */
  [/^\/api\/books\/?$/, [], { GET: s_app_api_books_route__GET, POST: s_app_api_books_route__POST }],  /* src/app/api/books/route.ts */
  [/^\/api\/categories\/?$/, [], { GET: s_app_api_categories_route__GET, POST: s_app_api_categories_route__POST }],  /* src/app/api/categories/route.ts */
  [/^\/api\/cheques\/?$/, [], { GET: s_app_api_cheques_route__GET, POST: s_app_api_cheques_route__POST }],  /* src/app/api/cheques/route.ts */
  [/^\/api\/currencies\/?$/, [], { GET: s_app_api_currencies_route__GET, POST: s_app_api_currencies_route__POST }],  /* src/app/api/currencies/route.ts */
  [/^\/api\/customers\/?$/, [], { GET: s_app_api_customers_route__GET, POST: s_app_api_customers_route__POST }],  /* src/app/api/customers/route.ts */
  [/^\/api\/debts\/?$/, [], { GET: s_app_api_debts_route__GET }],  /* src/app/api/debts/route.ts */
  [/^\/api\/expenses\/?$/, [], { GET: s_app_api_expenses_route__GET, POST: s_app_api_expenses_route__POST }],  /* src/app/api/expenses/route.ts */
  [/^\/api\/formula\-pricing\/?$/, [], { GET: s_app_api_formula_pricing_route__GET, POST: s_app_api_formula_pricing_route__POST }],  /* src/app/api/formula-pricing/route.ts */
  [/^\/api\/formulas\/?$/, [], { GET: s_app_api_formulas_route__GET, POST: s_app_api_formulas_route__POST }],  /* src/app/api/formulas/route.ts */
  [/^\/api\/goods\-receipts\/?$/, [], { GET: s_app_api_goods_receipts_route__GET, POST: s_app_api_goods_receipts_route__POST }],  /* src/app/api/goods-receipts/route.ts */
  [/^\/api\/health\/?$/, [], { GET: s_app_api_health_route__GET }],  /* src/app/api/health/route.ts */
  [/^\/api\/invoices\/?$/, [], { GET: s_app_api_invoices_route__GET, POST: s_app_api_invoices_route__POST }],  /* src/app/api/invoices/route.ts */
  [/^\/api\/lab\-formulas\/?$/, [], { POST: s_app_api_lab_formulas_route__POST }],  /* src/app/api/lab-formulas/route.ts */
  [/^\/api\/notifications\/?$/, [], { GET: s_app_api_notifications_route__GET }],  /* src/app/api/notifications/route.ts */
  [/^\/api\/packaging\/?$/, [], { GET: s_app_api_packaging_route__GET, POST: s_app_api_packaging_route__POST }],  /* src/app/api/packaging/route.ts */
  [/^\/api\/price\-lists\/?$/, [], { GET: s_app_api_price_lists_route__GET, POST: s_app_api_price_lists_route__POST }],  /* src/app/api/price-lists/route.ts */
  [/^\/api\/production\-batches\/?$/, [], { GET: s_app_api_production_batches_route__GET, POST: s_app_api_production_batches_route__POST }],  /* src/app/api/production-batches/route.ts */
  [/^\/api\/products\/?$/, [], { GET: s_app_api_products_route__GET, POST: s_app_api_products_route__POST }],  /* src/app/api/products/route.ts */
  [/^\/api\/purchase\-orders\/?$/, [], { GET: s_app_api_purchase_orders_route__GET, POST: s_app_api_purchase_orders_route__POST }],  /* src/app/api/purchase-orders/route.ts */
  [/^\/api\/purchase\-returns\/?$/, [], { GET: s_app_api_purchase_returns_route__GET, POST: s_app_api_purchase_returns_route__POST }],  /* src/app/api/purchase-returns/route.ts */
  [/^\/api\/rates\/?$/, [], { GET: s_app_api_rates_route__GET }],  /* src/app/api/rates/route.ts */
  [/^\/api\/raw\-material\-form\-options\/?$/, [], { GET: s_app_api_raw_material_form_options_route__GET }],  /* src/app/api/raw-material-form-options/route.ts */
  [/^\/api\/raw\-materials\/?$/, [], { GET: s_app_api_raw_materials_route__GET, POST: s_app_api_raw_materials_route__POST }],  /* src/app/api/raw-materials/route.ts */
  [/^\/api\/settings\/?$/, [], { GET: s_app_api_settings_route__GET, PUT: s_app_api_settings_route__PUT }],  /* src/app/api/settings/route.ts */
  [/^\/api\/suppliers\/?$/, [], { GET: s_app_api_suppliers_route__GET, POST: s_app_api_suppliers_route__POST }],  /* src/app/api/suppliers/route.ts */
  [/^\/api\/units\/?$/, [], { GET: s_app_api_units_route__GET, POST: s_app_api_units_route__POST }],  /* src/app/api/units/route.ts */
  [/^\/api\/users\/?$/, [], { GET: s_app_api_users_route__GET, POST: s_app_api_users_route__POST }],  /* src/app/api/users/route.ts */
  [/^\/api\/warehouse\-sections\/?$/, [], { GET: s_app_api_warehouse_sections_route__GET, PUT: s_app_api_warehouse_sections_route__PUT }],  /* src/app/api/warehouse-sections/route.ts */
  [/^\/api\/warehouses\/?$/, [], { GET: s_app_api_warehouses_route__GET, POST: s_app_api_warehouses_route__POST }],  /* src/app/api/warehouses/route.ts */
  [/^\/api\/books\/([^\/]+)\/?$/, ['id'], { GET: s_app_api_books_id_route__GET, PUT: s_app_api_books_id_route__PUT, DELETE: s_app_api_books_id_route__DELETE }],  /* src/app/api/books/[id]/route.ts */
  [/^\/api\/categories\/([^\/]+)\/?$/, ['id'], { PUT: s_app_api_categories_id_route__PUT, DELETE: s_app_api_categories_id_route__DELETE }],  /* src/app/api/categories/[id]/route.ts */
  [/^\/api\/cheques\/([^\/]+)\/?$/, ['id'], { GET: s_app_api_cheques_id_route__GET }],  /* src/app/api/cheques/[id]/route.ts */
  [/^\/api\/currencies\/([^\/]+)\/?$/, ['id'], { PUT: s_app_api_currencies_id_route__PUT, DELETE: s_app_api_currencies_id_route__DELETE }],  /* src/app/api/currencies/[id]/route.ts */
  [/^\/api\/customers\/([^\/]+)\/?$/, ['id'], { GET: s_app_api_customers_id_route__GET, PUT: s_app_api_customers_id_route__PUT, DELETE: s_app_api_customers_id_route__DELETE }],  /* src/app/api/customers/[id]/route.ts */
  [/^\/api\/expenses\/([^\/]+)\/?$/, ['id'], { DELETE: s_app_api_expenses_id_route__DELETE, GET: s_app_api_expenses_id_route__GET, PUT: s_app_api_expenses_id_route__PUT }],  /* src/app/api/expenses/[id]/route.ts */
  [/^\/api\/formulas\/([^\/]+)\/?$/, ['id'], { GET: s_app_api_formulas_id_route__GET, PUT: s_app_api_formulas_id_route__PUT, DELETE: s_app_api_formulas_id_route__DELETE }],  /* src/app/api/formulas/[id]/route.ts */
  [/^\/api\/goods\-receipts\/([^\/]+)\/?$/, ['id'], { GET: s_app_api_goods_receipts_id_route__GET }],  /* src/app/api/goods-receipts/[id]/route.ts */
  [/^\/api\/invoices\/([^\/]+)\/?$/, ['id'], { GET: s_app_api_invoices_id_route__GET, PUT: s_app_api_invoices_id_route__PUT, DELETE: s_app_api_invoices_id_route__DELETE }],  /* src/app/api/invoices/[id]/route.ts */
  [/^\/api\/packaging\/([^\/]+)\/?$/, ['id'], { GET: s_app_api_packaging_id_route__GET, PUT: s_app_api_packaging_id_route__PUT, DELETE: s_app_api_packaging_id_route__DELETE }],  /* src/app/api/packaging/[id]/route.ts */
  [/^\/api\/price\-lists\/([^\/]+)\/?$/, ['id'], { PUT: s_app_api_price_lists_id_route__PUT, DELETE: s_app_api_price_lists_id_route__DELETE }],  /* src/app/api/price-lists/[id]/route.ts */
  [/^\/api\/production\-batches\/([^\/]+)\/?$/, ['id'], { GET: s_app_api_production_batches_id_route__GET, PUT: s_app_api_production_batches_id_route__PUT, DELETE: s_app_api_production_batches_id_route__DELETE }],  /* src/app/api/production-batches/[id]/route.ts */
  [/^\/api\/products\/([^\/]+)\/?$/, ['id'], { GET: s_app_api_products_id_route__GET, PUT: s_app_api_products_id_route__PUT, DELETE: s_app_api_products_id_route__DELETE }],  /* src/app/api/products/[id]/route.ts */
  [/^\/api\/purchase\-orders\/([^\/]+)\/?$/, ['id'], { GET: s_app_api_purchase_orders_id_route__GET, PUT: s_app_api_purchase_orders_id_route__PUT, DELETE: s_app_api_purchase_orders_id_route__DELETE }],  /* src/app/api/purchase-orders/[id]/route.ts */
  [/^\/api\/purchase\-returns\/([^\/]+)\/?$/, ['id'], { GET: s_app_api_purchase_returns_id_route__GET }],  /* src/app/api/purchase-returns/[id]/route.ts */
  [/^\/api\/raw\-materials\/([^\/]+)\/?$/, ['id'], { GET: s_app_api_raw_materials_id_route__GET, PUT: s_app_api_raw_materials_id_route__PUT, DELETE: s_app_api_raw_materials_id_route__DELETE }],  /* src/app/api/raw-materials/[id]/route.ts */
  [/^\/api\/suppliers\/([^\/]+)\/?$/, ['id'], { GET: s_app_api_suppliers_id_route__GET, PUT: s_app_api_suppliers_id_route__PUT, DELETE: s_app_api_suppliers_id_route__DELETE }],  /* src/app/api/suppliers/[id]/route.ts */
  [/^\/api\/tenant\-pilot\/([^\/]+)\/?$/, ['kind'], { GET: s_app_api_tenant_pilot_kind_route__GET }],  /* src/app/api/tenant-pilot/[kind]/route.ts */
  [/^\/api\/units\/([^\/]+)\/?$/, ['id'], { PUT: s_app_api_units_id_route__PUT, DELETE: s_app_api_units_id_route__DELETE }],  /* src/app/api/units/[id]/route.ts */
  [/^\/api\/users\/([^\/]+)\/?$/, ['id'], { PUT: s_app_api_users_id_route__PUT }],  /* src/app/api/users/[id]/route.ts */
  [/^\/api\/warehouses\/([^\/]+)\/?$/, ['id'], { GET: s_app_api_warehouses_id_route__GET, PATCH: s_app_api_warehouses_id_route__PATCH, DELETE: s_app_api_warehouses_id_route__DELETE }],  /* src/app/api/warehouses/[id]/route.ts */
];

async function dispatch(method: string, req: NextRequest) {
  const pathname = req.nextUrl.pathname;
  for (const [re, keys, handlers] of TABLE) {
    const m = re.exec(pathname);
    if (!m) continue;
    const h = handlers[method] ?? (method === 'HEAD' ? handlers['GET'] : undefined);
    if (!h) return NextResponse.json({ error: 'Method Not Allowed' }, { status: 405 });
    const obj: Record<string, string> = {};
    keys.forEach((k, i) => { obj[k] = decodeURIComponent(m[i + 1] ?? ''); });
    const params = Object.assign(Promise.resolve(obj), obj);
    return h(req, { params: params as Promise<Record<string, string>> });
  }
  return NextResponse.json({ error: 'Not Found' }, { status: 404 });
}

export async function GET(req: NextRequest) { return dispatch('GET', req); }
export async function POST(req: NextRequest) { return dispatch('POST', req); }
export async function PUT(req: NextRequest) { return dispatch('PUT', req); }
export async function DELETE(req: NextRequest) { return dispatch('DELETE', req); }
export async function PATCH(req: NextRequest) { return dispatch('PATCH', req); }
export async function HEAD(req: NextRequest) { const r = await dispatch('HEAD', req); return new Response(null, r); }
