'use client';

/**
 * ============================================================
 *  قسم إدارة التكاليف — تكاليف التشغيل
 *  مربعات كهرمانية جنب بعض، كل بند له مبلغ أو نسبة % من الأساس.
 *  البنود المدموجة: التعبئة والعمالة والكهرباء ومصاريف أخرى،
 *  وأي فئة مضافة تحدد طبيعتها (ثابت/متغير/شبه متغير) عند إنشائها.
 * ============================================================
 */
import React, { memo, useCallback, useState } from 'react';
import { CostTableStyles } from './CostTable';
import { initialOperatingTotals, sameOperating, OperatingCostsTable, OperatingTotals, OperatingDetail, type OperatingCostRow } from './CostEntryTables';

export interface CostIntelligenceProps {
  raw: number;
  batchSize: number;
  batchUnit: string;
  ingCount: number;
  sellPrice: number;
  formulaName: string;
  /** عدد القطع في الطلبية — لحساب تكلفة القطعة من تكلفة الطلبية */
  pieces: number;
}

function CostIntelligenceSection({
  raw,
  baseUnavailable = false,
  pieces,
  onOperating,
  onOperatingDetails,
  initialRows,
  className,
  headerActions,
  guide,
}: CostIntelligenceProps & {
  /** تكلفة الخامات غير متاحة (سطر غير صالح) ⇒ لا أساس للأساسات النسبية */
  baseUnavailable?: boolean;
  onOperating?: (t: OperatingTotals) => void;
  onOperatingDetails?: (d: OperatingDetail[]) => void;
  initialRows?: OperatingCostRow[] | null;
  className?: string;
  headerActions?: React.ReactNode;
  guide?: React.ReactNode;
}) {
  const [operating, setOperating] = useState<OperatingTotals>(initialOperatingTotals);

  const handleOperating = useCallback(
    (next: OperatingTotals) => {
      setOperating((prev) => (sameOperating(prev, next) ? prev : next));
      onOperating?.(next);
    },
    [onOperating],
  );

  const base = Math.max(0, raw);

  return (
    <div className={className ?? 'mt-8'}>
      <CostTableStyles />

      <OperatingCostsTable
        base={base}
        baseUnavailable={baseUnavailable}
        pieces={Math.max(0, pieces || 0)}
        onTotals={handleOperating}
        onDetails={onOperatingDetails}
        initialRows={initialRows}
        headerActions={headerActions}
        guide={guide}
      />
    </div>
  );
}

export default memo(CostIntelligenceSection);
