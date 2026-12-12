import { request } from '../request';
import { createResourceApi, fetchPage } from './resource';

const TASKS = '/job/tasks';
const LOGS = '/job/logs';

export const tasksApi = {
  ...createResourceApi<Api.Job.Task>(TASKS),
  status: (id: string, status: number) => request({ url: `${TASKS}/${id}/status`, method: 'put', data: { status } }),
  run: (id: string) => request<{ state: 'queued' | 'skipped' }>({ url: `${TASKS}/${id}/run`, method: 'post' }),
  next: (expr: string) => request<string[]>({ url: `${TASKS}/cron/next`, params: { expr } })
};

export const taskLogsApi = {
  list: (params: Api.Common.PageQuery, signal?: AbortSignal) => fetchPage<Api.Job.TaskLog>(LOGS, params, signal),
  clean: () => request({ url: `${LOGS}/clean`, method: 'delete' })
};
