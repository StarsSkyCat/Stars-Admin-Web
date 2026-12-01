import { request } from '../request';
import { createResourceApi, downloadApiFile } from './resource';

const TABLES = '/gen/tables';
const { list, detail, update, remove } = createResourceApi(TABLES);

export const generatorApi = {
  list,
  detail,
  update,
  remove,
  tables: () => request<{ name: string; comment: string }[]>({ url: `${TABLES}/db` }),
  import: (tables: string[]) => request({ url: `${TABLES}/import`, method: 'post', data: { tables } }),
  sync: (id: string) => request({ url: `${TABLES}/${id}/sync`, method: 'post' }),
  preview: (id: string) => request<{ path: string; content: string }[]>({ url: `${TABLES}/${id}/preview` }),
  generate: (id: string) => downloadApiFile(`${TABLES}/${id}/generate`, 'generated-code.zip', 'post')
};
