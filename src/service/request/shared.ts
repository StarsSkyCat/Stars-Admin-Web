import { fetchRefreshToken } from '@/service/api/auth';
import { $t } from '@/locales';
import { AUTH_STORAGE_KEY, getSession, updateSession } from '@/store/modules/auth/shared';
import type { ApiFailure } from './type';

const errorKeys = {
  1000: 'invalid',
  1001: 'notFound',
  1002: 'duplicate',
  1003: 'conflict',
  1004: 'rateLimited',
  1005: 'forbidden',
  1006: 'method',
  1500: 'server',
  1501: 'unavailable',
  2000: 'session',
  2001: 'session',
  2002: 'credentials',
  2003: 'locked',
  2004: 'forbidden',
  2005: 'captcha',
  2006: 'disabled',
  2007: 'session',
  2008: 'passwordChange'
} as const;

let pendingRefresh: { sessionId: string; promise: Promise<Api.Auth.Session | null> } | null = null;

export async function refreshSession(previous: Api.Auth.Session) {
  if (pendingRefresh?.sessionId === previous.sessionId) return pendingRefresh.promise;

  const locks = navigator.locks;
  if (!locks) return null;

  const promise = locks
    .request(AUTH_STORAGE_KEY, async () => {
      const current = await getSession();
      if (current?.sessionId !== previous.sessionId) return null;
      if (current.accessToken !== previous.accessToken) return current;

      const { data } = await fetchRefreshToken(current.refreshToken);
      const latest = await updateSession(active => {
        if (!data || active?.sessionId !== current.sessionId || active.refreshToken !== current.refreshToken) {
          return active;
        }
        return { ...data, sessionId: current.sessionId };
      });
      return latest?.sessionId === current.sessionId && latest.accessToken !== current.accessToken ? latest : null;
    })
    .catch(() => null);

  pendingRefresh = { sessionId: previous.sessionId, promise };
  try {
    return await promise;
  } finally {
    if (pendingRefresh?.promise === promise) pendingRefresh = null;
  }
}

export function getBusinessErrorLabel(code: number) {
  const key = errorKeys[code as keyof typeof errorKeys];
  return key ? $t(`stars.errors.${key}`) : null;
}

export function showRequestError(error: ApiFailure) {
  if (error.canceled) return;

  const code = error.code ?? error.status;
  const fallback = error.status === 401 ? 'session' : error.status === 403 ? 'forbidden' : 'unknown';
  const message =
    (code === undefined ? null : getBusinessErrorLabel(code)) ??
    $t(`stars.errors.${error.network ? 'network' : fallback}`);
  window.$message?.error(error.requestId ? `${message} (${error.requestId})` : message);
}
