import type { SectionId } from '@/config/sections';
type DashboardData = { rawMaterials: any[]; formulas: any[]; products: any[]; suppliers: any[]; production: any[] };
export function loadSectionDashboard(section: SectionId, options?: { fetcher?: typeof fetch; signal?: AbortSignal }): Promise<
  { ok: true; data: DashboardData; totals: Record<keyof DashboardData, number> } | { ok: false; failures: string[] }
>;
