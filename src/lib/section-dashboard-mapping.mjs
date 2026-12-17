// Preserve real record identities and values for the section overview tables.
const numeric = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};
export function estimateIngredientQuantity(batchSize, percent) {
  const size = numeric(batchSize), share = numeric(percent);
  return size !== null && share !== null ? Math.max(0, size) * share / 100 : 0;
}
export function mapSectionMaterial(row) {
  const stock = numeric(row.currentQuantity);
  const reserved = numeric(row.reservedQuantity);
  const min = numeric(row.minStock);
  return {
    id: row.id, name: row.name?.ar || (typeof row.name === 'string' ? row.name : ''),
    code: row.code || '', scientificName: row.scientificName || '',
    stock, unit: row.unitSymbol || '', min,
    reserved, available: stock !== null && reserved !== null ? Number((stock - reserved).toFixed(4)) : null,
    status: stock === null || min === null ? 'غير محدد' : min > 0 && stock <= min ? 'منخفض' : 'متوفر',
    price: numeric(row.currentPrice),
  };
}
export function mapSectionProduct(row) {
  const stock = numeric(row.currentQuantity), minStock = numeric(row.minStock);
  const isLow = stock === null || minStock === null ? null : minStock > 0 && stock <= minStock;
  return { id: row.id, name: row.name?.ar || (typeof row.name === 'string' ? row.name : ''),
    price: numeric(row.retailPrice), stock, minStock, isLow,
    category: row.categoryName?.ar || (typeof row.categoryName === 'string' ? row.categoryName : '') };
}
const BATCH_STATUS = { draft: 'مسودة', awaiting_stock: 'بانتظار المخزون', planned: 'مخطط', shortage: 'نقص مواد', ready: 'جاهز', approved: 'معتمد', in_progress: 'جاري', paused: 'متوقف مؤقتًا', quality_check: 'فحص جودة', completed: 'مكتمل', cancelled: 'ملغى' };
export function mapSectionProduction(row) {
  const planned = numeric(row.plannedQuantity), actual = numeric(row.actualQuantity);
  return { id: row.id, batch: row.batchNumber || row.id || '',
    product: row.productName?.ar || (typeof row.productName === 'string' ? row.productName : ''),
    qty: planned === null ? null : `${planned}`, status: BATCH_STATUS[row.status] || row.status || 'غير محدد',
    progress: planned !== null && planned > 0 && actual !== null && actual >= 0 ? Math.round(actual / planned * 100) : null };
}
export function mapSectionSupplier(row) {
  return { id: row.id, name: row.name?.ar || (typeof row.name === 'string' ? row.name : ''),
    material: '', phone: row.phone || '', materialsCount: numeric(row.materialsCount), balance: numeric(row.balance) };
}

export function mapSectionFormula(row) {
  const ingredients = numeric(row.ingredientsCount);
  const statuses = { draft: 'مسودة', testing: 'تحت الاختبار', approved: 'معتمدة', archived: 'مؤرشفة' };
  return { id: row.id, name: row.name?.ar || (typeof row.name === 'string' ? row.name : ''),
    status: statuses[row.status] || row.status || 'غير محدد',
    ingredients: ingredients !== null && Number.isSafeInteger(ingredients) && ingredients >= 0 ? ingredients : null,
    category: row.categoryName?.ar || (typeof row.categoryName === 'string' ? row.categoryName : '') };
}
