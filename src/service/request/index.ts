import { REQUEST_ID_KEY, createFlatRequest } from '@sa/axios';
import type { CustomAxiosRequestConfig, MappedType, ResponseType } from '@sa/axios';
import { getServiceBaseURL } from '@/utils/service';
import { useAuthStore } from '@/store/modules/auth';
import { getSession } from '@/store/modules/auth/shared';
import { refreshSession, showRequestError } from './shared';
import type { ApiResult, StarsRequest } from './type';

const isHttpProxy = import.meta.env.DEV && import.meta.env.VITE_HTTP_PROXY === 'Y';

const rawRequest = createFlatRequest<App.Service.Response, unknown, Record<string, unknown>>(
  { baseURL: getServiceBaseURL(import.meta.env, isHttpProxy) },
  {
    onRequest: config => {
      config.headers.delete(REQUEST_ID_KEY);
      return config;
    },
    transform: response => response.data.data,
    isBackendSuccess: response => response.data?.code === 0
  }
);

async function readBusinessCode(body: unknown): Promise<number | undefined> {
  if (body instanceof Blob) {
    try {
      return await readBusinessCode(JSON.parse(await body.text()));
    } catch {
      return undefined;
    }
  }

  if (body && typeof body === 'object' && 'code' in body && typeof body.code === 'number') return body.code;
  return undefined;
}

async function send<T, R extends ResponseType>(
  config: CustomAxiosRequestConfig<R>,
  session?: Api.Auth.Session | null
): Promise<ApiResult<MappedType<R, T>>> {
  const result = await rawRequest<T, R>({
    ...config,
    signal: config.signal ?? new AbortController().signal,
    headers: {
      'Content-Type': config.data instanceof FormData ? undefined : 'application/json',
      ...config.headers,
      Authorization: session ? `Bearer ${session.accessToken}` : undefined
    }
  });

  const response = result.response;
  const contentType = response?.headers['content-type'];
  const isBinary =
    result.data instanceof Blob && !(typeof contentType === 'string' && contentType.includes('text/html'));
  if (!result.error && (config.responseType !== 'blob' || isBinary)) {
    return { data: result.data, error: null };
  }

  const canceled = result.error?.code === 'ERR_CANCELED';
  const requestId = response?.headers['x-request-id'];
  return {
    data: null,
    error: {
      code: await readBusinessCode(response?.data),
      status: response?.status,
      requestId: typeof requestId === 'string' ? requestId : undefined,
      network: !response && !canceled,
      canceled
    }
  };
}

function finish<T>(result: ApiResult<T>, notify: boolean) {
  if (notify && result.error) showRequestError(result.error);
  return result;
}

export const publicRequest: StarsRequest = async (config, notify = true) => finish(await send(config), notify);

export const request: StarsRequest = async <T = unknown, R extends ResponseType = 'json'>(
  config: CustomAxiosRequestConfig<R>,
  notify = true
): Promise<ApiResult<MappedType<R, T>>> => {
  const session = await getSession();
  if (!session) return finish<MappedType<R, T>>({ data: null, error: { code: 2000 } }, notify);

  const auth = useAuthStore();
  let sentSession = session;
  let result = await send<T, R>(config, sentSession);

  if (result.error?.status === 401 && result.error.code === 2001) {
    const renewed = await refreshSession(session);
    if (renewed) {
      if ((await getSession())?.sessionId !== session.sessionId) return { data: null, error: { canceled: true } };
      auth.syncSession(renewed);
      sentSession = renewed;
      result = await send<T, R>(config, sentSession);
    }
  }

  const current = await getSession();
  if (current?.sessionId !== session.sessionId) return { data: null, error: { canceled: true } };

  const code = result.error?.code;
  const changesAccess =
    /^(post|put|patch|delete)$/i.test(config.method ?? '') &&
    /^\/sys\/(menus|roles|users)(\/|$)/.test(config.url ?? '');
  if ((!result.error && changesAccess) || result.error?.status === 403 || code === 2004) {
    auth.invalidateProfile();
  }
  if ((code === 2000 || code === 2001 || code === 2007) && current.accessToken === sentSession.accessToken) {
    await auth.resetStore(true, sentSession);
  }
  if (code === 2008) await auth.requirePasswordChange(session.sessionId);
  return finish(result, notify);
};
