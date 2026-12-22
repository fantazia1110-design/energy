import {loadRawMaterialList, loadProductList} from './section-insights-loader.mjs';
const number = value => value == null || typeof value === 'boolean' || (typeof value === 'string' && !value.trim()) || !Number.isFinite(Number(value)) ? null : Number(value);
const name = value => typeof value === 'string' ? value : value?.ar || value?.en || 'بدون اسم';
export async function loadInventoryList(section, options = {}) {
  const [materials, products] = await Promise.all([loadRawMaterialList(section, options), loadProductList(section, options)]);
  return [...materials.map(row => mapRow(row, 'raw_material')), ...products.map(row => mapRow(row, 'product'))];
}
function mapRow(row, type) {
  const currentQuantity = number(row.currentQuantity), reservedQuantity = number(row.reservedQuantity), minStock = number(row.minStock);
  if ([currentQuantity, reservedQuantity, minStock].some(n => n === null)) throw new Error('INVENTORY_INVALID');
  const prices = (type === 'raw_material' ? [row.currentPrice] : [row.productionCost, row.purchasePrice]).map(number).filter(n => n !== null);
  const unitPrice = prices.find(n => n !== 0) ?? prices[0] ?? null;
  const totalValue = unitPrice === null ? null : currentQuantity * unitPrice;
  if (totalValue !== null && !Number.isFinite(totalValue)) throw new Error('INVENTORY_INVALID');
  return { id: `${type === 'raw_material' ? 'rm' : 'pr'}-${row.id}`, type, code: String(row.code ?? ''), name: name(row.name), currentQuantity, reservedQuantity, minStock, unit: type === 'raw_material' ? String(row.unitSymbol ?? '') : '', unitPrice, totalValue };
}
export function totalKnownValue(items) {
  if (items.some(i => i.totalValue === null)) return null;
  const total = items.reduce((n, i) => n + i.totalValue, 0);
  return Number.isFinite(total) ? total : null;
}
