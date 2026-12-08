import { adminGet, type AdminQuery, type Paginated, toQueryString } from '@/services/admin-api';

/** One person in the staff directory (delivery-plus #214): profile and account, personal data masked. */
export type StaffUserView = {
  id: string;
  fullName: string | null;
  email: string;
  phone: string | null;
  phoneVerified: boolean;
  avatarUrl: string | null;
  role: 'CUSTOMER' | 'RESTAURANT_OWNER' | 'DRIVER' | 'ADMIN' | 'SYSTEM' | null;
  status: 'ACTIVE' | 'SUSPENDED' | null;
  emailVerified: boolean;
  suspendedAt: string | null;
  suspendedReason: string | null;
  lastLoginAt: string | null;
  createdAt: string;
};

export type UserListQuery = AdminQuery & {
  role?: NonNullable<StaffUserView['role']>;
  status?: 'ACTIVE' | 'SUSPENDED';
  q?: string;
};

export function listUsers(query: UserListQuery = {}): Promise<Paginated<StaffUserView>> {
  return adminGet<Paginated<StaffUserView>>(`/api/admin/users${toQueryString(query)}`);
}
