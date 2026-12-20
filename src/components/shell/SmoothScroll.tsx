'use client';

/**
 * Native browser scrolling is intentional: intercepting wheel events and
 * animating scrollTop every frame caused visible desktop lag on long pages.
 * Kept as a component so existing shell imports remain stable.
 */
export default function SmoothScroll() {
  return null;
}
