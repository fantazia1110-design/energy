export type LabEstimate = { ok: false; reason: 'batch' | 'ingredients' | 'percent' | 'total' | 'unit' | 'price' | 'costs' | 'overflow' } | { ok: true; raw: number; loss: number; total: number; unitCost: number; price: number; profit: number };
export interface LabUnit {id: string; symbol: string; type: string; conversionFactor: string | null}
export function convertLabQuantity(quantity: number, from: string, to: string, units?: LabUnit[]): number | null;
export function calculateLabEstimate(input: { batchSize: number; unit: string; ingredients: { percent: number; unit: string; price: number | null | undefined }[]; units?: LabUnit[]; costs: { packaging: number; labor: number; electricity: number; overhead: number; lossPct: number; marginPct: number } }): LabEstimate;
export function parseLabNumber(value: string): number;
