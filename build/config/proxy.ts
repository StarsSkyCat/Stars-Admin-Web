import type { ProxyOptions } from 'vite';
import { API_PREFIX } from '../../src/utils/service';

export function createViteProxy(env: Env.ImportMeta, enable: boolean): Record<string, ProxyOptions> | undefined {
  if (!enable || env.VITE_HTTP_PROXY !== 'Y') return undefined;

  const target = env.VITE_SERVICE_BASE_URL;
  if (!/^https?:\/\//i.test(target)) return undefined;

  return {
    [API_PREFIX]: { target: new URL(target).origin, changeOrigin: true }
  };
}
