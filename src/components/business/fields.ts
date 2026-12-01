import { $t } from '@/locales';
import type { Field, FieldName, FieldOption, OptionName, Row } from './resource-types';

export function options(...entries: [string | number, OptionName][]) {
  return () => entries.map(([value, key]) => ({ value, label: $t(`stars.options.${key}`) }));
}

export function required(key: FieldName): Field {
  return { key, required: true };
}

export const remark: Field = { key: 'remark', kind: 'textarea', nullable: true };
export const sort: Field = { key: 'sort', kind: 'number', default: 0 };
export const status: Field = {
  key: 'status',
  kind: 'select',
  required: true,
  default: 1,
  options: options([1, 'enabled'], [2, 'disabled'])
};
export const statusFilter: Field = { ...status, required: false, default: null };

export function treeOptions(rows: Row[], depth = 0): FieldOption[] {
  return rows.flatMap(row => [
    { value: row.id, label: `${'　'.repeat(depth)}${String(row.name ?? row.id)}` },
    ...treeOptions(row.children ?? [], depth + 1)
  ]);
}

export function jsonOutput(data: unknown) {
  return JSON.stringify(data, null, 2);
}
