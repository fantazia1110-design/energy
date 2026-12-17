// Approximate valuation from current quantities and listed costs, not a ledger valuation.
function numberOrNull(value) {
  if (value == null || typeof value === 'boolean' || (typeof value === 'string' && !value.trim())) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}
export function estimateStockValue(rows, priceKeys) {
  let total = 0;
  for (const row of rows) {
    const quantity = numberOrNull(row?.currentQuantity);
    const prices = priceKeys.map(key => numberOrNull(row?.[key])).filter(value => value !== null);
    if (quantity === null || prices.length === 0) return null;
    // Existing estimate uses a nonzero cost when available; zero is retained if all costs are zero.
    const price = prices.find(value => value !== 0) ?? prices[0];
    total += quantity * price;
    if (!Number.isFinite(total)) return null;
  }
  return total;
}
export function countLowStock(rows) {
  let count = 0;
  for (const row of rows) {
    const current = numberOrNull(row?.currentQuantity), min = numberOrNull(row?.minStock);
    if (current === null || min === null) return null;
    if (min > 0 && current <= min) count++;
  }
  return count;
}
