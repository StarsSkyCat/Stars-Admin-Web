declare namespace Api.Auth {
  interface LoginInput {
    username: string;
    password: string;
    captchaUuid?: string;
    captchaCode?: string;
  }

  interface Captcha {
    enabled: boolean;
    uuid: string;
    image: string;
    expiresIn: number;
  }

  interface LoginToken {
    accessToken: string;
    refreshToken: string;
    tokenType: 'Bearer';
    expiresIn: number;
    mustChangePassword: boolean;
  }

  interface Session extends LoginToken {
    sessionId: string;
  }

  interface Menu {
    id: string;
    name: string;
    type: 1 | 2;
    path: string | null;
    component: string | null;
    icon: string | null;
    sort: number;
    visible: boolean;
    children: Menu[];
  }

  interface Profile {
    id: string;
    username: string;
    nickname: string;
    roleIds: string[];
    permissions: string[];
    menus: Menu[];
    mustChangePassword: boolean;
  }

  interface PasswordInput {
    oldPassword: string;
    newPassword: string;
  }
}
