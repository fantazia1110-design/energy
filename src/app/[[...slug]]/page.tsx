// @ts-nocheck
/* ═════════ موجّه الصفحات الموحّد — كان app/[section] + صفحات خاصة (login/platform/print/templates/design-system/forbidden) ═════════ */
import { ArrowRight, LayoutGrid, ShieldAlert } from 'lucide-react';
import { notFound, redirect } from 'next/navigation';
import { Suspense } from 'react';
import Link from 'next/link';
import { SECTION_IDS, type SectionId } from '@/core';
import { AcademyLessonPage, AcademyListRoutePage, AccountingAccountsRoutePage, AccountingAgingRoutePage, AccountingBalanceRoutePage, AccountingIncomeRoutePage, AccountingJournalRoutePage, AccountingLandingRoutePage, AccountingLedgerRoutePage, AccountingModeGate, AccountingTrialRoutePage, BooksRoutePage, ButtonLink, CardShell, CategoryManagerPage, ChequesView, CustomerDetailViewPage, CustomerFormPage, CustomerPaymentViewPage, CustomerStatementViewPage, CustomersListPage, DebtsCollectRoutePage, DebtsListPage, DesignSystemPageRoute, EmptyState, ExpenseFormPage, ExpensesListPage, FormulaDetailPage, FormulaFormPage, FormulaLabTabs, FormulaVersionsPage, FormulasListPage, InventoryAddViewPage, InventoryLotsViewPage, InventoryMovementsViewPage, InventoryWarehousesTabs, InvoiceDetailViewPage, InvoiceFormPage, InvoicesTabsClient, LoginPageRoute, NewExpenseRoutePage, PackagingPage, PageHeader, PlatformHomePageRoute, PlatformLoginPageRoute, PosPage, ProductDetailViewPage, ProductFormPage, ProductionDetailPage, ProductionFormPage, ProductionListPage, ProductsListPage, PurchasesPageView, QualityManagerPage, RawMaterialDetailsPage, RawMaterialFormPage, RawMaterialPricesPage, RawMaterialsTabs, ReportDetailPage, ReportsListPage, RootLandingPage, SalesFormPage, SalesInvoicesTabs, SectionDashboard, SectionFilterGallery, SectionSettingsRoutePage, SupplierDetailViewPage, SupplierFormPage, SupplierMaterialsViewPage, SuppliersListPage, TemplatesPageRoute, SupplierEditView as View } from '@/program';
import { demoParams, PrintInvoicePage, PrintProductionShortagePage, PrintPurchaseOrderPage } from '@/server';

export const dynamicParams = true;
export const dynamic = 'force-dynamic';

export function generateStaticParams() {
  const top: string[][] = [[], ['login'], ['platform'], ['platform', 'login'], ['templates'], ['design-system'], ['forbidden']];
  const sectionStatics: string[][] = SECTION_IDS.flatMap((section) => [[section], [section, 'academy'], [section, 'accounting'], [section, 'accounting', 'accounts'], [section, 'accounting', 'aging'], [section, 'accounting', 'balance-sheet'], [section, 'accounting', 'income-statement'], [section, 'accounting', 'journal'], [section, 'accounting', 'ledger'], [section, 'accounting', 'trial-balance'], [section, 'books'], [section, 'cheques'], [section, 'customers'], [section, 'customers', 'new'], [section, 'debts'], [section, 'debts', 'collect'], [section, 'expenses'], [section, 'expenses', 'new'], [section, 'formula-lab'], [section, 'formula-lab', 'drafts'], [section, 'formula-lab', 'filter-designs'], [section, 'formulas'], [section, 'formulas', 'categories'], [section, 'formulas', 'qualities'], [section, 'formulas', 'new'], [section, 'inventory'], [section, 'inventory', 'add'], [section, 'inventory', 'lots'], [section, 'inventory', 'movements'], [section, 'invoices'], [section, 'invoices', 'new'], [section, 'packaging'], [section, 'packaging', 'new'], [section, 'pos'], [section, 'production'], [section, 'production', 'new'], [section, 'products'], [section, 'products', 'new'], [section, 'purchases'], [section, 'purchases', 'new'], [section, 'purchases', 'accounts'], [section, 'purchases', 'receipts'], [section, 'purchases', 'report'], [section, 'purchases', 'returns'], [section, 'raw-materials'], [section, 'raw-materials', 'new'], [section, 'raw-materials', 'prices'], [section, 'reports'], [section, 'sales'], [section, 'sales', 'new'], [section, 'settings'], [section, 'suppliers'], [section, 'suppliers', 'new'], [section, 'warehouses']]);
  const dyn = SECTION_IDS.flatMap((section) => [
    ...demoParams(section, 'academy').map((p) => ({ slug: [section, 'academy', p.id] })),
    ...demoParams(section, 'customers').map((p) => ({ slug: [section, 'customers', p.id] })),
    ...demoParams(section, 'customers').map((p) => ({ slug: [section, 'customers', p.id, 'edit'] })),
    ...demoParams(section, 'customers').map((p) => ({ slug: [section, 'customers', p.id, 'payment'] })),
    ...demoParams(section, 'customers').map((p) => ({ slug: [section, 'customers', p.id, 'statement'] })),
    ...demoParams(section, 'debts').map((p) => ({ slug: [section, 'debts', p.id, 'collect'] })),
    ...demoParams(section, 'expenses').map((p) => ({ slug: [section, 'expenses', p.id, 'edit'] })),
    ...demoParams(section, 'formulas').map((p) => ({ slug: [section, 'formulas', p.id] })),
    ...demoParams(section, 'formulas').map((p) => ({ slug: [section, 'formulas', p.id, 'edit'] })),
    ...demoParams(section, 'formulas').map((p) => ({ slug: [section, 'formulas', p.id, 'versions'] })),
    ...demoParams(section, 'invoices').map((p) => ({ slug: [section, 'invoices', p.id] })),
    ...demoParams(section, 'production').map((p) => ({ slug: [section, 'production', p.id] })),
    ...demoParams(section, 'production').map((p) => ({ slug: [section, 'production', p.id, 'edit'] })),
    ...demoParams(section, 'products').map((p) => ({ slug: [section, 'products', p.id] })),
    ...demoParams(section, 'products').map((p) => ({ slug: [section, 'products', p.id, 'edit'] })),
    ...demoParams(section, 'raw-materials').map((p) => ({ slug: [section, 'raw-materials', p.id] })),
    ...demoParams(section, 'raw-materials').map((p) => ({ slug: [section, 'raw-materials', p.id, 'edit'] })),
    ...demoParams(section, 'raw-materials').map((p) => ({ slug: [section, 'raw-materials', p.id, 'prices'] })),
    ...demoParams(section, 'suppliers').map((p) => ({ slug: [section, 'suppliers', p.id] })),
    ...demoParams(section, 'suppliers').map((p) => ({ slug: [section, 'suppliers', p.id, 'edit'] })),
    ...demoParams(section, 'suppliers').map((p) => ({ slug: [section, 'suppliers', p.id, 'materials'] })),
    { slug: [section, 'reports', 'summary'] },
    { slug: [section, 'settings', 'control'] },
  ]);
  return [...top.map((slug) => ({ slug })), ...sectionStatics.map((slug) => ({ slug })), ...dyn];
}

