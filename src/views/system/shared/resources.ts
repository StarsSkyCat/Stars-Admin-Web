import {
  configsApi,
  departmentsApi,
  dictionaryItemsApi,
  dictionaryTypesApi,
  postsApi,
  rolesApi,
  usersApi
} from '@/service/api/system';
import { $t } from '@/locales';
import { useAuth } from '@/hooks/business/auth';
import { options, remark, required, sort, status, statusFilter, treeOptions } from '@/components/business/fields';
import type { Field, ResourcePanelConfig, Row } from '@/components/business/resource-types';

const nullable = (...keys: Field['key'][]): Field[] => keys.map(key => ({ key, nullable: true }));
const isAdminRecord = (row: Row) => row.id === '1';
const nameStatus: Field[] = [{ key: 'name' }, statusFilter];

async function departmentOptions(root = false) {
  const { data } = await departmentsApi.options();
  if (!data) return null;
  return root ? [{ value: '0', label: $t('stars.options.root') }, ...treeOptions(data)] : treeOptions(data);
}

async function roleOptions() {
  const optionsList: ReturnType<typeof treeOptions> = [];
  let page = 1;
  let total = 0;
  do {
    const { data } = await rolesApi.list({ page, pageSize: 100 });
    if (!data) return null;
    optionsList.push(...treeOptions(data.list));
    total = data.total;
    page += 1;
  } while ((page - 1) * 100 < total);
  return optionsList;
}

const userFields: Field[] = [
  required('username'),
  required('nickname'),
  ...nullable('email', 'phone', 'avatar'),
  { key: 'gender', kind: 'select', default: 0, options: options([0, 'unknown'], [1, 'male'], [2, 'female']) },
  {
    key: 'deptId',
    kind: 'select',
    nullable: true,
    loadOptions: async () => (useAuth().hasAuth('sys:dept:list') ? departmentOptions() : [])
  },
  remark
];

export const usersConfig: ResourcePanelConfig = {
  ...usersApi,
  title: 'route.system_users',
  permission: 'sys:user',
  columns: ['username', 'nickname', 'email', 'phone', 'deptId', 'status', 'createdAt'],
  fields: userFields,
  createFields: [...userFields, { key: 'password', kind: 'password', required: true }],
  filters: [{ key: 'username' }, { key: 'nickname' }, { key: 'deptId' }, statusFilter],
  locked: (row, action) => action === 'remove' && isAdminRecord(row),
  actions: [
    {
      label: 'status',
      permission: 'sys:user:edit',
      when: row => !isAdminRecord(row),
      fields: [status],
      run: (row, data) => usersApi.status(row.id, Number(data.status))
    },
    {
      label: 'resetPassword',
      permission: 'sys:user:resetPwd',
      fields: [{ key: 'password', kind: 'password', required: true }],
      run: (row, data) => usersApi.password(row.id, String(data.password))
    },
    {
      label: 'roles',
      permission: 'sys:user:grant',
      loadDetail: true,
      when: row => !isAdminRecord(row) && useAuth().hasAuth('sys:user:get') && useAuth().hasAuth('sys:role:list'),
      fields: [{ key: 'roleIds', kind: 'multi', loadOptions: roleOptions }],
      run: (row, data) => usersApi.roles(row.id, data.roleIds as string[])
    },
    {
      label: 'posts',
      permission: 'sys:user:grant',
      loadDetail: true,
      when: () => useAuth().hasAuth('sys:user:get') && useAuth().hasAuth('sys:post:list'),
      fields: [
        {
          key: 'postIds',
          kind: 'multi',
          loadOptions: async () => {
            const { data } = await postsApi.options();
            return data ? treeOptions(data) : null;
          }
        }
      ],
      run: (row, data) => usersApi.posts(row.id, data.postIds as string[])
    }
  ]
};

export const departmentsConfig: ResourcePanelConfig = {
  ...departmentsApi,
  title: 'route.system_departments',
  permission: 'sys:dept',
  columns: ['name', 'leader', 'phone', 'parentId', 'sort', 'status'],
  filters: nameStatus,
  fields: [
    { key: 'parentId', kind: 'select', required: true, default: '0', loadOptions: () => departmentOptions(true) },
    required('name'),
    ...nullable('leader', 'phone'),
    sort,
    status,
    remark
  ]
};

export const rolesConfig: ResourcePanelConfig = {
  ...rolesApi,
  title: 'route.system_role',
  permission: 'sys:role',
  columns: ['name', 'code', 'dataScope', 'status', 'sort'],
  filters: [{ key: 'name' }, { key: 'code' }, statusFilter],
  fields: [
    required('name'),
    { ...required('code'), disabled: row => Boolean(row && isAdminRecord(row)) },
    sort,
    remark
  ],
  locked: (row, action) => action === 'remove' && isAdminRecord(row),
  actions: [
    {
      label: 'status',
      permission: 'sys:role:edit',
      when: row => !isAdminRecord(row),
      fields: [status],
      run: (row, data) => rolesApi.status(row.id, Number(data.status))
    }
  ]
};

export const postsConfig: ResourcePanelConfig = {
  ...postsApi,
  title: 'route.system_post',
  permission: 'sys:post',
  columns: ['name', 'code', 'status', 'sort', 'createdAt'],
  fields: [required('name'), required('code'), sort, status, remark]
};

export const configsConfig: ResourcePanelConfig = {
  ...configsApi,
  title: 'route.system_config',
  permission: 'sys:config',
  columns: ['name', 'key', 'value', 'isSystem', 'updatedAt'],
  fields: [
    required('name'),
    { ...required('key'), disabled: row => Boolean(row?.isSystem) },
    { key: 'value', kind: 'textarea', default: '' },
    remark
  ],
  locked: (row, action) => action === 'remove' && Boolean(row.isSystem)
};

export const dictionaryTypesConfig: ResourcePanelConfig = {
  ...dictionaryTypesApi,
  title: 'stars.pages.dictionaryTypes',
  permission: 'sys:dict',
  columns: ['name', 'type', 'status', 'remark'],
  fields: [required('name'), { ...required('type'), disabled: row => Boolean(row) }, status, remark]
};

export const dictionaryItemsConfig: ResourcePanelConfig = {
  ...dictionaryItemsApi,
  title: 'stars.pages.dictionaryItems',
  permission: 'sys:dict',
  columns: ['dictType', 'label', 'value', 'status', 'isDefault', 'sort'],
  filters: [{ key: 'dictType' }],
  fields: [
    required('dictType'),
    required('label'),
    required('value'),
    ...nullable('tag'),
    { key: 'isDefault', kind: 'boolean' },
    sort,
    status,
    remark
  ]
};
