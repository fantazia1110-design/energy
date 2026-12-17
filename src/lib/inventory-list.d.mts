import type { SectionId } from '@/config/sections';
export interface InventoryListItem { id: string; type: 'raw_material' | 'product'; code: string; name: string; currentQuantity: number; reservedQuantity: number; minStock: number; unit: string; unitPrice: number | null; totalValue: number | null; }
export function loadInventoryList(section?: SectionId, options?: { fetcher?: typeof fetch; signal?: AbortSignal }): Promise<InventoryListItem[]>;
export function totalKnownValue(items: InventoryListItem[]): number | null;
