import type { ElegantConstRoute } from '@elegant-router/types';

interface ManagedPage {
  path: string;
  aliases?: string[];
  title: string;
  permissions?: string[];
}

const managedPages: Record<string, ManagedPage> = {
  system_users: { path: '/system/users', aliases: ['/system/user'], title: '用户管理', permissions: ['sys:user:list'] },
  system_departments: {
    path: '/system/departments',
    aliases: ['/system/dept'],
    title: '部门管理',
    permissions: ['sys:dept:list']
  },
  system_role: { path: '/system/role', title: '角色管理' },
  system_menu: { path: '/system/menu', title: '菜单管理' },
  system_post: { path: '/system/post', title: '岗位管理' },
  system_dict: { path: '/system/dict', title: '字典管理' },
  system_config: { path: '/system/config', title: '参数管理' },
  system_file: {
    path: '/system/file',
    title: '文件管理',
    permissions: ['sys:file:add', 'sys:file:get', 'sys:file:remove']
  },
  system_audit: { path: '/system/audit', title: '日志审计' },
  job_task: { path: '/job/task', title: '定时任务' },
  job_log: { path: '/job/log', title: '任务日志' },
  gen_table: { path: '/gen/table', title: '代码生成' }
};

const managedGroups = new Map([
  ['/system', '系统管理'],
  ['/job', '任务调度'],
  ['/gen', '开发工具']
]);

export function getManagedAliases(name: string) {
  return managedPages[name]?.aliases;
}

export function isManagedRoutePath(path: string) {
  const normalized = path.toLowerCase().replace(/\/+$/, '');
  return (
    managedGroups.has(normalized) ||
    Object.values(managedPages).some(page => page.path === normalized || page.aliases?.includes(normalized))
  );
}

interface MenuEntry {
  node: Api.Auth.Menu;
  visible: boolean;
  sequence: number;
}

function indexMenus(nodes: Api.Auth.Menu[]) {
  const entries = new Map<string, MenuEntry>();
  let sequence = 0;

  function visit(group: Api.Auth.Menu[], parentVisible: boolean) {
    for (const node of group) {
      const entry = { node, visible: parentVisible && node.visible, sequence: sequence++ };
      if (node.path && !entries.has(node.path)) entries.set(node.path, entry);
      if (node.component && !entries.has(node.component)) entries.set(node.component, entry);
      visit(node.children ?? [], entry.visible);
    }
  }

  visit(nodes, true);
  return entries;
}

export function getProfileRoutes(routes: ElegantConstRoute[], profile: Api.Auth.Profile): ElegantConstRoute[] {
  const entries = indexMenus(profile.menus);
  const admin = profile.roleIds.includes('1');
  const permissions = new Set(profile.permissions);

  function filter(route: ElegantConstRoute): ElegantConstRoute[] {
    if (route.name === 'home') {
      return [{ ...route, meta: { ...route.meta, title: 'home', order: Number.NEGATIVE_INFINITY } }];
    }
    if (route.name === 'profile') return [{ ...route, meta: { ...route.meta, title: 'profile', hideInMenu: true } }];

    if (route.children?.length) {
      const children = route.children.flatMap(filter);
      if (!children.length) return [];
      const group = entries.get(route.path);
      const customTitle = group?.node.name && group.node.name !== managedGroups.get(route.path);
      const firstChild = children.reduce((first, child) =>
        (child.meta?.menuSequence ?? Infinity) < (first.meta?.menuSequence ?? Infinity) ? child : first
      );
      return [
        {
          ...route,
          children,
          meta: {
            ...route.meta,
            title: group?.node.name || String(route.name),
            i18nKey: customTitle ? null : route.meta?.i18nKey,
            hideInMenu: !children.some(child => !child.meta?.hideInMenu),
            icon: group?.node.icon || route.meta?.icon,
            order: group?.node.sort ?? firstChild.meta?.order,
            menuSequence: group?.sequence ?? firstChild.meta?.menuSequence
          }
        }
      ];
    }

    const page = managedPages[route.name];
    if (!page || (!admin && !page.permissions?.some(code => permissions.has(code)))) return [];
    const menu =
      entries.get(page.path) ??
      entries.get(`${page.path}/index`) ??
      page.aliases?.map(alias => entries.get(alias)).find(Boolean);
    if (menu?.node.type !== 2) return [];
    const { node } = menu;
    return [
      {
        ...route,
        meta: {
          ...route.meta,
          title: node.name,
          i18nKey: node.name === page.title ? route.meta?.i18nKey : null,
          icon: node.icon || route.meta?.icon,
          order: node.sort,
          menuSequence: menu.sequence,
          hideInMenu: !menu.visible
        }
      }
    ];
  }

  return routes.flatMap(filter);
}
