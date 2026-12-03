import { PaginationParams } from './common';

export type UserRole = 'USER' | 'ADMIN' | 'MODERATOR';

export type UserStatus = 'ACTIVE' | 'DISABLED' | 'BANNED';

export interface User {
  user_id: number;
  id?: number;
  role: UserRole;
  email: string;
  username: string;
  display_name?: string;
  avatar_url?: string | null;
  status: UserStatus;
  created_at: string | null;
}

export interface UpdateUserRequest {
  display_name?: string;
  username?: string;
  email?: string;
  avatar_url?: string | null;
}

export interface ChangeUserRoleRequest {
  role: UserRole;
}

export interface ChangeUserStatusRequest {
  status: UserStatus;
}

export interface ListUsersParams extends PaginationParams {
  role?: UserRole;
  status?: UserStatus;
}
