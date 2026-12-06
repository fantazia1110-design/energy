'use client';

import React from 'react';

export function Spinner({ size = 20, label = 'جاري التحميل...' }: { size?: number; label?: string }) {
  return <span className="loading-spinner" style={{ width: size, height: size }} role="status" aria-label={label} />;
}
