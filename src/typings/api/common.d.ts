declare namespace Api.Common {
  interface PageQuery {
    page?: number;
    pageSize?: number;
    orderBy?: string;
    [key: string]: string | number | boolean | undefined;
  }

  interface Page<T> {
    list: T[];
    total: number;
    page: number;
    pageSize: number;
  }

  interface RecordData {
    id: string;
    children?: RecordData[] | null;
    [key: string]: unknown;
  }

  type Input = Record<string, unknown>;
}
