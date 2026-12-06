'use client';
import React, { Suspense, useEffect, useState } from 'react';
import SectionPage from '@/components/shell/SectionPage';
import { SECTIONS } from '@/config/sections';

const SectionIcon = SECTIONS.detergents.icon;

const SECTION = {
  ...SECTIONS.detergents,
  icon: <SectionIcon size={24} />,
};

export default function DetergentsPage() {
  const [rawMaterials, setRawMaterials] = useState<any[]>([]);
  const [formulas, setFormulas] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [recentProduction, setRecentProduction] = useState<any[]>([]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const [rm, fm, pr, sp, pb] = await Promise.all([
          fetch('/api/raw-materials?section=detergents&limit=20').then((r) => r.json()).catch(() => null),
          fetch('/api/formulas?section=detergents&limit=20').then((r) => r.json()).catch(() => null),
          fetch('/api/products?section=detergents&limit=20').then((r) => r.json()).catch(() => null),
          fetch('/api/suppliers?section=detergents&limit=20').then((r) => r.json()).catch(() => null),
          fetch('/api/production-batches?section=detergents&limit=10').then((r) => r.json()).catch(() => null),
        ]);
        if (cancelled) return;
        const mapRm = (r: any) => ({ name: r.name?.ar || r.name || '', code: r.code || '', scientificName: r.scientificName || '', stock: Number(r.currentQuantity || 0), unit: r.unitSymbol || 'كجم', min: Number(r.minStock || 0), status: Number(r.currentQuantity || 0) <= Number(r.minStock || 0) ? 'منخفض' : 'متوفر', price: Number(r.currentPrice || 0) });
        const mapFm = (f: any) => ({ name: f.name?.ar || f.name || '', status: f.status === 'approved' ? 'معتمدة' : (f.status || 'مسودة'), ingredients: Number(f.ingredientsCount || 0), category: f.categoryName?.ar || f.category || '' });
        const mapPr = (p: any) => ({ name: p.name?.ar || p.name || '', price: Number(p.retailPrice || 0), stock: Number(p.currentQuantity || 0), category: p.categoryName?.ar || p.category || '' });
        const mapSp = (s: any) => ({ name: s.name?.ar || s.name || '', material: '', phone: s.phone || '' });
        const mapPb = (b: any) => ({ batch: b.batchNumber || b.id, product: b.productName?.ar || b.productName || '', qty: `${b.plannedQuantity || 0}`, status: b.status === 'completed' ? 'مكتمل' : b.status === 'in_progress' ? 'جاري' : 'مخطط', progress: b.status === 'completed' ? 100 : b.status === 'in_progress' ? 50 : 0 });
        setRawMaterials(Array.isArray(rm?.data) ? rm.data.map(mapRm) : []);
        setFormulas(Array.isArray(fm?.data) ? fm.data.map(mapFm) : []);
        setProducts(Array.isArray(pr?.data) ? pr.data.map(mapPr) : []);
        setSuppliers(Array.isArray(sp?.data) ? sp.data.map(mapSp) : []);
        setRecentProduction(Array.isArray(pb?.data) ? pb.data.map(mapPb) : []);
      } catch { /* ignore */ }
    };
    void load();
    return () => { cancelled = true; };
  }, []);

  return (
    <Suspense fallback={<div  className="hdet-auto-1">جاري التحميل...</div>}>
      <SectionPage
        section={SECTION}
        rawMaterials={rawMaterials}
        formulas={formulas}
        products={products}
        suppliers={suppliers}
        recentProduction={recentProduction}
        formulaEmojis={{}}
      />
    </Suspense>
  );
}
