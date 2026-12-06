import React from 'react';

/** صف كروت الإحصائيات — 4 في الصف على الديسكتوب، المصدر الوحيد لكل الصفحات (stat-row.css). */
export default function StatRow({ children }: { children: React.ReactNode }) {
  return <div className="stat-row">{children}</div>;
}
