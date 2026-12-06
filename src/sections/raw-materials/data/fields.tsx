import { Hash, Package } from 'lucide-react';
import FieldIcon from '@/design/primitives/field/FieldIcon';
import type { FieldSchema } from '@/design/form/schema';

export const RAW_MATERIAL_PILOT_FIELD_NAMES = ['code', 'functionAr'] as const;

export type RawMaterialPilotFieldName = (typeof RAW_MATERIAL_PILOT_FIELD_NAMES)[number];

export interface RawMaterialPilotValues {
  code: string;
  functionAr: string;
}

/**
 * First data-driven slice of the raw-material form.
 * The two selected fields preserve their existing IDs, labels, hints,
 * placeholders, and controlled string values.
 */
export function createRawMaterialPilotFields(
  values: RawMaterialPilotValues,
  names: readonly RawMaterialPilotFieldName[] = RAW_MATERIAL_PILOT_FIELD_NAMES,
): readonly FieldSchema[] {
  const fields: Record<RawMaterialPilotFieldName, FieldSchema> = {
    code: {
      id: 'fld-rawmaterialform-2',
      name: 'code',
      control: 'text',
      label: (
        <>
          <FieldIcon><Hash size={15} /></FieldIcon>
          الكود (اختياري)
        </>
      ),
      hint: 'سيتم إنشاؤه تلقائياً',
      placeholder: 'سيتم إنشاؤه تلقائياً',
      value: values.code,
    },
    functionAr: {
      id: 'fld-rawmaterialform-7',
      name: 'functionAr',
      control: 'text',
      label: (
        <>
          <FieldIcon><Package size={15} /></FieldIcon>
          الوظيفة
        </>
      ),
      placeholder: 'مثال: مادة فعالة سطحياً للتنظيف والرغوة',
      value: values.functionAr,
    },
  };

  return names.map((name) => fields[name]);
}
