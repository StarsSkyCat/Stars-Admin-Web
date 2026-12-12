import { computed, shallowRef } from 'vue';
import { defineStore } from 'pinia';
import { nanoid } from '@sa/utils';
import { localStg } from '@/utils/storage';
import { fetchChangePassword, fetchLogin, fetchLogout, fetchProfile } from '@/service/api/auth';
import { $t } from '@/locales';
import { useRouterPush } from '@/hooks/common/router';
import { router } from '@/router';
import { SetupStoreId } from '@/enum';
import { useRouteStore } from '../route';
import { useTabStore } from '../tab';
import { AUTH_STORAGE_KEY, getSession, updateSession } from './shared';

// 仅用于导航时复用本人菜单，服务端仍逐次校验每个操作的权限。
const PROFILE_TTL_MS = 15_000;

export const useAuthStore = defineStore(SetupStoreId.Auth, () => {
  const { redirectFromLogin } = useRouterPush(false);
  const session = shallowRef<Api.Auth.Session | null>(null);
  const profile = shallowRef<Api.Auth.Profile | null>(null);
  const loginLoading = shallowRef(false);
  const isLogin = computed(() => Boolean(session.value));
  const isAdmin = computed(() => Boolean(profile.value?.roleIds.includes('1')));
  const mustChangePassword = computed(() =>
    Boolean(session.value?.mustChangePassword || profile.value?.mustChangePassword)
  );
  const userInfo = computed(() => ({
    userId: profile.value?.id ?? '',
    userName: profile.value?.nickname || profile.value?.username || '',
    roles: profile.value?.roleIds ?? [],
    buttons: profile.value?.permissions ?? []
  }));
  let loadingProfile: { sessionId: string; promise: Promise<boolean> } | null = null;

  let profileValidUntil = 0;

  function invalidateProfile() {
    profileValidUntil = 0;
  }

  function syncSession(updated: Api.Auth.Session | null) {
    if (updated?.accessToken !== session.value?.accessToken) invalidateProfile();
    if (session.value?.sessionId !== updated?.sessionId && session.value) clearIdentity();
    session.value = updated;
  }

  function clearIdentity() {
    invalidateProfile();
    profile.value = null;
    localStg.remove('globalTabs');
    useTabStore().$reset();
    useRouteStore().resetStore();
  }

  async function resetStore(redirect = true, expected = session.value, matchToken = true) {
    if (!expected) return;
    const current = await updateSession(active => {
      const sameSession = active?.sessionId === expected.sessionId;
      return sameSession && (!matchToken || active.accessToken === expected.accessToken) ? null : active;
    });
    if (current) return;
    syncSession(null);
    const route = router.currentRoute.value;
    if (redirect && (route.name !== 'login' || route.params.module === 'change-password')) {
      void router.replace({ name: 'login' });
    }
  }

  async function requirePasswordChange(sessionId = session.value?.sessionId) {
    if (!sessionId) return;
    const current = await updateSession(active =>
      active?.sessionId === sessionId && !active.mustChangePassword ? { ...active, mustChangePassword: true } : active
    );
    if (current?.sessionId !== sessionId) return;
    syncSession(current);
    const route = router.currentRoute.value;
    if (route.name !== 'login' || route.params.module !== 'change-password') {
      void router.replace({ name: 'login', params: { module: 'change-password' } });
    }
  }

  async function ensureProfile() {
    if (profile.value && Date.now() < profileValidUntil) return true;
    return refreshProfile();
  }

  async function refreshProfile(): Promise<boolean> {
    const current = session.value;
    if (!current) return false;
    if (loadingProfile?.sessionId === current.sessionId) return loadingProfile.promise;

    const promise = (async () => {
      const { data } = await fetchProfile();
      if (!data) return false;
      const latest = await updateSession(active =>
        active?.sessionId === current.sessionId && active.mustChangePassword !== data.mustChangePassword
          ? { ...active, mustChangePassword: data.mustChangePassword }
          : active
      );
      if (latest?.sessionId !== current.sessionId) return false;
      syncSession(latest);
      profile.value = data;
      profileValidUntil = Date.now() + PROFILE_TTL_MS;
      return true;
    })();

    loadingProfile = { sessionId: current.sessionId, promise };
    try {
      return await promise;
    } finally {
      if (loadingProfile?.promise === promise) loadingProfile = null;
    }
  }

  async function login(input: Api.Auth.LoginInput) {
    if (loginLoading.value) return false;
    loginLoading.value = true;
    try {
      const { data } = await fetchLogin(input);
      if (!data) return false;
      clearIdentity();
      const nextSession = { ...data, sessionId: nanoid() };
      await updateSession(() => nextSession);
      session.value = nextSession;

      if (!(await refreshProfile())) {
        const current = await getSession();
        if (current?.sessionId === nextSession.sessionId) await resetStore(false, current);
        return false;
      }

      if (mustChangePassword.value) {
        await requirePasswordChange();
      } else {
        await redirectFromLogin();
      }
      return true;
    } catch {
      window.$message?.error($t('stars.errors.unknown'));
      return false;
    } finally {
      loginLoading.value = false;
    }
  }

  async function logout() {
    const current = await getSession();
    if (!current) return;
    await fetchLogout();
    await resetStore(true, current, false);
  }

  async function changePassword(input: Api.Auth.PasswordInput) {
    const current = await getSession();
    const { error } = await fetchChangePassword(input);
    if (error) return false;
    const latest = await getSession();
    if (latest && latest.sessionId === current?.sessionId) {
      await resetStore(false, latest, false);
      await router.replace({ name: 'login', params: { module: 'pwd-login' } });
      window.$message?.success($t('stars.auth.passwordChanged'));
    }
    return true;
  }

  window.addEventListener('focus', invalidateProfile);
  window.addEventListener('storage', async event => {
    if (event.key !== AUTH_STORAGE_KEY && event.key !== null) return;
    const next = await getSession();
    const previous = session.value;
    if (!previous && next && router.currentRoute.value.matched.length === 0) return;
    const identityChanged = previous?.sessionId !== next?.sessionId;
    syncSession(next);
    if (identityChanged) {
      void router.replace({ name: next ? 'root' : 'login' });
    } else if (next?.mustChangePassword) {
      await requirePasswordChange(next.sessionId);
    }
  });

  return {
    profile,
    userInfo,
    isLogin,
    isAdmin,
    mustChangePassword,
    loginLoading,
    login,
    logout,
    changePassword,
    resetStore,
    ensureProfile,
    refreshProfile,
    invalidateProfile,
    requirePasswordChange,
    syncSession
  };
});