/* ═══ src/app/[section]/academy/[id]/page.tsx (غلاف خادم) ═══ */
/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
async function W_app_section_academy_id_page__SectionAcademyLessonPage({ params }: { params: Promise<{ section: SectionId; id: string }> }) {
  const { section: sectionId, id } = await params;
  return <AcademyLessonPage sectionId={sectionId} id={id} />;
}

/* ═══ src/app/[section]/cheques/page.tsx (غلاف خادم) ═══ */
/** صفحة الشيكات داخل القسم */
async function W_app_section_cheques_page__SectionChequesPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <ChequesView sectionId={sectionId} />;
}

/* ═══ src/app/[section]/customers/[id]/edit/page.tsx (غلاف خادم) ═══ */
/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
async function W_app_section_customers_id_edit_page__SectionCustomerEditPage({ params }: { params: Promise<{ section: SectionId; id: string }> }) {
  const { section: sectionId, id } = await params;
  return <CustomerFormPage id={id} sectionId={sectionId} />;
}

/* ═══ src/app/[section]/customers/[id]/page.tsx (غلاف خادم) ═══ */
/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
async function W_app_section_customers_id_page__SectionCustomerDetailsPage({ params }: { params: Promise<{ section: SectionId; id: string }> }) {
  const { section: sectionId, id } = await params;
  return <CustomerDetailViewPage id={id} sectionId={sectionId} />;
}

/* ═══ src/app/[section]/customers/[id]/payment/page.tsx (غلاف خادم) ═══ */
/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
async function W_app_section_customers_id_payment_page__SectionCustomerPaymentPage({ params }: { params: Promise<{ section: SectionId; id: string }> }) {
  const { section: sectionId, id } = await params;
  return <CustomerPaymentViewPage id={id} sectionId={sectionId} />;
}

/* ═══ src/app/[section]/customers/[id]/statement/page.tsx (غلاف خادم) ═══ */
/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
async function W_app_section_customers_id_statement_page__SectionCustomerStatementPage({ params }: { params: Promise<{ section: SectionId; id: string }> }) {
  const { section: sectionId, id } = await params;
  return <CustomerStatementViewPage id={id} sectionId={sectionId} />;
}

/* ═══ src/app/[section]/customers/new/page.tsx (غلاف خادم) ═══ */
async function W_app_section_customers_new_page__NewCustomerPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <CustomerFormPage sectionId={sectionId} />;
}

/* ═══ src/app/[section]/customers/page.tsx (غلاف خادم) ═══ */
/** صفحة العملاء داخل القسم */
async function W_app_section_customers_page__SectionCustomersPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <CustomersListPage sectionId={sectionId} />;
}

/* ═══ src/app/[section]/debts/[id]/collect/page.tsx (غلاف خادم) ═══ */
/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
async function W_app_section_debts_id_collect_page__Page({ params }: { params: Promise<{ section: SectionId; id: string }> }) {
  return <View params={params} />;
}

/* ═══ src/app/[section]/debts/page.tsx (غلاف خادم) ═══ */
/** صفحة الديون داخل القسم */
async function W_app_section_debts_page__SectionDebtsPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <DebtsListPage sectionId={sectionId} />;
}

/* ═══ src/app/[section]/expenses/[id]/edit/page.tsx (غلاف خادم) ═══ */
/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
async function W_app_section_expenses_id_edit_page__EditExpensePage({ params }: { params: Promise<{ section: SectionId; id: string }> }) {
  const { section: sectionId, id } = await params;
  return <ExpenseFormPage sectionId={sectionId} expenseId={id} />;
}

/* ═══ src/app/[section]/expenses/page.tsx (غلاف خادم) ═══ */
/** صفحة المصروفات داخل القسم */
async function W_app_section_expenses_page__SectionExpensesPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <ExpensesListPage sectionId={sectionId} />;
}

