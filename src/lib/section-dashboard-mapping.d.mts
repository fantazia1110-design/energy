export function estimateIngredientQuantity(batchSize: number, percent: number): number;
export function mapSectionMaterial(row: any): { id?: string; name: string; code: string; scientificName: string; stock: number | null; unit: string; min: number | null; reserved: number | null; available: number | null; status: string; price: number | null };
export function mapSectionProduct(row: any): { id?: string; name: string; price: number | null; stock: number | null; minStock: number | null; isLow: boolean | null; category: string };
export function mapSectionProduction(row: any): { id?: string; batch: string; product: string; qty: string | null; status: string; progress: number | null };
export function mapSectionSupplier(row: any): { id?: string; name: string; material: string; phone: string; materialsCount: number | null; balance: number | null };

export function mapSectionFormula(row: any): { id?: string; name: string; status: string; ingredients: number | null; category: string };
