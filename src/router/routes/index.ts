import { START_LOCATION, createRouterMatcher } from 'vue-router';
import type { RouteRecordRaw } from 'vue-router';
import type { CustomRoute, ElegantConstRoute, ElegantRoute } from '@elegant-router/types';
import { layouts, views } from '../elegant/imports';
import { generatedRoutes } from '../elegant/routes';
import { transformElegantRoutesToVueRoutes } from '../elegant/transform';
import { getPageRouteOptions } from './profile';

/**
 * custom routes
 *
 * @link https://github.com/soybeanjs/elegant-router?tab=readme-ov-file#custom-route
 */
const customRoutes: CustomRoute[] = [];

/** 区分本地路由定义中的公共页面和需登录页面。 */
export function getLocalRoutes() {
  const constantRoutes: ElegantRoute[] = [];

  const authRoutes: ElegantRoute[] = [];

  [...customRoutes, ...generatedRoutes].forEach(item => {
    if (item.meta?.constant) {
      constantRoutes.push(item);
    } else {
      authRoutes.push(item);
    }
  });

  return {
    constantRoutes,
    authRoutes
  };
}

/**
 * Get auth vue routes
 *
 * @param routes Elegant routes
 */
export function getAuthVueRoutes(routes: ElegantConstRoute[]) {
  function applyAliases(route: RouteRecordRaw): RouteRecordRaw {
    const children = route.children?.map(applyAliases);
    if (children) return { ...route, children };
    const alias = getPageRouteOptions(String(route.name))?.aliases;
    return alias ? { ...route, alias } : route;
  }

  return transformElegantRoutesToVueRoutes(routes, layouts, views).map(applyAliases);
}

const localAuthMatcher = createRouterMatcher(getAuthVueRoutes(getLocalRoutes().authRoutes), {});

/** 本地页面存在但当前未注册时，路由守卫用此判断是否返回 403。 */
export function isLocalAuthRoutePath(path: string) {
  return localAuthMatcher.resolve({ path }, START_LOCATION).matched.length > 0;
}