/* ═══ src/app/[section]/formula-lab/drafts/page.tsx (غلاف خادم) ═══ */
/** تسعير الطلبية ومسوداته في صفحة واحدة بتابين — نفس الشاشتين بنفس الوظائف */
async function W_app_section_formula_lab_drafts_page__Page({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <FormulaLabTabs sectionId={sectionId} initialTab="drafts" />;
}

/* ═══ src/app/[section]/formula-lab/filter-designs/page.tsx (غلاف خادم) ═══ */
/** معرض تصاميم فلتر الأقسام داخل القسم — نفس الشاشة في الأقسام التلاتة */
async function W_app_section_formula_lab_filter_designs_page__SectionFilterDesignsPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section } = await params;
  return (
    <div data-section="formula-lab">
      <PageHeader
        icon={<LayoutGrid />}
        title="معرض فلتر الأقسام"
        subtitle="اختيار تصميم فلتر التركيبات حسب القسم"
        actions={
          <ButtonLink variant="back" href={`/${section}/formula-lab`} >
            <ArrowRight size={16} />
            رجوع لمعمل التركيبات
          </ButtonLink>
        }
      />
      <CardShell className="sfg-page">
        <SectionFilterGallery />
      </CardShell>
    </div>
  );
}

/* ═══ src/app/[section]/formula-lab/page.tsx (غلاف خادم) ═══ */
/** تسعير الطلبية ومسوداته في صفحة واحدة بتابين — نفس الشاشتين بنفس الوظائف */
async function W_app_section_formula_lab_page__Page({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <FormulaLabTabs sectionId={sectionId} initialTab="lab" />;
}

/* ═══ src/app/[section]/formulas/[id]/edit/page.tsx (غلاف خادم) ═══ */
/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
/** تعديل تركيبة - القسم */
async function W_app_section_formulas_id_edit_page__SectionEditFormulaPage({ params }: { params: Promise<{ section: SectionId; id: string }> }) {
  const { section: sectionId, id } = await params;
  return <FormulaFormPage sectionId={sectionId} editId={id} />;
}

/* ═══ src/app/[section]/formulas/[id]/page.tsx (غلاف خادم) ═══ */
/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
/** تفاصيل تركيبة - القسم */
async function W_app_section_formulas_id_page__SectionFormulaDetailPage({ params }: { params: Promise<{ section: SectionId; id: string }> }) {
  const { section: sectionId, id } = await params;
  return <FormulaDetailPage sectionId={sectionId} id={id} />;
}

/* ═══ src/app/[section]/formulas/[id]/versions/page.tsx (غلاف خادم) ═══ */
/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
async function W_app_section_formulas_id_versions_page__SectionFormulaVersionsPage({ params }: { params: Promise<{ section: SectionId; id: string }> }) {
  const { section: sectionId, id } = await params;
  return <FormulaVersionsPage sectionId={sectionId} id={id} />;
}

/* ═══ src/app/[section]/formulas/categories/page.tsx (غلاف خادم) ═══ */
/** صفحة إدارة التصنيفات (أقسام التركيبات) داخل القسم */
async function W_app_section_formulas_categories_page__SectionCategoriesPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <CategoryManagerPage sectionId={sectionId} />;
}

/* ═══ src/app/[section]/formulas/new/page.tsx (غلاف خادم) ═══ */
/** إضافة تركيبة جديدة - القسم */
async function W_app_section_formulas_new_page__SectionNewFormulaPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <FormulaFormPage sectionId={sectionId} />;
}

/* ═══ src/app/[section]/formulas/page.tsx (غلاف خادم) ═══ */
/** صفحة التركيبات داخل القسم */
async function W_app_section_formulas_page__SectionFormulasPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <FormulasListPage sectionId={sectionId} />;
}

/* ═══ src/app/[section]/formulas/qualities/page.tsx (غلاف خادم) ═══ */
/** صفحة إدارة الجودات داخل القسم */
async function W_app_section_formulas_qualities_page__SectionQualitiesPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <QualityManagerPage sectionId={sectionId} />;
}

/* ═══ src/app/[section]/inventory/add/page.tsx (غلاف خادم) ═══ */
async function W_app_section_inventory_add_page__SectionAddInventoryMovementPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <InventoryAddViewPage sectionId={sectionId} />;
}

/* ═══ src/app/[section]/inventory/lots/page.tsx (غلاف خادم) ═══ */
async function W_app_section_inventory_lots_page__SectionInventoryLotsPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <InventoryLotsViewPage sectionId={sectionId} />;
}

/* ═══ src/app/[section]/inventory/movements/page.tsx (غلاف خادم) ═══ */
async function W_app_section_inventory_movements_page__SectionInventoryMovementsPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <InventoryMovementsViewPage sectionId={sectionId} />;
}

/* ═══ src/app/[section]/inventory/page.tsx (غلاف خادم) ═══ */
/** المخازن والمستودعات في صفحة واحدة بتابات — نفس الشاشات بنفس الوظائف */
async function W_app_section_inventory_page__Page({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <InventoryWarehousesTabs sectionId={sectionId} initialTab="inventory" />;
}

/* ═══ src/app/[section]/invoices/[id]/page.tsx (غلاف خادم) ═══ */
/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
async function W_app_section_invoices_id_page__SectionInvoiceDetailPage({ params }: { params: Promise<{ section: SectionId; id: string }> }) {
  const { section: sectionId, id } = await params;
  return <InvoiceDetailViewPage id={id} sectionId={sectionId} />;
}

/* ═══ src/app/[section]/invoices/new/page.tsx (غلاف خادم) ═══ */
async function W_app_section_invoices_new_page__SectionNewInvoicePage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <InvoiceFormPage sectionId={sectionId} />;
}

