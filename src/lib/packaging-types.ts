/** Containers offered for new packaging choices; legacy accessory records stay intact. */
export const CONTAINER_PACKAGING_TYPES = ['bottle','jar','box','bag','drum','barrel','bucket','jerrycan','container','pouch','sack','tank','can'] as const;
export function isContainerPackagingType(type:unknown):boolean {
  return typeof type==='string' && (CONTAINER_PACKAGING_TYPES as readonly string[]).includes(type.toLowerCase());
}
