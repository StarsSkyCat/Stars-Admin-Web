import type { Router } from 'vue-router';
import { useAuthStore } from '@/store/modules/auth';
import { getSession } from '@/store/modules/auth/shared';
import { useRouteStore } from '@/store/modules/route';
import { isLocalAuthRoutePath } from '../routes';

export function createRouteGuard(router: Router) {
  router.beforeEach(async to => {
    const auth = useAuthStore();
    const routes = useRouteStore();
    const login = to.name === 'login';
    const passwordPage = login && to.params.module === 'change-password';

    if (!routes.isInitConstantRoute) {
      routes.initConstantRoute();
      return { path: to.path, query: to.query, hash: to.hash, replace: true };
    }

    const session = await getSession();
    auth.syncSession(session);
    if (!session) {
      if (passwordPage) return { name: 'login' };
      if (to.meta.constant && to.name !== 'not-found') return true;
      return { name: 'login', query: { redirect: to.fullPath } };
    }

    const alreadyChecked = routes.isCurrentRouteRefresh(to.fullPath);
    const shouldCheck = !auth.profile || ((!to.meta.constant || to.name === 'not-found') && !alreadyChecked);
    if (shouldCheck && !(await auth.refreshProfile())) {
      if (!(await getSession())) return { name: 'login' };
      return to.name === '500' ? true : { name: '500' };
    }

    if (auth.mustChangePassword) {
      return passwordPage ? true : { name: 'login', params: { module: 'change-password' } };
    }
    if (login) return { name: 'root' };

    if (routes.syncProfileRoutes()) {
      routes.markRouteRefresh(to.fullPath);
      return { path: to.path, query: to.query, hash: to.hash, replace: true };
    }

    if (to.name === 'not-found' && isLocalAuthRoutePath(to.path)) return { name: '403' };
    return true;
  });
}
