import type { ReactNode } from 'react';
import type { Column } from '@/design/primitives/table/DataTable';
import { renderColumnCell } from './cellRenderers';

export type ColumnValue = string | number | boolean | null | undefined;
export type ColumnAccessor<T, TValue extends ColumnValue = ColumnValue> = (item: T) => TValue;

export type StatusCellTone =
  | 'neutral'
  | 'blue'
  | 'indigo'
  | 'green'
  | 'testAmber'
  | 'amber'
  | 'orange'
  | 'red'
  | 'custom';

interface ColumnCellBase<T, TValue extends ColumnValue = ColumnValue> {
  value: ColumnAccessor<T, TValue>;
  className?: string;
}

export type ColumnCell<T> =
  | (ColumnCellBase<T> & { type: 'text' })
  | (ColumnCellBase<T, string | number | null | undefined> & { type: 'code' })
  | (ColumnCellBase<T, string | number | null | undefined> & {
      type: 'money';
      currencyId?: string;
      decimals?: number;
      accent?: string;
    })
  | (ColumnCellBase<T, string | number | null | undefined> & {
      type: 'measure';
      unitId?: string;
      unitSymbol?: string;
      unitType?: string;
      accent?: string;
    })
  | (ColumnCellBase<T, string | null | undefined> & {
      type: 'status';
      label?: ReactNode;
      tone?: StatusCellTone;
    })
  | (ColumnCellBase<T, string | null | undefined> & {
      type: 'unit';
      unitId?: string;
      unitSymbol?: string;
      unitType?: string;
      label?: string | null;
      accent?: string;
    })
  | {
      type: 'actions';
      render: (item: T, index: number) => ReactNode;
      className?: string;
    }
  | {
      type: 'custom';
      render: (item: T, index: number) => ReactNode;
      className?: string;
    };

export interface ColumnSchema<T> {
  key: string;
  header: ReactNode;
  cell: ColumnCell<T>;
  className?: string;
  align?: Column<T>['align'];
}

/** Convert declarative schemas to the existing DataTable column contract. */
export function toDataTableColumns<T>(schemas: readonly ColumnSchema<T>[]): Column<T>[] {
  return schemas.map((schema) => ({
    key: schema.key,
    header: schema.header,
    className: schema.className,
    align: schema.align,
    render: (item: T, index: number) => renderColumnCell(schema.cell, item, index),
  }));
}
