import type { SelectOption } from 'naive-ui';
import type { ApiResult } from '@/service/request/type';

export type Row = Api.Common.RecordData;
export type Input = Api.Common.Input;
export type Query = Api.Common.PageQuery;
export type Result = ApiResult<unknown>;
export type FieldValue = string | number | boolean | (string | number)[] | null;
export type FieldName = keyof App.I18n.Schema['stars']['fields'];
export type ActionName = keyof App.I18n.Schema['stars']['actions'];
export type OptionName = keyof App.I18n.Schema['stars']['options'];

export type FieldOption = SelectOption;

export interface Field {
  key: FieldName;
  kind?: 'text' | 'password' | 'number' | 'boolean' | 'select' | 'multi' | 'textarea' | 'json';
  required?: boolean;
  nullable?: boolean;
  default?: FieldValue;
  disabled?: (row: Row | null) => boolean;
  visible?: (values: Record<string, FieldValue>) => boolean;
  options?: () => FieldOption[];
  loadOptions?: () => Promise<FieldOption[] | null>;
}

export interface ResourceAction {
  label: ActionName;
  permission: string;
  fields?: Field[];
  confirm?: boolean;
  primary?: boolean;
  loadDetail?: boolean;
  when?: (row: Row) => boolean;
  run: (row: Row, input: Input) => Promise<Result | boolean>;
  result?: (data: unknown) => string | null;
}

export interface ResourcePanelConfig {
  title: App.I18n.I18nKey;
  permission: string;
  list: (query: Query, signal?: AbortSignal) => Promise<ApiResult<Api.Common.Page<Row>>>;
  tree?: (signal?: AbortSignal) => Promise<ApiResult<Row[]>>;
  detail?: (id: string) => Promise<ApiResult<Row>>;
  create?: (input: Input) => Promise<Result>;
  update?: (id: string, input: Input) => Promise<Result>;
  remove?: (ids: string[]) => Promise<Result>;
  locked?: (row: Row, action: 'edit' | 'remove') => boolean;
  columns: FieldName[];
  fields?: Field[];
  createFields?: Field[];
  filters?: Field[];
  actions?: ResourceAction[];
  idKey?: string;
  initialQuery?: Query;
  toForm?: (row: Row) => Input;
  toInput?: (input: Input) => Input;
}