/* ═══ src/app/[section]/invoices/page.tsx (غلاف خادم) ═══ */
/** الفواتير والمبيعات وقوائم الأسعار والفاتورة الإلكترونية في صفحة واحدة بتابات */
async function W_app_section_invoices_page__Page({
  params,
}: {
  params: Promise<{ section: SectionId }>;
}) {
  const { section: sectionId } = await params;
  return (
    <Suspense fallback={null}>
      <InvoicesTabsClient sectionId={sectionId} />
    </Suspense>
  );
}

/* ═══ src/app/[section]/packaging/new/page.tsx (غلاف خادم) ═══ */
async function W_app_section_packaging_new_page__SectionNewPackagingPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <PackagingPage sectionId={sectionId} openNew />;
}

/* ═══ src/app/[section]/packaging/page.tsx (غلاف خادم) ═══ */
async function W_app_section_packaging_page__SectionPackagingPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <PackagingPage sectionId={sectionId} />;
}

/* ═══ src/app/[section]/page.tsx (غلاف خادم) ═══ */
async function W_app_section_page__Page({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <SectionDashboard sectionId={sectionId} />;
}

/* ═══ src/app/[section]/pos/page.tsx (غلاف خادم) ═══ */
async function W_app_section_pos_page__SectionPosPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <PosPage sectionId={sectionId} />;
}

/* ═══ src/app/[section]/production/[id]/edit/page.tsx (غلاف خادم) ═══ */
/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
async function W_app_section_production_id_edit_page__SectionEditProductionPage({ params }: { params: Promise<{ section: SectionId; id: string }> }) {
  const { section: sectionId, id } = await params;
  return <ProductionFormPage sectionId={sectionId} id={id} />;
}

/* ═══ src/app/[section]/production/[id]/page.tsx (غلاف خادم) ═══ */
/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
async function W_app_section_production_id_page__SectionProductionPage({ params }: { params: Promise<{ section: SectionId; id: string }> }) {
  const { section: sectionId, id } = await params;
  return <ProductionDetailPage sectionId={sectionId} id={id} />;
}

/* ═══ src/app/[section]/production/new/page.tsx (غلاف خادم) ═══ */
async function W_app_section_production_new_page__SectionNewProductionPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <ProductionFormPage sectionId={sectionId} />;
}

/* ═══ src/app/[section]/production/page.tsx (غلاف خادم) ═══ */
/** صفحة التصنيع داخل القسم */
async function W_app_section_production_page__SectionProductionPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <ProductionListPage sectionId={sectionId} />;
}

/* ═══ src/app/[section]/products/[id]/edit/page.tsx (غلاف خادم) ═══ */
/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
async function W_app_section_products_id_edit_page__SectionEditProductPage({ params }: { params: Promise<{ section: SectionId; id: string }> }) {
  const { section: sectionId, id } = await params;
  return <ProductFormPage id={id} sectionId={sectionId} />;
}

/* ═══ src/app/[section]/products/[id]/page.tsx (غلاف خادم) ═══ */
/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
/** تفاصيل منتج مع الحاسبة - القسم */
async function W_app_section_products_id_page__SectionProductDetailPage({ params }: { params: Promise<{ section: SectionId; id: string }> }) {
  const { section: sectionId, id } = await params;
  return <ProductDetailViewPage id={id} sectionId={sectionId} />;
}

/* ═══ src/app/[section]/products/new/page.tsx (غلاف خادم) ═══ */
async function W_app_section_products_new_page__SectionNewProductPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <ProductFormPage sectionId={sectionId} />;
}

/* ═══ src/app/[section]/products/page.tsx (غلاف خادم) ═══ */
/** صفحة المنتجات داخل القسم */
async function W_app_section_products_page__SectionProductsPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <ProductsListPage sectionId={sectionId} />;
}

/* ═══ src/app/[section]/purchases/accounts/page.tsx (غلاف خادم) ═══ */
async function W_app_section_purchases_accounts_page__SectionPurchasesAccountsPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <PurchasesPageView sectionId={sectionId} defaultTab="accounts" />;
}

/* ═══ src/app/[section]/purchases/new/page.tsx (غلاف خادم) ═══ */
async function W_app_section_purchases_new_page__SectionPurchasesNewPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <PurchasesPageView sectionId={sectionId} defaultTab="orders" initialCreate />;
}

/* ═══ src/app/[section]/purchases/page.tsx (غلاف خادم) ═══ */
async function W_app_section_purchases_page__SectionPurchasesPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <PurchasesPageView sectionId={sectionId} />;
}

/* ═══ src/app/[section]/purchases/receipts/page.tsx (غلاف خادم) ═══ */
async function W_app_section_purchases_receipts_page__SectionPurchasesReceiptsPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <PurchasesPageView sectionId={sectionId} defaultTab="receipts" />;
}

/* ═══ src/app/[section]/purchases/report/page.tsx (غلاف خادم) ═══ */
async function W_app_section_purchases_report_page__SectionPurchasesReportPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <PurchasesPageView sectionId={sectionId} defaultTab="report" />;
}

/* ═══ src/app/[section]/purchases/returns/page.tsx (غلاف خادم) ═══ */
async function W_app_section_purchases_returns_page__SectionPurchasesReturnsPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <PurchasesPageView sectionId={sectionId} defaultTab="returns" />;
}

