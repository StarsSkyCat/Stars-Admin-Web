import { computed, nextTick, ref, shallowRef } from 'vue';
import type { RouteRecordRaw } from 'vue-router';
import { defineStore } from 'pinia';
import type { ElegantConstRoute, RouteKey } from '@elegant-router/types';
import { useBoolean } from '@sa/hooks';
import { router } from '@/router';
import { SetupStoreId } from '@/enum';
import { createStaticRoutes, getAuthVueRoutes } from '@/router/routes';
import { getProfileRoutes, isManagedRoutePath } from '@/router/routes/profile';
import { useAuthStore } from '../auth';
import { useTabStore } from '../tab';
import {
  filterRoutesByDev,
  getBreadcrumbsByRoute,
  getCacheRouteNames,
  getGlobalMenusByAuthRoutes,
  getSelectedMenuKeyPathByKey,
  sortRoutesByOrder,
  transformMenuToSearchMenus,
  updateLocaleOfGlobalMenus
} from './shared';

export const useRouteStore = defineStore(SetupStoreId.Route, () => {
  const authStore = useAuthStore();
  const tabStore = useTabStore();
  const { bool: isInitConstantRoute, setBool: setIsInitConstantRoute } = useBoolean();
  const routeHome = ref(import.meta.env.VITE_ROUTE_HOME);
  const constantRoutes = shallowRef<ElegantConstRoute[]>([]);
  const authRoutes = shallowRef<ElegantConstRoute[]>([]);
  let currentRefresh = '';
  let profileRoutesKey = '';

  function markRouteRefresh(location: string) {
    currentRefresh = location;
  }

  function isCurrentRouteRefresh(location: string) {
    const matches = currentRefresh === location;
    currentRefresh = '';
    return matches;
  }

  const removeRouteFns: (() => void)[] = [];

  /** Global menus */
  const menus = ref<App.Global.Menu[]>([]);
  const searchMenus = computed(() => transformMenuToSearchMenus(menus.value));

  /** Get global menus */
  function getGlobalMenus(routes: ElegantConstRoute[]) {
    menus.value = getGlobalMenusByAuthRoutes(routes);
  }

  /** Update global menus by locale */
  function updateGlobalMenusByLocale() {
    menus.value = updateLocaleOfGlobalMenus(menus.value);
  }

  /** Cache routes */
  const cacheRoutes = ref<RouteKey[]>([]);

  /**
   * Exclude cache routes
   *
   * for reset route cache
   */
  const excludeCacheRoutes = ref<RouteKey[]>([]);

  /**
   * Get cache routes
   *
   * @param routes Vue routes
   */
  function getCacheRoutes(routes: RouteRecordRaw[]) {
    cacheRoutes.value = getCacheRouteNames(routes);
  }

  /**
   * Reset route cache
   *
   * @default router.currentRoute.value.name current route name
   * @param routeKey
   */
  async function resetRouteCache(routeKey?: RouteKey) {
    const routeName = routeKey || (router.currentRoute.value.name as RouteKey);

    excludeCacheRoutes.value.push(routeName);

    await nextTick();

    excludeCacheRoutes.value = [];
  }

  /** Global breadcrumbs */
  const breadcrumbs = computed(() => getBreadcrumbsByRoute(router.currentRoute.value, menus.value));

  function resetStore() {
    useRouteStore().$reset();
    profileRoutesKey = '';
    currentRefresh = '';
    constantRoutes.value = [];
    authRoutes.value = [];
    resetVueRoutes();
    initConstantRoute();
  }

  function resetVueRoutes() {
    removeRouteFns.forEach(remove => remove());
    removeRouteFns.length = 0;
  }

  function initConstantRoute() {
    if (isInitConstantRoute.value) return;
    constantRoutes.value = createStaticRoutes().constantRoutes;
    handleConstantAndAuthRoutes();
    setIsInitConstantRoute(true);
  }

  function syncProfileRoutes() {
    if (!authStore.profile) return false;
    const eligible = getProfileRoutes(createStaticRoutes().authRoutes, authStore.profile);
    const nextKey = JSON.stringify(eligible);
    if (nextKey === profileRoutesKey) return false;
    profileRoutesKey = nextKey;
    authRoutes.value = eligible;
    handleConstantAndAuthRoutes();
    tabStore.retainRegisteredTabs();
    tabStore.initHomeTab();
    return true;
  }

  /** handle constant and auth routes */
  function handleConstantAndAuthRoutes() {
    const allRoutes = filterRoutesByDev([...constantRoutes.value, ...authRoutes.value]);

    const sortRoutes = sortRoutesByOrder(allRoutes);

    const vueRoutes = getAuthVueRoutes(sortRoutes);

    resetVueRoutes();

    addRoutesToVueRouter(vueRoutes);

    getGlobalMenus(sortRoutes);

    getCacheRoutes(vueRoutes);
  }

  /**
   * Add routes to vue router
   *
   * @param routes Vue routes
   */
  function addRoutesToVueRouter(routes: RouteRecordRaw[]) {
    routes.forEach(route => {
      const removeFn = router.addRoute(route);
      addRemoveRouteFn(removeFn);
    });
  }

  /**
   * Add remove route fn
   *
   * @param fn
   */
  function addRemoveRouteFn(fn: () => void) {
    removeRouteFns.push(fn);
  }

  function getIsAuthRouteExist(path: string) {
    return isManagedRoutePath(path);
  }

  /**
   * Get selected menu key path
   *
   * @param selectedKey Selected menu key
   */
  function getSelectedMenuKeyPath(selectedKey: string) {
    return getSelectedMenuKeyPathByKey(selectedKey, menus.value);
  }

  return {
    resetStore,
    routeHome,
    menus,
    searchMenus,
    updateGlobalMenusByLocale,
    cacheRoutes,
    excludeCacheRoutes,
    resetRouteCache,
    breadcrumbs,
    initConstantRoute,
    isInitConstantRoute,
    syncProfileRoutes,
    markRouteRefresh,
    isCurrentRouteRefresh,
    getIsAuthRouteExist,
    getSelectedMenuKeyPath
  };
});
