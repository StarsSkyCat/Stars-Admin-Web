export const API_PREFIX = '/api';

export function getServiceBaseURL(env: Env.ImportMeta, useProxy: boolean) {
  const baseURL = env.VITE_SERVICE_BASE_URL.replace(/\/+$/, '');
  if (useProxy || baseURL === API_PREFIX) return API_PREFIX;
  return baseURL.endsWith(API_PREFIX) ? baseURL : `${baseURL}${API_PREFIX}`;
}
