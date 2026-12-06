'use client';

import React from 'react';

/**
 * أيقونة 3D مصغّرة جنب عنوان الحقل — بتتلوّن بلون القسم تلقائيًا عبر `--sc`.
 * الشكل والتأثير في globals.css تحت `.field-3d-icon`.
 */
export default function FieldIcon({ children }: { children: React.ReactNode }) {
  return <span className="field-3d-icon">{children}</span>;
}
