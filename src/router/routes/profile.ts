import type { ElegantConstRoute } from '@elegant-router/types';
import locales from '@/locales/locale';

export interface PageRouteOptions {
  aliases?: string[];
  permissions?: string[];
}

const pageOptions = import.meta.glob<PageRouteOptions>('/src/views/**/route.ts', { import: 'default', eager: true });
const defaultTitles: Partial<Record<string, string>> = locales['zh-CN'].route;

export function getPageRouteOptions(name: string) {
  return pageOptions[`/src/views/${name.replaceAll('_', '/')}/route.ts`];
}

function normalizeMenuPath(path: string) {
  return `/${path
    .trim()
    .replace(/^\/+|\/+$/g, '')
    .toLowerCase()}`;
}

function getMenuI18nKey(route: ElegantConstRoute, menuName?: string) {
  const defaultTitle = Object.hasOwn(defaultTitles, route.name) && defaultTitles[route.name];
  return defaultTitle && (menuName === undefined || menuName === defaultTitle) ? route.meta?.i18nKey : null;
}

interface MenuEntry {
  node: Api.Auth.Menu;
  visible: boolean;
  sequence: number;
}

function indexMenus(nodes: Api.Auth.Menu[]) {
  const directories = new Map<string, MenuEntry>();
  const pages = new Map<string, MenuEntry>();
  let sequence = 0;

  function visit(group: Api.Auth.Menu[], parentVisible: boolean) {
    for (const node of group) {
      const entry = { node, visible: parentVisible && node.visible, sequence: sequence++ };
      const entries = node.type === 1 ? directories : pages;
      for (const path of [node.path, node.component]) {
        if (!path?.trim()) continue;
        const key = normalizeMenuPath(path);
        if (!entries.has(key)) entries.set(key, entry);
      }
      visit(node.children ?? [], entry.visible);
    }
  }

  visit(nodes, true);
  return { directories, pages };
}

export function getProfileRoutes(routes: ElegantConstRoute[], profile: Api.Auth.Profile): ElegantConstRoute[] {
  const { directories, pages } = indexMenus(profile.menus);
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
      const group = directories.get(normalizeMenuPath(route.path));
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
            i18nKey: getMenuI18nKey(route, group?.node.name),
            hideInMenu: !children.some(child => !child.meta?.hideInMenu),
            icon: group?.node.icon || route.meta?.icon,
            order: group?.node.sort ?? firstChild.meta?.order,
            menuSequence: group?.sequence ?? firstChild.meta?.menuSequence
          }
        }
      ];
    }

    const options = getPageRouteOptions(route.name);
    if (!admin && !options?.permissions?.some(code => permissions.has(code))) return [];
    const paths = [route.path, ...(options?.aliases ?? [])];
    const menu = paths
      .map(normalizeMenuPath)
      .map(path => pages.get(path) ?? pages.get(`${path}/index`))
      .find(Boolean);
    if (!menu) return [];
    const { node } = menu;
    return [
      {
        ...route,
        meta: {
          ...route.meta,
          title: node.name,
          i18nKey: getMenuI18nKey(route, node.name),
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
