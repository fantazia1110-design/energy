import type { SectionId } from '@/config/sections';
export function loadSectionInsightsSources(section: SectionId, options?: {fetcher?: typeof fetch; signal?: AbortSignal}): Promise<Record<string, any>>;

export function loadSectionLabMaterials(section: SectionId, options?: {fetcher?: typeof fetch; signal?: AbortSignal}): Promise<Record<string, any>[]>;

export function loadRawMaterialList(section?: SectionId, options?: {fetcher?: typeof fetch; signal?: AbortSignal}): Promise<Record<string, any>[]>;

export function loadProductList(section?: SectionId, options?: {fetcher?: typeof fetch; signal?: AbortSignal}): Promise<Record<string, any>[]>;
