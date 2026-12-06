'use client';
import React from 'react';
import ListPageTemplate from './ListPageTemplate';
/** FinancialPage preset: ListPage + Money columns (caller supplies MoneyAmount renderers). */
export default function FinancialPageTemplate<T>(props: React.ComponentProps<typeof ListPageTemplate<T>>) {
  return <ListPageTemplate {...props} tableClassName={`financial-table ${props.tableClassName ?? ''}`} />;
}
/** InventoryPage preset: ListPage + Unit columns. */
export function InventoryPageTemplate<T>(props: React.ComponentProps<typeof ListPageTemplate<T>>) {
  return <ListPageTemplate {...props} tableClassName={`inventory-table ${props.tableClassName ?? ''}`} />;
}
