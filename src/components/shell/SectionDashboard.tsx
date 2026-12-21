'use client';
import React, { Suspense, useEffect, useState } from 'react';
import { SECTIONS, type SectionId } from '@/config/sections';
import { loadSectionDashboard } from '@/lib/section-dashboard-loader.mjs';
import { mapSectionMaterial, mapSectionSupplier, mapSectionProduct, mapSectionProduction, mapSectionFormula } from '@/lib/section-dashboard-mapping.mjs';
import { ErrorState } from '@/design/primitives/feedback/Feedback';
import { Img } from '@/design/primitives/Image';
import { buildSectionNav } from '@/config/navigation';
import SectionPage from './SectionPage';
import HomeWelcomeBanner from './HomeWelcomeBanner';
import RouteLoading from './RouteLoading';

type Loaded = Extract<Awaited<ReturnType<typeof loadSectionDashboard>>, { ok: true }>;

export default function SectionDashboard({ sectionId }: { sectionId: SectionId }) {
  const [data, setData] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState<string[]>([]);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setData(null);
    setFailed([]);
    void loadSectionDashboard(sectionId, { signal: controller.signal }).then((result) => {
      if (controller.signal.aborted) return;
      if (result.ok) setData(result);
      else setFailed(result.failures);
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(['بيانات القسم']);
    });
    return () => controller.abort();
  }, [sectionId, attempt]);

  /* حالة الخطأ تبقي هيكل صفحة القسم (ترحيب + غلاف القسم) ولا تترك نصًا عاريًا */
  if (failed.length) {
    const failedSection = SECTIONS[sectionId];
    const booksHref = buildSectionNav(sectionId).find((item) => item.key === 'books')?.href ?? `/${sectionId}/books`;
    return (
      <div className="space-y-8 sp-page form-tinted" data-section={sectionId}
        style={{ ['--sp-c' as string]: failedSection.color, ['--sp-cl' as string]: failedSection.colorLight } as React.CSSProperties}>
        <HomeWelcomeBanner booksHref={booksHref} sectionName={failedSection.name} sectionDescription={failedSection.description} />
        <div className="sp-auto-5">
          <Img src={failedSection.image} alt={failedSection.name} className="sp-auto-6" width={1408} height={768} loading="eager" fetchPriority="high" />
          <div className="sp-auto-7" />
          <div className="sp-auto-8">
            <h2 className="sp-auto-9">{failedSection.name}</h2>
            <p className="sp-auto-10">{failedSection.description}</p>
          </div>
        </div>
        <ErrorState
          description={`تعذّر تحميل ${failed.join('، ')}. لم تُعرض الأرقام حتى لا تظهر البيانات الناقصة كأنها مكتملة.`}
          onRetry={() => setAttempt((n) => n + 1)}
        />
      </div>
    );
  }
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
