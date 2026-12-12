import { afterEach, beforeEach, expect, it, vi } from 'vite-plus/test';
import { createPinia, setActivePinia } from 'pinia';
import { fetchProfile } from '@/service/api/auth';
import { useAuthStore } from '@/store/modules/auth';

vi.mock('@/service/api/auth', () => ({ fetchProfile: vi.fn() }));
vi.mock('@/locales', () => ({ $t: (key: string) => key }));
vi.mock('@/utils/storage', () => ({ localStg: { remove: vi.fn() } }));
vi.mock('@/router', () => ({ router: {} }));
vi.mock('@/hooks/common/router', () => ({ useRouterPush: () => ({}) }));
vi.mock('@/store/modules/tab', () => ({ useTabStore: () => ({ $reset: vi.fn() }) }));
vi.mock('@/store/modules/route', () => ({ useRouteStore: () => ({ resetStore: vi.fn() }) }));
vi.mock('@/store/modules/auth/shared', () => ({
  AUTH_STORAGE_KEY: 'test',
  updateSession: (update: (value: Api.Auth.Session) => Api.Auth.Session) => update(session)
}));

const session: Api.Auth.Session = {
  sessionId: 'first',
  accessToken: 'a',
  refreshToken: 'r',
  tokenType: 'Bearer',
  expiresIn: 900,
  mustChangePassword: false
};
const profile: Api.Auth.Profile = {
  id: '2',
  username: 'user',
  nickname: 'User',
  roleIds: ['2'],
  permissions: ['sys:user:list'],
  menus: [],
  mustChangePassword: false
};

beforeEach(() => {
  vi.stubGlobal('window', new EventTarget());
  setActivePinia(createPinia());
  vi.mocked(fetchProfile).mockResolvedValue({ data: profile, error: null });
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

it('合并并发刷新，短时复用本人信息，重新聚焦或显式失效后重新读取', async () => {
  const auth = useAuthStore();
  auth.syncSession(session);
  await Promise.all([auth.ensureProfile(), auth.ensureProfile()]);
  await auth.ensureProfile();
  expect(fetchProfile).toHaveBeenCalledTimes(1);
  window.dispatchEvent(new Event('focus'));
  await auth.ensureProfile();
  expect(fetchProfile).toHaveBeenCalledTimes(2);
  auth.invalidateProfile();
  vi.mocked(fetchProfile).mockResolvedValueOnce({ data: null, error: { status: 503 } });
  expect(await auth.ensureProfile()).toBe(false);
  expect(await auth.ensureProfile()).toBe(true);
  expect(fetchProfile).toHaveBeenCalledTimes(4);
});

it('过期后重新获取权限，切换会话时清空旧用户信息', async () => {
  const now = vi.spyOn(Date, 'now').mockReturnValue(1000);
  const auth = useAuthStore();
  auth.syncSession(session);
  await auth.ensureProfile();
  now.mockReturnValue(16000);
  vi.mocked(fetchProfile).mockResolvedValueOnce({ data: { ...profile, permissions: [] }, error: null });
  await auth.ensureProfile();
  expect(auth.userInfo.buttons).toEqual([]);
  auth.syncSession({ ...session, sessionId: 'second' });
  expect(auth.profile).toBeNull();
});
