'use client';

import React from 'react';
import {
  BarChart3,
  BadgeCheck,
  Beaker,
  Blend,
  Boxes,
  Calculator,
  Circle,
  Coins,
  DownloadCloud,
  Droplets,
  Factory,
  FlaskConical,
  GitBranch,
  Globe,
  GraduationCap,
  Image as ImageIcon,
  LayoutDashboard,
  Palette,
  RefreshCw,
  ReceiptText,
  Scale,
  ScanBarcode,
  ServerCog,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Table2,
  Users,
  type LucideIcon,
} from 'lucide-react';

/** خريطة واحدة لكل أيقونات محرك التحكم — تُقرأ بالاسم من ملفات البيانات. */
const ICONS: Record<string, LucideIcon> = {
  LayoutDashboard,
  Palette,
  Sparkles,
  Blend,
  Table2,
  Image: ImageIcon,
  Globe,
  Coins,
  GitBranch,
  ShieldCheck,
  Beaker,
  Calculator,
  Boxes,
  Factory,
  BadgeCheck,
  ShoppingCart,
  ReceiptText,
  ScanBarcode,
  Users,
  Scale,
  BarChart3,
  GraduationCap,
  ServerCog,
  RefreshCw,
  DownloadCloud,
  SlidersHorizontal,
  Droplets,
  FlaskConical,
};

export function SectionIcon({ name, size = 16 }: { name: string; size?: number }) {
  const Icon = ICONS[name] ?? Circle;
  return <Icon size={size} aria-hidden />;
}
