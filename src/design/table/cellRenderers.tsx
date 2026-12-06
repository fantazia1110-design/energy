'use client';

import React from 'react';
import { MoneyAmount } from '@/design/primitives/Text';
import { RMCode } from '@/design/primitives/Table';
import { StatusBadge, UnitBadge } from '@/design/primitives/Badge';
import { refresh as refreshCurrencies } from '@/lib/currencies';
import type { ColumnCell, StatusCellTone } from './columns';

export type TextCellValue = React.ReactNode;
export type CodeCellValue = string | number | null | undefined;
export type MoneyCellValue = string | number | null | undefined;
export type MeasureCellValue = string | number | null | undefined;
export type StatusCellValue = string | null | undefined;

export interface TextCellProps {
  value: TextCellValue;
  className?: string;
}

export interface CodeCellProps {
  value: CodeCellValue;
  className?: string;
}

export interface MoneyCellProps {
  value: MoneyCellValue;
  currencyId?: string;
  decimals?: number;
  accent?: string;
  className?: string;
}

export interface MeasureCellProps {
  value: MeasureCellValue;
  unitId?: string;
  unitSymbol?: string;
  unitType?: string;
  accent?: string;
  className?: string;
}

export interface StatusCellProps {
  status: StatusCellValue;
  label?: React.ReactNode;
  tone?: StatusCellTone;
  className?: string;
}

export interface ActionsCellProps {
  children: React.ReactNode;
  className?: string;
}

function classNames(...values: Array<string | undefined>): string | undefined {
  const className = values.filter(Boolean).join(' ');
  return className || undefined;
}

function resolveCurrencyCode(currencyId?: string): string | undefined {
  if (!currencyId) return undefined;
  const normalized = currencyId.toUpperCase();
  const currency = refreshCurrencies().find(
    (item) => item.id === currencyId || item.code.toUpperCase() === normalized,
  );
  return currency?.code ?? currencyId;
}

export function TextCell({ value, className }: TextCellProps) {
  return <span className={className}>{value}</span>;
}

export function CodeCell({ value, className }: CodeCellProps) {
  return <RMCode>{value ?? '—'}</RMCode>;
}

export function MoneyCell({
  value,
  currencyId,
  decimals,
  accent,
  className,
}: MoneyCellProps) {
  return (
    <MoneyAmount
      value={value}
      code={resolveCurrencyCode(currencyId)}
      decimals={decimals}
      accent={accent}
      className={className}
    />
  );
}

export function MeasureCell({
  value,
  unitId,
  unitSymbol,
  unitType,
  accent,
  className,
}: MeasureCellProps) {
  return (
    <span
      className={classNames('rm-money', className)}
      style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--rem-0-4)', whiteSpace: 'nowrap' }}
    >
      <span>{value ?? '—'}</span>
      <UnitBadge
        symbol={unitSymbol ?? unitId}
        unitType={unitType}
        size="xs"
        accent={accent}
      />
    </span>
  );
}

export function StatusCell({ status, label, tone, className }: StatusCellProps) {
  return (
    <StatusBadge
      status={status ?? undefined}
      label={label}
      tone={tone}
      className={className}
    />
  );
}

export function ActionsCell({ children, className }: ActionsCellProps) {
  return <div className={classNames('flex items-center gap-2', className)}>{children}</div>;
}

export function renderTextCell(value: TextCellValue, className?: string): React.ReactNode {
  return <TextCell value={value} className={className} />;
}

export function renderCodeCell(value: CodeCellValue, className?: string): React.ReactNode {
  return <CodeCell value={value} className={className} />;
}

export function renderMoneyCell(value: MoneyCellValue, options?: Omit<MoneyCellProps, 'value'>): React.ReactNode {
  return <MoneyCell value={value} {...options} />;
}

export function renderMeasureCell(
  value: MeasureCellValue,
  options?: Omit<MeasureCellProps, 'value'>,
): React.ReactNode {
  return <MeasureCell value={value} {...options} />;
}

export function renderStatusCell(
  status: StatusCellValue,
  options?: Omit<StatusCellProps, 'status'>,
): React.ReactNode {
  return <StatusCell status={status} {...options} />;
}

/** Render one declarative cell without replacing the canonical DataTable. */
export function renderColumnCell<T>(cell: ColumnCell<T>, item: T, index: number): React.ReactNode {
  switch (cell.type) {
    case 'text':
      return renderTextCell(cell.value(item), cell.className);
    case 'code':
      return renderCodeCell(cell.value(item), cell.className);
    case 'money':
      return renderMoneyCell(cell.value(item), {
        currencyId: cell.currencyId,
        decimals: cell.decimals,
        accent: cell.accent,
        className: cell.className,
      });
    case 'measure':
      return renderMeasureCell(cell.value(item), {
        unitId: cell.unitId,
        unitSymbol: cell.unitSymbol,
        unitType: cell.unitType,
        accent: cell.accent,
        className: cell.className,
      });
    case 'status':
      return renderStatusCell(cell.value(item), {
        label: cell.label,
        tone: cell.tone,
        className: cell.className,
      });
    case 'unit':
      return (
        <UnitBadge
          symbol={cell.value(item) ?? cell.unitSymbol ?? cell.unitId}
          unitType={cell.unitType}
          label={cell.label}
          size="xs"
          accent={cell.accent}
          className={cell.className}
        />
      );
    case 'actions':
      return <ActionsCell className={cell.className}>{cell.render(item, index)}</ActionsCell>;
    case 'custom':
      return cell.render(item, index);
  }
}
