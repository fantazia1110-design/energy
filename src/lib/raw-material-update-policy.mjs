// Inventory values are changed only by dedicated inventory flows, not metadata updates.
export function hasDirectRawStockUpdate(body) {
  return !!body && typeof body === 'object' && ['currentQuantity', 'reservedQuantity', 'warehouseId'].some(key => body[key] !== undefined);
}
