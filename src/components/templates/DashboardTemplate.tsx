'use client';
import React from 'react';
import PageHeader from '@/components/shell/PageHeader';
import { StatCard as StatCard } from '@/design/primitives/Card';
/** Dashboard/Settings/Workflow/Wizard — هيكل قابل للتكوين فوق نفس المكونات. */
export function DashboardTemplate({ title, subtitle, icon, color, colorLight, stats, children, actions }: {
  title: string; subtitle?: string; icon?: React.ReactNode; color?: string; colorLight?: string;
  stats?: React.ReactNode; children?: React.ReactNode; actions?: React.ReactNode;
}) {
  return (
    <div>
      <PageHeader icon={icon} title={title} subtitle={subtitle} color={color} colorLight={colorLight} actions={actions} />
      {stats ? <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">{stats}</div> : null}
      {children}
    </div>
  );
}
export function SettingsTemplate({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <PageHeader title={title} />
      <div className="grid gap-4">{children}</div>
    </div>
  );
}
export { StatCard };
