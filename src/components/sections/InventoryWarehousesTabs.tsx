'use client';

/**
 * صفحة المخازن الموحّدة: المخزون + المستودعات + التحويلات + الجرد في صفحة واحدة.
 *
 * الدمج دمج مش حذف: تاب «المخزون» بيرندر شاشة المخزون الأصلية،
 * وتابات المستودعات/التحويلات/الجرد بترندر نفس شاشة المستودعات
 * بالتاب الداخلي بتاعها (نفس الأعمدة والفلاتر والإجراءات).
 * المسارات القديمة /inventory و /warehouses?tab=… فاضلة شغالة.
 */
import PageTabs from '@/design/primitives/PageTabs';
import React, { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ArrowLeftRight, Boxes, ClipboardList, Layers, Warehouse } from 'lucide-react';
import InventoryView from '@/components/sections/views/InventoryView';
import WarehousesView from '@/components/sections/views/WarehousesView';
import LotsView from '@/components/sections/views/LotsView';
import { moduleCssVars, type SectionId } from '@/config/sections';

export type InventoryTab = 'inventory' | 'lots' | 'warehouses' | 'transfers' | 'stocktakes';

export default function InventoryWarehousesTabs({
  sectionId,
  initialTab = 'inventory',
}: {
  sectionId?: SectionId;
  initialTab?: InventoryTab;
}) {
  const params = useSearchParams();
  const requested = params.get('tab');
  const fromUrl: InventoryTab | null =
    requested === 'transfers' || requested === 'stocktakes' || requested === 'warehouses' || requested === 'inventory' || requested === 'lots'
      ? (requested as InventoryTab)
      : null;
  const [tab, setTab] = useState<InventoryTab>(fromUrl ?? initialTab);

  const tabs: Array<{ key: InventoryTab; label: string; icon: React.ReactNode }> = [
    { key: 'inventory', label: 'المخزون', icon: <Boxes size={18} /> },
    { key: 'lots', label: 'اللوتات والصلاحية', icon: <Layers size={18} /> },
    { key: 'warehouses', label: 'المستودعات', icon: <Warehouse size={18} /> },
    { key: 'transfers', label: 'التحويلات', icon: <ArrowLeftRight size={18} /> },
    { key: 'stocktakes', label: 'الجرد', icon: <ClipboardList size={18} /> },
  ];

  const hubOnly = tab === 'inventory' && params.get('view') !== 'balances';
  return (
    <div data-section="inventory" style={moduleCssVars('inventory')}>
      {!hubOnly && <PageTabs tabs={tabs} active={tab} onChange={(k) => setTab(k as InventoryTab)} ariaLabel="المخازن والمستودعات" />}
      {tab === 'inventory' ? (
        <InventoryView sectionId={sectionId} />
      ) : tab === 'lots' ? (
        <LotsView sectionId={sectionId} />
      ) : (
        <WarehousesView sectionId={sectionId} initialTab={tab} hideTabs />
      )}
    </div>
  );
}
