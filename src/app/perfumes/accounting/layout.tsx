'use client';

import React from 'react';
import AccountingModeGate from '@/components/sections/AccountingModeGate';

export default function AccountingLayout({ children }: { children: React.ReactNode }) {
  return <AccountingModeGate>{children}</AccountingModeGate>;
}
