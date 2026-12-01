declare namespace Api.SystemMenu {
  type Kind = 1 | 2 | 3;
  type State = 1 | 2;

  interface Input extends Api.Common.Input {
    parentId: string;
    name: string;
    type: Kind;
    path: string | null;
    component: string | null;
    perm: string | null;
    icon: string | null;
    sort: number;
    visible: State;
    status: State;
    remark: string | null;
  }

  interface View extends Api.Common.RecordData, Input {
    children: View[];
  }
}
