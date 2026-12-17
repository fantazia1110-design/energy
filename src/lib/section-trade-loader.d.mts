import type { SectionId } from '@/config/sections';
export type TradeTab = 'sales' | 'invoices' | 'customers';
export function loadSectionTrade(section: SectionId, tab: TradeTab, options?: { fetcher?: typeof fetch; signal?: AbortSignal; page?: number }): Promise<{ rows: Record<string, any>[]; total: number; totalPages: number; page: number }>;