/* ═══ src/app/[section]/raw-materials/[id]/edit/page.tsx (غلاف خادم) ═══ */
/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
function W_app_section_raw_materials_id_edit_page__Page() {
  return <View />;
}

/* ═══ src/app/[section]/raw-materials/[id]/page.tsx (غلاف خادم) ═══ */
/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
async function W_app_section_raw_materials_id_page__SectionRawMaterialDetailsPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <RawMaterialDetailsPage sectionId={sectionId} />;
}

/* ═══ src/app/[section]/raw-materials/[id]/prices/page.tsx (غلاف خادم) ═══ */
/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
async function W_app_section_raw_materials_id_prices_page__SectionRawMaterialPricesPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <RawMaterialPricesPage sectionId={sectionId} />;
}

/* ═══ src/app/[section]/raw-materials/new/page.tsx (غلاف خادم) ═══ */
async function W_app_section_raw_materials_new_page__SectionNewRawMaterialPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <RawMaterialFormPage sectionId={sectionId} />;
}

/* ═══ src/app/[section]/raw-materials/page.tsx (غلاف خادم) ═══ */
/** المواد الخام وأسعارها في صفحة واحدة بتابين — نفس الشاشتين بنفس الوظائف */
async function W_app_section_raw_materials_page__Page({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <RawMaterialsTabs sectionId={sectionId} initialTab="materials" />;
}

/* ═══ src/app/[section]/raw-materials/prices/page.tsx (غلاف خادم) ═══ */
/** المواد الخام وأسعارها في صفحة واحدة بتابين — نفس الشاشتين بنفس الوظائف */
async function W_app_section_raw_materials_prices_page__Page({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <RawMaterialsTabs sectionId={sectionId} initialTab="prices" />;
}

/* ═══ src/app/[section]/reports/[...type]/page.tsx (غلاف خادم) ═══ */
/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
async function W_app_section_reports_type_page__SectionReportDetailPage({
  params,
}: {
  params: Promise<{ section: SectionId; type: string[] }>;
}) {
  const { section: sectionId, type } = await params;
  // «summary» هي صفحة التقارير نفسها (الملخص)، وأي مقاطع إضافية بعد نوع
  // التقرير رابط غير صالح — لا نتجاهلها ونعرض تقريرًا لم يُطلب.
  if (type?.length === 1 && type[0] === 'summary') return <ReportsListPage sectionId={sectionId} />;
  return <ReportDetailPage sectionId={sectionId} type={type?.length === 1 ? type[0] : ''} />;
}

/* ═══ src/app/[section]/reports/page.tsx (غلاف خادم) ═══ */
/** صفحة التقارير داخل القسم */
async function W_app_section_reports_page__SectionReportsPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <ReportsListPage sectionId={sectionId} />;
}

/* ═══ src/app/[section]/sales/new/page.tsx (غلاف خادم) ═══ */
async function W_app_section_sales_new_page__SectionNewSalePage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <SalesFormPage sectionId={sectionId} title="فاتورة بيع جديدة" />;
}

/* ═══ src/app/[section]/sales/page.tsx (غلاف خادم) ═══ */
/** الفواتير والمبيعات في صفحة واحدة بتابين — نفس الشاشتين بنفس الوظائف */
async function W_app_section_sales_page__Page({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <SalesInvoicesTabs sectionId={sectionId} initialTab="sales" />;
}

/* ═══ src/app/[section]/suppliers/[id]/edit/page.tsx (غلاف خادم) ═══ */
/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
function W_app_section_suppliers_id_edit_page__Page() {
  return <View />;
}

/* ═══ src/app/[section]/suppliers/[id]/materials/page.tsx (غلاف خادم) ═══ */
/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
async function W_app_section_suppliers_id_materials_page__SectionSupplierMaterialsPage({ params }: { params: Promise<{ section: SectionId; id: string }> }) {
  const { section: sectionId, id } = await params;
  return <SupplierMaterialsViewPage supplierId={id} sectionId={sectionId} />;
}

/* ═══ src/app/[section]/suppliers/[id]/page.tsx (غلاف خادم) ═══ */
/**
 * معرّفات السجلات الحقيقية تأتي من قاعدة البيانات (UUID) ولا يمكن حصرها وقت البناء،
 * فتُقبل هنا. التصدير الثابت يبقى يبني المعرّفات التجريبية فقط من generateStaticParams.
 */
async function W_app_section_suppliers_id_page__SectionSupplierDetailsPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <SupplierDetailViewPage sectionId={sectionId} />;
}

/* ═══ src/app/[section]/suppliers/new/page.tsx (غلاف خادم) ═══ */
async function W_app_section_suppliers_new_page__SectionSuppliersNewPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <SupplierFormPage sectionId={sectionId} />;
}

