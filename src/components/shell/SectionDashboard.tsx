'use client';
import React, { Suspense, useEffect, useState } from 'react';
import { SECTIONS, type SectionId } from '@/config/sections';
import { loadSectionDashboard } from '@/lib/section-dashboard-loader.mjs';
import { mapSectionMaterial, mapSectionSupplier, mapSectionProduct, mapSectionProduction, mapSectionFormula } from '@/lib/section-dashboard-mapping.mjs';
import { Button } from '@/design/primitives/Button';
import SectionPage from './SectionPage';
import RouteLoading from './RouteLoading';

type Loaded = Extract<Awaited<ReturnType<typeof loadSectionDashboard>>, { ok: true }>;

export default function SectionDashboard({ sectionId }: { sectionId: SectionId }) {
  const [data, setData] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState<string[]>([]);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      setData(null);
      setFailed([]);
      const result = await loadSectionDashboard(sectionId, { signal: controller.signal });
      if (controller.signal.aborted) return;
      if (result.ok) setData(result);
      else setFailed(result.failures);
    })().catch(() => {
      if (!controller.signal.aborted) setFailed(['بيانات القسم']);
    });
    return () => controller.abort();
  }, [sectionId, attempt]);

  if (failed.length) return <div role="alert">
    <p>تعذّر تحميل {failed.join('، ')}. لم تُعرض الأرقام حتى لا تظهر البيانات الناقصة كأنها مكتملة.</p>
    <Button onClick={() => setAttempt((n) => n + 1)}>إعادة المحاولة</Button>
  </div>;
  if (!data) return <RouteLoading />;

  const section = SECTIONS[sectionId];
  const Icon = section.icon;
  const rawMaterials = data.data.rawMaterials.map(mapSectionMaterial);
  const formulas = data.data.formulas.map(mapSectionFormula);
  const products = data.data.products.map(mapSectionProduct);
  const suppliers = data.data.suppliers.map(mapSectionSupplier);
  const recentProduction = data.data.production.map(mapSectionProduction);
  return <Suspense fallback={<RouteLoading />}><SectionPage section={{ ...section, icon: <Icon size={24} /> }}
    rawMaterials={rawMaterials} formulas={formulas} products={products} suppliers={suppliers}
    recentProduction={recentProduction} totals={data.totals} formulaEmojis={{}} /></Suspense>;
}
