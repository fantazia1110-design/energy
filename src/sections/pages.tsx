/* صفحات الأقسام المركزي — كل مغلفات الصفحات (pages) في ملف واحد موحّد. */

import { FormulaStoreGate } from './formulas/pages/formula-store-gate';
import { AcademyLessonView, CategoryManagerView, CustomerDetailView, CustomerFormView, CustomerPaymentView, CustomerStatementView, CustomersView, DebtsCollectDetailView, DebtsCollectView, DebtsView, ExpenseForm, ExpensesView, FormulaDetailView, FormulaFormView, FormulaVersionsView, FormulasView, InventoryAddView, InventoryMovementsView, InventoryView, InvoiceDetailView, InvoiceFormView, InvoicesView, LotsView, PackagingView, PosView, ProductDetailView, ProductFormView, ProductionDetailView, ProductionFormView, ProductionView, ProductsView, type PurchasesTab, PurchasesView, QualityManagerView, RawMaterialDetailsView, RawMaterialForm, RawMaterialPricesListView, RawMaterialPricesView, RawMaterialsView, ReportDetailView, ReportsView, SalesView, SupplierDetailsView, SupplierMaterialsView, SuppliersForm, SuppliersView } from '@/components/sections/views';
import { AcademyView } from '@/components/settings';
import { BooksView } from '@/components/settings';
import { SettingsView } from '@/components/settings';
import { AcademyBooksTabs } from '@/components/shell';
import type { SectionId } from '@/config/sections';
/* ═════════ src/sections/academy/pages/academy-list-page.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for the academy list. */
export function AcademyListPage() {
  return <><AcademyBooksTabs /><AcademyView /></>;
}

/* ═════════ src/sections/academy/pages/academy-lesson-page.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for an academy lesson. */
export function AcademyLessonPage({ sectionId, id }: { sectionId?: SectionId; id: string }) {
  return <AcademyLessonView sectionId={sectionId} id={id} />;
}

/* ═════════ src/sections/books/pages/books-page.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for the books list. */
export function BooksPage() {
  return <><AcademyBooksTabs /><BooksView /></>;
}

/* ═════════ src/sections/customers/pages/list.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for the customers list. */
export function CustomersListPage({ sectionId }: { sectionId?: SectionId }) {
  return <CustomersView sectionId={sectionId} />;
}

/* ═════════ src/sections/customers/pages/form.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for create/edit forms. */
export function CustomerFormPage({ id, sectionId }: { id?: string; sectionId?: SectionId }) {
  return <CustomerFormView id={id} sectionId={sectionId} />;
}

/* ═════════ src/sections/customers/pages/details.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for customer details. */
export function CustomerDetailViewPage({ id, sectionId }: { id: string; sectionId?: SectionId }) {
  return <CustomerDetailView id={id} sectionId={sectionId} />;
}

/* ═════════ src/sections/customers/pages/statement.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for the customer statement. */
export function CustomerStatementViewPage({ id, sectionId }: { id: string; sectionId?: SectionId }) {
  return <CustomerStatementView id={id} sectionId={sectionId} />;
}

/* ═════════ src/sections/customers/pages/payment.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for the customer payment form. */
export function CustomerPaymentViewPage({ id, sectionId }: { id: string; sectionId?: SectionId }) {
  return <CustomerPaymentView id={id} sectionId={sectionId} />;
}

/* ═════════ src/sections/debts/pages/debts-list-page.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for the debts list. */
export function DebtsListPage({ sectionId }: { sectionId?: SectionId }) {
  return <DebtsView sectionId={sectionId} />;
}

/* ═════════ src/sections/debts/pages/debts-collect-page.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for the debt collection list. */
export function DebtsCollectPage({ sectionId }: { sectionId?: SectionId }) {
  return <DebtsCollectView sectionId={sectionId} />;
}

/* ═════════ src/sections/debts/pages/debts-collect-detail-page.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for a debt collection detail. */
export function DebtsCollectDetailPage({ sectionId, debtId }: { sectionId?: SectionId; debtId?: string }) {
  return <DebtsCollectDetailView sectionId={sectionId} debtId={debtId} />;
}

/* ═════════ src/sections/expenses/pages/expenses-list-page.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for the expenses list. */
export function ExpensesListPage({ sectionId }: { sectionId?: SectionId }) {
  return <ExpensesView sectionId={sectionId} />;
}

/* ═════════ src/sections/expenses/pages/expense-form-page.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for the expense form. */
export function ExpenseFormPage({ sectionId, expenseId }: { sectionId?: SectionId; expenseId?: string }) {
  return <ExpenseForm sectionId={sectionId} expenseId={expenseId} />;
}

