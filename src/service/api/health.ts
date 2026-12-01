import { publicRequest } from '../request';

type HealthPath = '/health' | '/health/live' | '/health/ready' | '/ping';

export function fetchHealth(path: HealthPath = '/health/ready', signal?: AbortSignal) {
  return publicRequest({ url: path, signal }, false);
}
