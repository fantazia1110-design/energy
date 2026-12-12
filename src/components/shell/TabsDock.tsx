'use client';

import React from 'react';
import { createPortal } from 'react-dom';

/** Tabs always follow the page header. Prefer a page's explicit table slot;
 * otherwise use the common header's fallback slot, never the source position. */
export default function TabsDock({ children }: { children: React.ReactNode }) {
  const anchor = React.useRef<HTMLSpanElement>(null);
  const [slot, setSlot] = React.useState<Element | null>(null);
  React.useLayoutEffect(() => {
    queueMicrotask(() => {
      if (!anchor.current) return;
      let scope: Element | null = anchor.current.parentElement;
      while (scope && !scope.querySelector('.page-header')) scope = scope.parentElement;
      const target = scope?.querySelector('[data-tabs-slot]')
        ?? scope?.querySelector('[data-header-tabs-slot]')
        ?? null;
      setSlot(prev => prev === target ? prev : target);
    });
  });
  return <><span ref={anchor} hidden data-tabs-anchor="" />{slot?.isConnected ? createPortal(children, slot) : null}</>;
}
