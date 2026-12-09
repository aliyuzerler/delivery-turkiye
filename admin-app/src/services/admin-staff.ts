import { adminGet, adminPatch, adminPost } from '@/services/admin-api';

/** #216: every permission the staff tools know; a staff member holds permissions, never a role name. */
export const STAFF_PERMISSIONS = [
  'support.read',
  'support.act',
  'ops.read',
  'ops.act',
  'finance.read',
  'finance.act',
  'onboarding.review',
  'users.manage',
  'staff.manage',
  'audit.read',
] as const;

export type StaffPermission = (typeof STAFF_PERMISSIONS)[number];

/** The role templates the backend offers (#216): a UI convenience, plain permission sets. */
export type StaffRoleTemplates = Record<'support' | 'operations' | 'finance' | 'onboarding' | 'superAdmin', StaffPermission[]>;

/** One staff account (#216): never hashes, tokens or lockout counters. */
export type StaffMember = {
  id: string;
  email: string;
  status: 'ACTIVE' | 'SUSPENDED';
  permissions: StaffPermission[];
  lastLoginAt: string | null;
  createdAt: string;
};

/** One invitation still waiting (#216, Faz 3.5): not accepted, not expired. */
export type PendingInvitation = {
  id: string;
  email: string;
  permissions: StaffPermission[];
  invitedBy: string;
  createdAt: string;
  expiresAt: string;
};

/** The invite response (#216, Faz 3.5): the link is also in the email; copyable in the panel. */
export type StaffInvitation = {
  id: string;
  email: string;
  permissions: StaffPermission[];
  expiresAt: string;
  invitationLink: string;
};

export function listStaff(): Promise<StaffMember[]> {
  return adminGet('/api/admin/auth/staff');
}

export function listRoleTemplates(): Promise<StaffRoleTemplates> {
  return adminGet('/api/admin/auth/staff/role-templates');
}

export function listStaffInvitations(): Promise<{ items: PendingInvitation[] }> {
  return adminGet('/api/admin/auth/staff/invitations');
}

export function inviteStaff(
  email: string,
  permissions: StaffPermission[],
  reason: string,
): Promise<StaffInvitation> {
  return adminPost('/api/admin/auth/staff/invitations', { email, permissions, reason });
}

export function setStaffPermissions(id: string, permissions: StaffPermission[], reason: string): Promise<StaffMember> {
  return adminPatch(`/api/admin/auth/staff/${id}/permissions`, { permissions, reason });
}

export function disableStaff(id: string, reason: string): Promise<StaffMember> {
  return adminPost(`/api/admin/auth/staff/${id}/disable`, { reason });
}

export function enableStaff(id: string, reason: string): Promise<StaffMember> {
  return adminPost(`/api/admin/auth/staff/${id}/enable`, { reason });
}
