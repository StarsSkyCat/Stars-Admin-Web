import { publicRequest, request } from '../request';

const AUTH_PATH = '/sys/auth';

export const fetchCaptcha = () => publicRequest<Api.Auth.Captcha>({ url: `${AUTH_PATH}/captcha` });

export const fetchLogin = (data: Api.Auth.LoginInput) =>
  publicRequest<Api.Auth.LoginToken>({ url: `${AUTH_PATH}/login`, method: 'post', data });

export const fetchRefreshToken = (refreshToken: string) =>
  publicRequest<Api.Auth.LoginToken>({ url: `${AUTH_PATH}/refresh`, method: 'post', data: { refreshToken } }, false);

export const fetchProfile = () => request<Api.Auth.Profile>({ url: `${AUTH_PATH}/profile` });

export const fetchLogout = () => request<unknown>({ url: `${AUTH_PATH}/logout`, method: 'post' });

export const fetchChangePassword = (data: Api.Auth.PasswordInput) =>
  request<unknown>({ url: `${AUTH_PATH}/password`, method: 'put', data });
