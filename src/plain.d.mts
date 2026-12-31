/* أنواع ملف plain.mjs الموحّد */
import type { SectionId } from '@/core';


type DashboardData = { rawMaterials: any[]; formulas: any[]; products: any[]; suppliers: any[]; production: any[] };
export function loadSectionDashboard(section: SectionId, options?: { fetcher?: typeof fetch; signal?: AbortSignal }): Promise<
  { ok: true; data: DashboardData; totals: Record<keyof DashboardData, number> } | { ok: false; failures: string[] }
>;

export function estimateIngredientQuantity(batchSize: number, percent: number): number;
export function mapSectionMaterial(row: any): { id?: string; name: string; code: string; scientificName: string; stock: number | null; unit: string; min: number | null; reserved: number | null; available: number | null; status: string; price: number | null };
export function mapSectionProduct(row: any): { id?: string; name: string; price: number | null; stock: number | null; minStock: number | null; isLow: boolean | null; category: string };
export function mapSectionProduction(row: any): { id?: string; batch: string; product: string; qty: string | null; status: string; progress: number | null };
export function mapSectionSupplier(row: any): { id?: string; name: string; material: string; phone: string; materialsCount: number | null; balance: number | null };

export function mapSectionFormula(row: any): { id?: string; name: string; status: string; ingredients: number | null; category: string };

export function loadSectionInsightsSources(section: SectionId, options?: {fetcher?: typeof fetch; signal?: AbortSignal}): Promise<Record<string, any>>;

export function loadSectionLabMaterials(section: SectionId, options?: {fetcher?: typeof fetch; signal?: AbortSignal}): Promise<Record<string, any>[]>;

export function loadRawMaterialList(section?: SectionId, options?: {fetcher?: typeof fetch; signal?: AbortSignal}): Promise<Record<string, any>[]>;

export function loadProductList(section?: SectionId, options?: {fetcher?: typeof fetch; signal?: AbortSignal}): Promise<Record<string, any>[]>;

export function estimateStockValue(rows: Record<string, unknown>[], priceKeys: string[]): number | null;
export function countLowStock(rows: Record<string, unknown>[]): number | null;

export type LabEstimate = { ok: false; reason: 'batch' | 'ingredients' | 'percent' | 'total' | 'unit' | 'price' | 'costs' | 'overflow' } | { ok: true; raw: number; loss: number; total: number; unitCost: number; price: number; profit: number };
export interface LabUnit {id: string; symbol: string; type: string; conversionFactor: string | null}
export function convertLabQuantity(quantity: number, from: string, to: string, units?: LabUnit[]): number | null;
export function calculateLabEstimate(input: { batchSize: number; unit: string; ingredients: { percent: number; unit: string; price: number | null | undefined }[]; units?: LabUnit[]; costs: { packaging: number; labor: number; electricity: number; overhead: number; lossPct: number; marginPct: number } }): LabEstimate;
export function parseLabNumber(value: string): number;

export type LearningTab = 'academy' | 'books';
export function loadSectionLearning(tab: LearningTab, options?: { fetcher?: typeof fetch; signal?: AbortSignal }): Promise<Record<string, any>[]>;

export function productionCompletion(production: { total: number; completed: number }): number | null;

export type TradeTab = 'sales' | 'invoices' | 'customers';
export function loadSectionTrade(section: SectionId, tab: TradeTab, options?: { fetcher?: typeof fetch; signal?: AbortSignal; page?: number }): Promise<{ rows: Record<string, any>[]; total: number; totalPages: number; page: number }>;

export function customerCreatePayload(form: { nameAr: string; code: string; phone: string; email: string; address: string; creditLimit: string; notes: string }, section: SectionId | ''): { section: SectionId; name: { ar: string }; code?: string; phone?: string; email?: string; address?: string; creditLimit: string; notes?: string };

export interface InventoryListItem { id: string; type: 'raw_material' | 'product'; code: string; name: string; currentQuantity: number; reservedQuantity: number; minStock: number; unit: string; unitPrice: number | null; totalValue: number | null; }
export function loadInventoryList(section?: SectionId, options?: { fetcher?: typeof fetch; signal?: AbortSignal }): Promise<InventoryListItem[]>;
export function totalKnownValue(items: InventoryListItem[]): number | null;

export function hasDirectRawStockUpdate(body: unknown): boolean;

export function localClientMode(env?: NodeJS.ProcessEnv): boolean;
export function localClientConflict(env?: NodeJS.ProcessEnv): boolean;
export function localClientBlockedPath(pathname: unknown): boolean;
