'use client';

/**
 * Canonical form-control primitives. Implementations live in ./field/* (verbatim
 * originals); legacy `@/components/ui` paths are compatibility facades.
 */
export { default as Field } from './field/Field';
export { default as TextField } from './field/TextField';
export type { TextFieldProps } from './field/TextField';
export { default as FileField } from './field/FileField';
export { default as NumberField } from './field/NumberField';
export { default as MeasureField } from './field/MeasureField';
export { default as Select } from './field/Select';
export type { SelectOption } from './field/Select';
export { default as UnitSelect, unitOptionsFromSettings, unitFromSettings } from './field/UnitSelect';
export type { UnitSelectOption } from './field/UnitSelect';
export { default as DateTimePicker } from './field/DateTimePicker';
export type { DateTimePickerMode, DateTimePickerProps } from './field/DateTimePicker';
export { default as Textarea } from './field/Textarea';
export type { TextareaProps } from './field/Textarea';
export { default as ColorField, normalizeHexColor, isValidHexColor } from './field/ColorField';
export type { ColorFieldProps } from './field/ColorField';
export { default as ColorSwatches } from './field/ColorSwatches';
export type { ColorSwatchInput, ColorSwatchOption, ColorSwatchesProps } from './field/ColorSwatches';
export { default as ColorFamilies } from './field/ColorFamilies';
export type { ColorFamily, ColorFamiliesProps } from './field/ColorFamilies';
export { default as SearchField } from './field/SearchField';
export type { SearchFieldProps } from './field/SearchField';
export { Checkbox, Radio, Switch, FileInput, FileUpload, ColorInput, RangeInput } from './field/ChoiceFields';
export { default as ColorPickerField } from './field/ColorPickerField';
export { default as ImageUploadButton } from './field/ImageUploadButton';
export { default as FieldAddon } from './field/FieldAddon';
