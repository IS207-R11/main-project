import { User } from './users';

export interface SignInRequest {
  /** Email hoặc tên hiển thị */
  username: string;
  password: string;
}

export interface SignInResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user?: User;
}

export interface SignUpRequest {
  username: string;
  email: string;
  password: string;
}

export interface SignUpResponse {
  message: string;
  access_token?: string;
  refresh_token?: string;
  token_type?: string;
  user: User;
}

export interface SignOutRequest {
  refreshToken?: string;
}

export interface RefreshTokenRequest {
  refreshToken?: string;
}

export interface RefreshTokenResponse {
  access_token: string;
  /** Refresh token mới (xoay vòng); token cũ chỉ còn hiệu lực trong ân hạn ngắn. */
  refresh_token?: string;
  token_type: string;
}

export interface ChangePasswordRequest {
  oldPassword?: string;
  newPassword: string;
}
