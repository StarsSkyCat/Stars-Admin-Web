import { request } from '../request';

export function createResourceApi<T extends Api.Common.RecordData = Api.Common.RecordData>(path: string) {
  return {
    list: (params: Api.Common.PageQuery, signal?: AbortSignal) =>
      request<Api.Common.Page<T>>({ url: path, params, signal }),
    detail: (id: string) => request<T>({ url: `${path}/${id}` }),
    create: (data: Api.Common.Input) => request<T>({ url: path, method: 'post', data }),
    update: (id: string, data: Api.Common.Input) => request<T>({ url: `${path}/${id}`, method: 'put', data }),
    remove: (ids: string[]) => request({ url: `${path}/${ids.join(',')}`, method: 'delete' })
  };
}

export function fetchPage<T extends Api.Common.RecordData = Api.Common.RecordData>(
  path: string,
  params: Api.Common.PageQuery,
  signal?: AbortSignal
) {
  return request<Api.Common.Page<T>>({ url: path, params, signal });
}

export async function downloadApiFile(
  url: string,
  filename: string,
  method: 'post' | 'get' = 'get',
  params?: Api.Common.PageQuery
) {
  const { data } = await request<unknown, 'blob'>({ url, method, params, responseType: 'blob', timeout: 45_000 });
  if (!data) return false;
  const link = document.createElement('a');
  const objectUrl = URL.createObjectURL(data);
  try {
    link.href = objectUrl;
    link.download = filename;
    document.body.append(link);
    link.click();
  } finally {
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }
  return true;
}

export function fileForm(file: File) {
  const data = new FormData();
  data.set('file', file);
  return data;
}