/* ═════════ src/sections/formulas/pages/formulas-list-page.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for the formulas list. */
export function FormulasListPage({ sectionId }: { sectionId?: SectionId }) {
  return <FormulasView sectionId={sectionId} />;
}

/* ═════════ src/sections/formulas/pages/formula-form-page.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for the formula form. */
export function FormulaFormPage({ sectionId, editId }: { sectionId?: SectionId; editId?: string }) {
  if (editId) {
    return (
      <FormulaStoreGate sectionId={sectionId} id={editId}>
        <FormulaFormView sectionId={sectionId} editId={editId} />
      </FormulaStoreGate>
    );
  }
  return <FormulaFormView sectionId={sectionId} />;
}

/* ═════════ src/sections/formulas/pages/formula-detail-page.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for a formula detail. */
export function FormulaDetailPage({ sectionId, id }: { sectionId?: SectionId; id: string }) {
  return (
    <FormulaStoreGate sectionId={sectionId} id={id}>
      <FormulaDetailView sectionId={sectionId} id={id} />
    </FormulaStoreGate>
  );
}

/* ═════════ src/sections/formulas/pages/formula-versions-page.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for the formula versions list. */
export function FormulaVersionsPage({ sectionId, id }: { sectionId?: SectionId; id: string }) {
  return (
    <FormulaStoreGate sectionId={sectionId} id={id}>
      <FormulaVersionsView sectionId={sectionId} id={id} />
    </FormulaStoreGate>
  );
}

/* ═════════ src/sections/formulas/pages/category-manager-page.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for the formula category manager. */
export function CategoryManagerPage({ sectionId }: { sectionId?: SectionId }) {
  return <CategoryManagerView sectionId={sectionId} />;
}

/* ═════════ src/sections/formulas/pages/quality-manager-page.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for the formula quality manager. */
export function QualityManagerPage({ sectionId }: { sectionId?: SectionId }) {
  return <QualityManagerView sectionId={sectionId} />;
}

/* ═════════ src/sections/inventory/pages/list.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for the inventory list. */
export function InventoryListPage({ sectionId }: { sectionId?: SectionId }) {
  return <InventoryView sectionId={sectionId} />;
}

/* ═════════ src/sections/inventory/pages/movements.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for inventory movements. */
export function InventoryMovementsViewPage({ sectionId }: { sectionId?: SectionId }) {
  return <InventoryMovementsView sectionId={sectionId} />;
}

/* ═════════ src/sections/inventory/pages/lots.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for stock lots / expiry (FEFO). */
export function InventoryLotsViewPage({ sectionId }: { sectionId?: SectionId }) {
  return <LotsView sectionId={sectionId} />;
}

/* ═════════ src/sections/inventory/pages/add.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for adding an inventory movement. */
export function InventoryAddViewPage({ sectionId }: { sectionId?: SectionId }) {
  return <InventoryAddView sectionId={sectionId} />;
}

/* ═════════ src/sections/invoices/pages/list.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for the invoices list. */
export function InvoicesListPage({ sectionId }: { sectionId?: SectionId }) {
  return <InvoicesView sectionId={sectionId} />;
}

/* ═════════ src/sections/invoices/pages/form.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for the invoice form. */
export function InvoiceFormPage({ sectionId, title }: { sectionId?: SectionId; title?: string }) {
  return <InvoiceFormView sectionId={sectionId} title={title} />;
}

/* ═════════ src/sections/invoices/pages/detail.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for invoice details. */
export function InvoiceDetailViewPage({ id, sectionId }: { id: string; sectionId?: SectionId }) {
  return <InvoiceDetailView id={id} sectionId={sectionId} />;
}

/* ═════════ src/sections/packaging/pages/packaging-page.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for the packaging list. */
export function PackagingPage({ sectionId, openNew }: { sectionId?: SectionId; openNew?: boolean }) {
  return <PackagingView sectionId={sectionId} openNew={openNew} />;
}

/* ═════════ src/sections/pos/pages/pos-page.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for the point-of-sale screen. */
export function PosPage({ sectionId }: { sectionId?: SectionId }) {
  return <PosView sectionId={sectionId} />;
}

/* ═════════ src/sections/production/pages/production-list-page.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for the production list. */
export function ProductionListPage({ sectionId }: { sectionId?: SectionId }) {
  return <ProductionView sectionId={sectionId} />;
}

/* ═════════ src/sections/production/pages/production-form-page.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for the production form. */
export function ProductionFormPage({ sectionId, id }: { sectionId?: SectionId; id?: string }) {
  return <ProductionFormView sectionId={sectionId} id={id} />;
}

/* ═════════ src/sections/production/pages/production-detail-page.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for a production batch detail. */
export function ProductionDetailPage({ sectionId, id }: { sectionId?: SectionId; id: string }) {
  return <ProductionDetailView sectionId={sectionId} id={id} />;
}

