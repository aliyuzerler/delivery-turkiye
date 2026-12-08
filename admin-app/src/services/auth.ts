import { apiPost } from '@/services/api';

export type UserRole = 'CUSTOMER' | 'RESTAURANT_OWNER' | 'DRIVER' | 'ADMIN' | 'SYSTEM';

export type LoginRequest = {
  email: string;
  password: string;
};

/** Login: a signed-in session (#34). `appId: 'admin'` records this app on the session. */
export type AuthResponse = {
  accessToken: string;
  /** Single use: exchanged for a new pair by `refreshSession` (api.ts). */
  refreshToken: string;
  userId: string;
  email: string;
  role: UserRole;
};

export const ADMIN_ROLE: UserRole = 'ADMIN';

export async function loginAdminAccount(payload: LoginRequest): Promise<AuthResponse> {
  return apiPost<AuthResponse>('/api/auth/login', { ...payload, appId: 'admin' }, false);
}
