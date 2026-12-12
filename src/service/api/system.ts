import { request } from '../request';
import { createResourceApi, downloadApiFile, fetchPage, fileForm } from './resource';

const USERS = '/sys/users';
const DEPARTMENTS = '/sys/depts';
const ROLES = '/sys/roles';
const MENUS = '/sys/menus';
const POSTS = '/sys/posts';
const DICTIONARY = '/sys/dict';
const CONFIGS = '/sys/configs';
const FILES = '/sys/files';
const AUDIT = '/sys/audit';

type PageQuery = Api.Common.PageQuery;

export const usersApi = {
  ...createResourceApi<Api.System.User>(USERS),
  status: (id: string, status: number) => request({ url: `${USERS}/${id}/status`, method: 'put', data: { status } }),
  password: (id: string, password: string) =>
    request({ url: `${USERS}/${id}/password`, method: 'put', data: { password } }),
  roles: (id: string, roleIds: string[]) => request({ url: `${USERS}/${id}/roles`, method: 'put', data: { roleIds } }),
  posts: (id: string, postIds: string[]) => request({ url: `${USERS}/${id}/posts`, method: 'put', data: { postIds } }),
  export: (params: PageQuery) => downloadApiFile(`${USERS}/export`, 'users.xlsx', 'post', params),
  import: (file: File) =>
    request<{ imported: number; errors: { row: number; code: string; message: string }[] }>({
      url: `${USERS}/import`,
      method: 'post',
      data: fileForm(file),
      timeout: 45_000
    })
};

function fetchTree<T extends Api.Common.RecordData = Api.Common.RecordData>(path: string, signal?: AbortSignal) {
  return request<T[]>({ url: path, signal });
}

export const departmentsApi = {
  ...createResourceApi<Api.System.Department>(DEPARTMENTS),
  tree: (signal?: AbortSignal) => fetchTree<Api.System.Department>(`${DEPARTMENTS}/tree`, signal),
  options: () => fetchTree<Api.System.Department>(`${DEPARTMENTS}/options`)
};

export const menusApi = {
  ...createResourceApi<Api.SystemMenu.View>(MENUS),
  tree: (signal?: AbortSignal) => request<Api.SystemMenu.View[]>({ url: `${MENUS}/tree`, signal }),
  options: () => request<Api.SystemMenu.View[]>({ url: `${MENUS}/options` })
};

export const postsApi = {
  ...createResourceApi<Api.System.Post>(POSTS),
  options: () => fetchTree<Api.System.Post>(`${POSTS}/options`)
};

export const rolesApi = {
  ...createResourceApi<Api.System.Role>(ROLES),
  status: (id: string, status: number) => request({ url: `${ROLES}/${id}/status`, method: 'put', data: { status } }),
  menus: (id: string, menuIds: string[]) => request({ url: `${ROLES}/${id}/menus`, method: 'put', data: { menuIds } }),
  scope: (id: string, data: { dataScope: number; deptIds: string[] }) =>
    request({ url: `${ROLES}/${id}/data-scope`, method: 'put', data })
};

export const dictionaryTypesApi = createResourceApi<Api.System.DictType>(`${DICTIONARY}/types`);
export const dictionaryItemsApi = createResourceApi<Api.System.DictItem>(`${DICTIONARY}/data`);
export const fetchDictionary = (type: string) =>
  fetchTree<Api.System.DictItem>(`${DICTIONARY}/data/type/${encodeURIComponent(type)}`);
export const refreshDictionaryCache = () => request({ url: `${DICTIONARY}/cache/refresh`, method: 'post' });
export const configsApi = {
  ...createResourceApi<Api.System.Config>(CONFIGS),
  byKey: (key: string) => request<Api.System.Config>({ url: `${CONFIGS}/key/${encodeURIComponent(key)}` }),
  refresh: () => request({ url: `${CONFIGS}/cache/refresh`, method: 'post' })
};

export const filesApi = {
  upload: (file: File) =>
    request<Api.System.File>({ url: `${FILES}/upload`, method: 'post', data: fileForm(file), timeout: 45_000 }),
  remove: (id: string) => request({ url: `${FILES}/${id}`, method: 'delete' }),
  download: (id: string, filename: string) => downloadApiFile(`${FILES}/${id}/download`, filename)
};

type AuditLogKind = 'login' | 'oper';
type AuditLogMap = { login: Api.System.LoginLog; oper: Api.System.OperationLog };

export function auditLogsApi<K extends AuditLogKind>(kind: K) {
  const endpoint = `${AUDIT}/${kind}-logs`;
  return {
    list: (params: PageQuery, signal?: AbortSignal) => fetchPage<AuditLogMap[K]>(endpoint, params, signal),
    clean: () => request({ url: `${endpoint}/clean`, method: 'delete' }),
    export: (params: PageQuery) => downloadApiFile(`${endpoint}/export`, `${kind}-logs.xlsx`, 'post', params)
  };
}

export const onlineApi = {
  list: (params: PageQuery, signal?: AbortSignal) =>
    fetchPage<Api.System.OnlineSession>(`${AUDIT}/online`, params, signal),
  logout: (userId: string) => request({ url: `${AUDIT}/online/${userId}`, method: 'delete' })
};
