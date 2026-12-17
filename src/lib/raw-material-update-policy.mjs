// Stock and its storage unit must not be changed through metadata updates.
// Changing the unit without converting stock and history corrupts inventory.
export function hasDirectRawStockUpdate(body) {
  return !!body && typeof body === 'object' && ['currentQuantity', 'reservedQuantity', 'warehouseId', 'unitId'].some(key => body[key] !== undefined);
}
