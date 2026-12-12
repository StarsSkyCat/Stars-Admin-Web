declare namespace Api.Job {
  interface Task extends Api.Common.RecordData {
    name: string;
    taskGroup: string | null;
    target: string;
    cron: string;
    params: string | null;
    misfirePolicy: number;
    concurrent: boolean;
    status: number;
    remark: string | null;
    updatedAt: string;
  }

  interface TaskLog extends Api.Common.RecordData {
    taskId: string;
    name: string;
    taskGroup: string | null;
    target: string;
    status: number;
    errorCode: string | null;
    costMs: number;
    startedAt: string;
  }
}
