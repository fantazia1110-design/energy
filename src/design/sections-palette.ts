import { P } from './system/palette';
/**
 * Single JS-side source for section identities and module accents.
 * Consumed by src/config/sections.ts only; no view declares these raw values.
 */
export const SECTION_PALETTE = {
  sections: {
    detergents: {
      color: P['2563eb'], colorLight: P['3b82f6'], colorBgFrom: P['3b82f6'],
      colorShade: P['1d4ed8'], colorOn: P['ffffff'], colorOnHead: P['000000'], colorSolid: P['1d4ed8'],
    },
    cosmetics: {
      color: P['7c3aed'], colorLight: P['8b5cf6'], colorBgFrom: P['8b5cf6'],
      colorShade: P['6d28d9'], colorOn: P['ffffff'], colorOnHead: P['000000'], colorSolid: P['6d28d9'],
    },
    perfumes: {
      color: P['d97706'], colorLight: P['fbbf24'], colorBgFrom: P['fbbf24'],
      colorShade: P['b45309'], colorOn: P['ffffff'], colorOnHead: P['000000'], colorSolid: P['b45309'],
    },
  },
  fallback: {
    color: P['2563eb'], colorLight: P['3b82f6'], solid: P['1d4ed8'],
    on: P['ffffff'], onHead: P['0f172a'],
  },
  modules: {
    'raw-materials': { main: P['3b82f6'], light: P['3b82f614'], soft: P['3b82f633'] },
    customers: { main: P['0ea5e9'], light: P['f0f9ff'], soft: P['bae6fd'] },
    suppliers: { main: P['7c6f5d'], light: P['faf8f4'], soft: P['e3ddd0'] },
    purchases: { main: P['0369a1'], light: P['f0f9ff'], soft: P['bae6fd'] },
    settings: { main: P['475569'], light: P['f1f5f9'], soft: P['cbd5e1'] },
    formulas: { main: P['7c3aed'], light: P['f5f3ff'], soft: P['ddd6fe'] },
    books: { main: P['8b5cf6'], light: P['faf5ff'], soft: P['e9d5ff'] },
    'formula-lab': { main: P['d97706'], light: P['fffbeb'], soft: P['fde68a'] },
    expenses: { main: P['ea580c'], light: P['fff7ed'], soft: P['fed7aa'] },
    products: { main: P['0891b2'], light: P['ecfeff'], soft: P['a5f3fc'] },
    packaging: { main: P['a21caf'], light: P['fdf4ff'], soft: P['f5d0fe'] },
    pos: { main: P['059669'], light: P['ecfdf5'], soft: P['a7f3d0'] },
    production: { main: P['0d9488'], light: P['f0fdfa'], soft: P['99f6e4'] },
    inventory: { main: P['dc2626'], light: P['fef2f2'], soft: P['fecaca'] },
    warehouses: { main: P['4f46e5'], light: P['eef2ff'], soft: P['c7d2fe'] },
    sales: { main: P['16a34a'], light: P['f0fdf4'], soft: P['bbf7d0'] },
    invoices: { main: P['c2410c'], light: P['fff7ed'], soft: P['fdba74'] },
    debts: { main: P['e11d48'], light: P['fff1f2'], soft: P['fecdd3'] },
    reports: { main: P['059669'], light: P['ecfdf5'], soft: P['a7f3d0'] },
    academy: { main: P['c026d3'], light: P['fdf4ff'], soft: P['f0abfc'] },
    dashboard: { main: P['6d28d9'], light: P['f5f3ff'], soft: P['ddd6fe'] },
  },
} as const;