/* ═══ src/app/[section]/suppliers/page.tsx (غلاف خادم) ═══ */
/** صفحة الموردين داخل القسم */
async function W_app_section_suppliers_page__SectionSuppliersPage({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <SuppliersListPage sectionId={sectionId} />;
}

/* ═══ src/app/[section]/warehouses/page.tsx (غلاف خادم) ═══ */
/** المخازن والمستودعات في صفحة واحدة بتابات — نفس الشاشات بنفس الوظائف */
async function W_app_section_warehouses_page__Page({ params }: { params: Promise<{ section: SectionId }> }) {
  const { section: sectionId } = await params;
  return <InventoryWarehousesTabs sectionId={sectionId} initialTab="warehouses" />;
}

/* ═══ src/app/forbidden/page.tsx (غلاف خادم) ═══ */
function W_app_forbidden_page__ForbiddenPage() {
  return (
    <div className="min-h-screen grid place-items-center p-4" dir="rtl">
      <CardShell className="max-w-md w-full">
        <div className="card-body">
          <EmptyState
            icon={<ShieldAlert size={32} />}
            title="ليست لديك صلاحية لهذه الصفحة"
            description="اطلب من مدير النظام إضافة الصلاحية، أو ارجع للصفحة الرئيسية."
          />
          <div className="text-center mt-3">
            <Link href="/">الصفحة الرئيسية</Link>
          </div>
        </div>
      </CardShell>
    </div>
  );
}

export default async function Page({ params, searchParams }: { params: Promise<{ slug?: string[] }>; searchParams?: Promise<any> }) {
  const { slug } = await params;
  const seg = slug ?? [];
  if (seg.length === 0) return <RootLandingPage />;
  if (seg.length === 1 && seg[0] === 'login') return <LoginPageRoute />;
  if (seg.length === 1 && seg[0] === 'platform') return <PlatformHomePageRoute />;
  if (seg.length === 2 && seg[0] === 'platform' && seg[1] === 'login') return <PlatformLoginPageRoute />;
  if (seg.length === 1 && seg[0] === 'templates') return <TemplatesPageRoute />;
  if (seg.length === 1 && seg[0] === 'design-system') return <DesignSystemPageRoute />;
  if (seg.length === 1 && seg[0] === 'forbidden') return <W_app_forbidden_page__ForbiddenPage />;
  if (seg.length === 3 && seg[0] === 'print' && seg[1] === 'invoice') return <PrintInvoicePage params={Promise.resolve({ id: seg[2] })} />;
  if (seg.length === 3 && seg[0] === 'print' && seg[1] === 'production-shortage') return <PrintProductionShortagePage params={Promise.resolve({ id: seg[2] })} searchParams={searchParams ?? Promise.resolve({})} />;
  if (seg.length === 3 && seg[0] === 'print' && seg[1] === 'purchase-order') return <PrintPurchaseOrderPage params={Promise.resolve({ id: seg[2] })} />;
  if (seg.length === 3 && seg[0] === 'detergents' && seg[1] === 'settings' && seg[2] === 'control') redirect('/detergents/settings?section=control');
  const s = seg[0];
  if (!(SECTION_IDS as string[]).includes(s)) notFound();
    if (seg.length === 4 && seg[1] === 'customers' && seg[3] === 'edit') return <W_app_section_customers_id_edit_page__SectionCustomerEditPage params={Promise.resolve({ section: s, id: seg[2] })} />;
    if (seg.length === 4 && seg[1] === 'customers' && seg[3] === 'payment') return <W_app_section_customers_id_payment_page__SectionCustomerPaymentPage params={Promise.resolve({ section: s, id: seg[2] })} />;
    if (seg.length === 4 && seg[1] === 'customers' && seg[3] === 'statement') return <W_app_section_customers_id_statement_page__SectionCustomerStatementPage params={Promise.resolve({ section: s, id: seg[2] })} />;
    if (seg.length === 4 && seg[1] === 'debts' && seg[3] === 'collect') return <W_app_section_debts_id_collect_page__Page params={Promise.resolve({ section: s, id: seg[2] })} />;
    if (seg.length === 4 && seg[1] === 'expenses' && seg[3] === 'edit') return <W_app_section_expenses_id_edit_page__EditExpensePage params={Promise.resolve({ section: s, id: seg[2] })} />;
    if (seg.length === 4 && seg[1] === 'formulas' && seg[3] === 'edit') return <W_app_section_formulas_id_edit_page__SectionEditFormulaPage params={Promise.resolve({ section: s, id: seg[2] })} />;
    if (seg.length === 4 && seg[1] === 'formulas' && seg[3] === 'versions') return <W_app_section_formulas_id_versions_page__SectionFormulaVersionsPage params={Promise.resolve({ section: s, id: seg[2] })} />;
    if (seg.length === 4 && seg[1] === 'production' && seg[3] === 'edit') return <W_app_section_production_id_edit_page__SectionEditProductionPage params={Promise.resolve({ section: s, id: seg[2] })} />;
    if (seg.length === 4 && seg[1] === 'products' && seg[3] === 'edit') return <W_app_section_products_id_edit_page__SectionEditProductPage params={Promise.resolve({ section: s, id: seg[2] })} />;
    if (seg.length === 4 && seg[1] === 'raw-materials' && seg[3] === 'edit') return <W_app_section_raw_materials_id_edit_page__Page params={Promise.resolve({ section: s, id: seg[2] })} />;
    if (seg.length === 4 && seg[1] === 'raw-materials' && seg[3] === 'prices') return <W_app_section_raw_materials_id_prices_page__SectionRawMaterialPricesPage params={Promise.resolve({ section: s, id: seg[2] })} />;
    if (seg.length === 4 && seg[1] === 'suppliers' && seg[3] === 'edit') return <W_app_section_suppliers_id_edit_page__Page params={Promise.resolve({ section: s, id: seg[2] })} />;
    if (seg.length === 4 && seg[1] === 'suppliers' && seg[3] === 'materials') return <W_app_section_suppliers_id_materials_page__SectionSupplierMaterialsPage params={Promise.resolve({ section: s, id: seg[2] })} />;
    if (seg.length === 3 && seg[1] === 'accounting' && seg[2] === 'accounts') return <AccountingModeGate><AccountingAccountsRoutePage /></AccountingModeGate>;
    if (seg.length === 3 && seg[1] === 'accounting' && seg[2] === 'aging') return <AccountingModeGate><AccountingAgingRoutePage /></AccountingModeGate>;
    if (seg.length === 3 && seg[1] === 'accounting' && seg[2] === 'balance-sheet') return <AccountingModeGate><AccountingBalanceRoutePage /></AccountingModeGate>;
    if (seg.length === 3 && seg[1] === 'accounting' && seg[2] === 'income-statement') return <AccountingModeGate><AccountingIncomeRoutePage /></AccountingModeGate>;
    if (seg.length === 3 && seg[1] === 'accounting' && seg[2] === 'journal') return <AccountingModeGate><AccountingJournalRoutePage /></AccountingModeGate>;
    if (seg.length === 3 && seg[1] === 'accounting' && seg[2] === 'ledger') return <AccountingModeGate><AccountingLedgerRoutePage /></AccountingModeGate>;
    if (seg.length === 3 && seg[1] === 'accounting' && seg[2] === 'trial-balance') return <AccountingModeGate><AccountingTrialRoutePage /></AccountingModeGate>;
    if (seg.length === 3 && seg[1] === 'customers' && seg[2] === 'new') return <W_app_section_customers_new_page__NewCustomerPage params={Promise.resolve({ section: s })} />;
    if (seg.length === 3 && seg[1] === 'debts' && seg[2] === 'collect') return <DebtsCollectRoutePage />;
    if (seg.length === 3 && seg[1] === 'expenses' && seg[2] === 'new') return <NewExpenseRoutePage />;
    if (seg.length === 3 && seg[1] === 'formula-lab' && seg[2] === 'drafts') return <W_app_section_formula_lab_drafts_page__Page params={Promise.resolve({ section: s })} />;
    if (seg.length === 3 && seg[1] === 'formula-lab' && seg[2] === 'filter-designs') return <W_app_section_formula_lab_filter_designs_page__SectionFilterDesignsPage params={Promise.resolve({ section: s })} />;
    if (seg.length === 3 && seg[1] === 'formulas' && seg[2] === 'categories') return <W_app_section_formulas_categories_page__SectionCategoriesPage params={Promise.resolve({ section: s })} />;
    if (seg.length === 3 && seg[1] === 'formulas' && seg[2] === 'new') return <W_app_section_formulas_new_page__SectionNewFormulaPage params={Promise.resolve({ section: s })} />;
    if (seg.length === 3 && seg[1] === 'formulas' && seg[2] === 'qualities') return <W_app_section_formulas_qualities_page__SectionQualitiesPage params={Promise.resolve({ section: s })} />;
    if (seg.length === 3 && seg[1] === 'inventory' && seg[2] === 'add') return <W_app_section_inventory_add_page__SectionAddInventoryMovementPage params={Promise.resolve({ section: s })} />;
    if (seg.length === 3 && seg[1] === 'inventory' && seg[2] === 'lots') return <W_app_section_inventory_lots_page__SectionInventoryLotsPage params={Promise.resolve({ section: s })} />;
    if (seg.length === 3 && seg[1] === 'inventory' && seg[2] === 'movements') return <W_app_section_inventory_movements_page__SectionInventoryMovementsPage params={Promise.resolve({ section: s })} />;
    if (seg.length === 3 && seg[1] === 'invoices' && seg[2] === 'new') return <W_app_section_invoices_new_page__SectionNewInvoicePage params={Promise.resolve({ section: s })} />;
    if (seg.length === 3 && seg[1] === 'packaging' && seg[2] === 'new') return <W_app_section_packaging_new_page__SectionNewPackagingPage params={Promise.resolve({ section: s })} />;
    if (seg.length === 3 && seg[1] === 'production' && seg[2] === 'new') return <W_app_section_production_new_page__SectionNewProductionPage params={Promise.resolve({ section: s })} />;
    if (seg.length === 3 && seg[1] === 'products' && seg[2] === 'new') return <W_app_section_products_new_page__SectionNewProductPage params={Promise.resolve({ section: s })} />;
    if (seg.length === 3 && seg[1] === 'purchases' && seg[2] === 'accounts') return <W_app_section_purchases_accounts_page__SectionPurchasesAccountsPage params={Promise.resolve({ section: s })} />;
    if (seg.length === 3 && seg[1] === 'purchases' && seg[2] === 'new') return <W_app_section_purchases_new_page__SectionPurchasesNewPage params={Promise.resolve({ section: s })} />;
    if (seg.length === 3 && seg[1] === 'purchases' && seg[2] === 'receipts') return <W_app_section_purchases_receipts_page__SectionPurchasesReceiptsPage params={Promise.resolve({ section: s })} />;
    if (seg.length === 3 && seg[1] === 'purchases' && seg[2] === 'report') return <W_app_section_purchases_report_page__SectionPurchasesReportPage params={Promise.resolve({ section: s })} />;
    if (seg.length === 3 && seg[1] === 'purchases' && seg[2] === 'returns') return <W_app_section_purchases_returns_page__SectionPurchasesReturnsPage params={Promise.resolve({ section: s })} />;
    if (seg.length === 3 && seg[1] === 'raw-materials' && seg[2] === 'new') return <W_app_section_raw_materials_new_page__SectionNewRawMaterialPage params={Promise.resolve({ section: s })} />;
    if (seg.length === 3 && seg[1] === 'raw-materials' && seg[2] === 'prices') return <W_app_section_raw_materials_prices_page__Page params={Promise.resolve({ section: s })} />;
    if (seg.length === 3 && seg[1] === 'sales' && seg[2] === 'new') return <W_app_section_sales_new_page__SectionNewSalePage params={Promise.resolve({ section: s })} />;
    if (seg.length === 3 && seg[1] === 'suppliers' && seg[2] === 'new') return <W_app_section_suppliers_new_page__SectionSuppliersNewPage params={Promise.resolve({ section: s })} />;
    if (seg.length === 3 && seg[1] === 'academy') return <W_app_section_academy_id_page__SectionAcademyLessonPage params={Promise.resolve({ section: s, id: seg[2] })} />;
    if (seg.length === 3 && seg[1] === 'customers') return <W_app_section_customers_id_page__SectionCustomerDetailsPage params={Promise.resolve({ section: s, id: seg[2] })} />;
    if (seg.length === 3 && seg[1] === 'formulas') return <W_app_section_formulas_id_page__SectionFormulaDetailPage params={Promise.resolve({ section: s, id: seg[2] })} />;
    if (seg.length === 3 && seg[1] === 'invoices') return <W_app_section_invoices_id_page__SectionInvoiceDetailPage params={Promise.resolve({ section: s, id: seg[2] })} />;
    if (seg.length === 3 && seg[1] === 'production') return <W_app_section_production_id_page__SectionProductionPage params={Promise.resolve({ section: s, id: seg[2] })} />;
    if (seg.length === 3 && seg[1] === 'products') return <W_app_section_products_id_page__SectionProductDetailPage params={Promise.resolve({ section: s, id: seg[2] })} />;
    if (seg.length === 3 && seg[1] === 'raw-materials') return <W_app_section_raw_materials_id_page__SectionRawMaterialDetailsPage params={Promise.resolve({ section: s, id: seg[2] })} />;
    if (seg.length === 3 && seg[1] === 'suppliers') return <W_app_section_suppliers_id_page__SectionSupplierDetailsPage params={Promise.resolve({ section: s, id: seg[2] })} />;
    if (seg.length === 2 && seg[1] === 'academy') return <AcademyListRoutePage />;
    if (seg.length === 2 && seg[1] === 'accounting') return <AccountingModeGate><AccountingLandingRoutePage /></AccountingModeGate>;
    if (seg.length === 2 && seg[1] === 'books') return <BooksRoutePage />;
    if (seg.length === 2 && seg[1] === 'cheques') return <W_app_section_cheques_page__SectionChequesPage params={Promise.resolve({ section: s })} />;
    if (seg.length === 2 && seg[1] === 'customers') return <W_app_section_customers_page__SectionCustomersPage params={Promise.resolve({ section: s })} />;
    if (seg.length === 2 && seg[1] === 'debts') return <W_app_section_debts_page__SectionDebtsPage params={Promise.resolve({ section: s })} />;
    if (seg.length === 2 && seg[1] === 'expenses') return <W_app_section_expenses_page__SectionExpensesPage params={Promise.resolve({ section: s })} />;
    if (seg.length === 2 && seg[1] === 'formula-lab') return <W_app_section_formula_lab_page__Page params={Promise.resolve({ section: s })} />;
    if (seg.length === 2 && seg[1] === 'formulas') return <W_app_section_formulas_page__SectionFormulasPage params={Promise.resolve({ section: s })} />;
    if (seg.length === 2 && seg[1] === 'inventory') return <W_app_section_inventory_page__Page params={Promise.resolve({ section: s })} />;
    if (seg.length === 2 && seg[1] === 'invoices') return <W_app_section_invoices_page__Page params={Promise.resolve({ section: s })} />;
    if (seg.length === 2 && seg[1] === 'packaging') return <W_app_section_packaging_page__SectionPackagingPage params={Promise.resolve({ section: s })} />;
    if (seg.length === 2 && seg[1] === 'pos') return <W_app_section_pos_page__SectionPosPage params={Promise.resolve({ section: s })} />;
    if (seg.length === 2 && seg[1] === 'production') return <W_app_section_production_page__SectionProductionPage params={Promise.resolve({ section: s })} />;
    if (seg.length === 2 && seg[1] === 'products') return <W_app_section_products_page__SectionProductsPage params={Promise.resolve({ section: s })} />;
    if (seg.length === 2 && seg[1] === 'purchases') return <W_app_section_purchases_page__SectionPurchasesPage params={Promise.resolve({ section: s })} />;
    if (seg.length === 2 && seg[1] === 'raw-materials') return <W_app_section_raw_materials_page__Page params={Promise.resolve({ section: s })} />;
    if (seg.length === 2 && seg[1] === 'reports') return <W_app_section_reports_page__SectionReportsPage params={Promise.resolve({ section: s })} />;
    if (seg.length === 2 && seg[1] === 'sales') return <W_app_section_sales_page__Page params={Promise.resolve({ section: s })} />;
    if (seg.length === 2 && seg[1] === 'settings') return <SectionSettingsRoutePage />;
    if (seg.length === 2 && seg[1] === 'suppliers') return <W_app_section_suppliers_page__SectionSuppliersPage params={Promise.resolve({ section: s })} />;
    if (seg.length === 2 && seg[1] === 'warehouses') return <W_app_section_warehouses_page__Page params={Promise.resolve({ section: s })} />;
    if (seg.length === 1) return <W_app_section_page__Page params={Promise.resolve({ section: s })} />;
  if (seg[1] === 'reports' && seg.length >= 3) return <W_app_section_reports_type_page__SectionReportDetailPage params={Promise.resolve({ section: s, type: seg.slice(2) })} />;
  notFound();
}
