declare namespace Api.System {
  /** 1 means enabled or visible, 2 means disabled or hidden */
  type State = 1 | 2;

  interface User extends Api.Common.RecordData {
    username: string;
    nickname: string;
    email: string | null;
    phone: string | null;
    avatar: string | null;
    gender: number;
    deptId: string | null;
    status: number;
    remark: string | null;
    createdAt: string;
    updatedAt: string;
    roleIds?: string[];
    postIds?: string[];
  }

  interface Role extends Api.Common.RecordData {
    name: string;
    code: string;
    dataScope: number;
    status: number;
    sort: number;
    remark: string | null;
    createdAt: string;
    menuIds?: string[];
    deptIds?: string[];
  }

  interface Department extends Api.Common.RecordData {
    parentId: string;
    name: string;
    leader: string | null;
    phone: string | null;
    sort: number;
    status: number;
    remark: string | null;
    children: Department[];
  }

  interface Post extends Api.Common.RecordData {
    name: string;
    code: string;
    sort: number;
    status: number;
    remark: string | null;
    createdAt: string;
  }

  interface DictType extends Api.Common.RecordData {
    name: string;
    type: string;
    status: number;
    remark: string | null;
  }

  interface DictItem extends Api.Common.RecordData {
    dictType: string;
    label: string;
    value: string;
    tag: string | null;
    isDefault: boolean;
    sort: number;
    status: number;
    remark: string | null;
  }

  interface Config extends Api.Common.RecordData {
    name: string;
    key: string;
    value: string;
    isSystem: boolean;
    remark: string | null;
    updatedAt: string;
  }

  interface File extends Api.Common.RecordData {
    originalName: string;
    size: number;
    mime: string;
    downloadUrl: string;
    createdAt: string;
  }

  interface LoginLog extends Api.Common.RecordData {
    username: string;
    ip: string;
    status: number;
    resultCode: number;
    msg: string | null;
    loginAt: string;
  }

  interface OperationLog extends Api.Common.RecordData {
    username: string;
    module: string;
    method: string;
    url: string;
    status: number;
    traceId: string | null;
    costMs: number;
    operAt: string;
  }

  interface OnlineSession extends Api.Common.RecordData {
    sid: string;
    userId: string;
    username: string;
    ip: string;
    browser: string;
    loginAt: string;
    lastSeenAt: string;
  }
}
