import { useAuthStore } from '@/store/modules/auth';

export function isValidPassword(value: string) {
  return [...value].length >= 12 && new TextEncoder().encode(value).length <= 72;
}

export function useAuth() {
  const authStore = useAuthStore();

  function hasAuth(codes: string | string[]) {
    if (!authStore.isLogin || authStore.mustChangePassword) {
      return false;
    }

    if (authStore.isAdmin) return true;

    if (typeof codes === 'string') {
      return authStore.userInfo.buttons.includes(codes);
    }

    return codes.some(code => authStore.userInfo.buttons.includes(code));
  }

  return {
    hasAuth
  };
}