/* ═════════ src/sections/products/pages/list.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for the products list. */
export function ProductsListPage({ sectionId }: { sectionId?: SectionId }) {
  return <ProductsView sectionId={sectionId} />;
}

/* ═════════ src/sections/products/pages/form.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for product create/edit. */
export function ProductFormPage({ sectionId, id }: { sectionId?: SectionId; id?: string }) {
  return <ProductFormView sectionId={sectionId} id={id} />;
}

/* ═════════ src/sections/products/pages/detail.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for product details. */
export function ProductDetailViewPage({ id, sectionId }: { id: string; sectionId?: SectionId }) {
  return <ProductDetailView id={id} sectionId={sectionId} />;
}

/* ═════════ src/sections/purchases/pages/purchases.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for all purchases tabs. */
export function PurchasesPageView({
  sectionId,
  defaultTab,
  initialCreate,
}: {
  sectionId?: SectionId;
  defaultTab?: PurchasesTab;
  initialCreate?: boolean;
}) {
  return <PurchasesView sectionId={sectionId} defaultTab={defaultTab} initialCreate={initialCreate} />;
}

/* ═════════ src/sections/raw-materials/pages/list.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for the raw-materials list. */
export function RawMaterialsListPage({ sectionId }: { sectionId?: SectionId }) {
  return <RawMaterialsView sectionId={sectionId} />;
}

/* ═════════ src/sections/raw-materials/pages/form.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for create/edit forms. */
export function RawMaterialFormPage({ id, sectionId }: { id?: string; sectionId?: SectionId }) {
  return <RawMaterialForm id={id} sectionId={sectionId} />;
}

/* ═════════ src/sections/raw-materials/pages/details.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for material details. */
export function RawMaterialDetailsPage({ sectionId }: { sectionId?: SectionId }) {
  return <RawMaterialDetailsView sectionId={sectionId} />;
}

/* ═════════ src/sections/raw-materials/pages/prices.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for one material's price history. */
export function RawMaterialPricesPage({ sectionId }: { sectionId?: SectionId }) {
  return <RawMaterialPricesView sectionId={sectionId} />;
}

/* ═════════ src/sections/raw-materials/pages/price-list.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for the global price list. */
export function RawMaterialPriceListPage({ sectionId }: { sectionId?: SectionId }) {
  return <RawMaterialPricesListView sectionId={sectionId} />;
}

/* ═════════ src/sections/reports/pages/reports-list-page.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for the reports list. */
export function ReportsListPage({ sectionId }: { sectionId?: SectionId }) {
  return <ReportsView sectionId={sectionId} />;
}

/* ═════════ src/sections/reports/pages/report-detail-page.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for a single report view. */
export function ReportDetailPage({ sectionId, type }: { sectionId?: SectionId; type: string }) {
  return <ReportDetailView sectionId={sectionId} type={type} />;
}

/* ═════════ src/sections/sales/pages/sales-list-page.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for the sales list. */
export function SalesListPage({ sectionId }: { sectionId?: SectionId }) {
  return <SalesView sectionId={sectionId} />;
}

/* ═════════ src/sections/sales/pages/sales-form-page.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for the sales invoice form. */
export function SalesFormPage({ sectionId, title }: { sectionId?: SectionId; title?: string }) {
  return <InvoiceFormView sectionId={sectionId} title={title} />;
}

/* ═════════ src/sections/settings/pages/settings-page.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for the settings screen. */
export function SettingsPage() {
  return <SettingsView />;
}

/* ═════════ src/sections/suppliers/pages/list.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for the suppliers list. */
export function SuppliersListPage({ sectionId }: { sectionId?: SectionId }) {
  return <SuppliersView sectionId={sectionId} />;
}

/* ═════════ src/sections/suppliers/pages/form.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for create/edit forms. */
export function SupplierFormPage({ id, sectionId }: { id?: string; sectionId?: SectionId }) {
  return <SuppliersForm id={id} sectionId={sectionId} />;
}

/* ═════════ src/sections/suppliers/pages/details.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for supplier details. */
export function SupplierDetailViewPage({ sectionId }: { sectionId?: SectionId }) {
  return <SupplierDetailsView sectionId={sectionId} />;
}

/* ═════════ src/sections/suppliers/pages/materials.tsx (مدمج في pages.tsx) ═════════ */
/** Thin section-owned page wrapper for a supplier's materials. */
export function SupplierMaterialsViewPage({ supplierId, sectionId }: { supplierId: string; sectionId?: SectionId }) {
  return <SupplierMaterialsView supplierId={supplierId} sectionId={sectionId} />;
}
