import type { CustomAxiosRequestConfig, MappedType, ResponseType } from '@sa/axios';

export interface ApiFailure {
  code?: number;
  status?: number;
  requestId?: string;
  network?: boolean;
  canceled?: boolean;
}

export type ApiResult<T> = { data: T; error: null } | { data: null; error: ApiFailure };

export type StarsRequest = <T = unknown, R extends ResponseType = 'json'>(
  config: CustomAxiosRequestConfig<R>,
  notify?: boolean
) => Promise<ApiResult<MappedType<R, T>>>;
