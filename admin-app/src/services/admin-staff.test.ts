import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  STAFF_PERMISSIONS,
  disableStaff,
  enableStaff,
  inviteStaff,
  listStaff,
  listStaffInvitations,
  setStaffPermissions,
} from './admin-staff';
import { adminGet, adminPatch, adminPost } from '@/services/admin-api';

vi.mock('@/services/admin-api', () => ({
  adminGet: vi.fn().mockResolvedValue(undefined),
  adminPost: vi.fn().mockResolvedValue(undefined),
  adminPatch: vi.fn().mockResolvedValue(undefined),
}));

/** Faz 3.5 / #216: staff management — the list, the invitation flow, and the levers. */
describe('admin staff client', () => {
  afterEach(() => vi.clearAllMocks());

  it('knows all ten permissions', () => {
    expect(STAFF_PERMISSIONS).toHaveLength(10);
    expect(STAFF_PERMISSIONS).toContain('staff.manage');
  });

  it('lists staff and pending invitations', async () => {
    await listStaff();
    expect(adminGet).toHaveBeenCalledWith('/api/admin/auth/staff');
    await listStaffInvitations();
    expect(adminGet).toHaveBeenCalledWith('/api/admin/auth/staff/invitations');
  });

  it('invites with permissions and a reason', async () => {
    await inviteStaff('new.agent@example.com', ['support.read'], 'yeni destekçi');
    expect(adminPost).toHaveBeenCalledWith('/api/admin/auth/staff/invitations', {
      email: 'new.agent@example.com',
      permissions: ['support.read'],
      reason: 'yeni destekçi',
    });
  });

  it('replaces permissions with a reason', async () => {
    await setStaffPermissions('u1', ['audit.read'], 'denetim günlüğü gerekli');
    expect(adminPatch).toHaveBeenCalledWith('/api/admin/auth/staff/u1/permissions', {
      permissions: ['audit.read'],
      reason: 'denetim günlüğü gerekli',
    });
  });

  it('disables and enables with a reason', async () => {
    await disableStaff('u1', 'ayrıldı');
    expect(adminPost).toHaveBeenCalledWith('/api/admin/auth/staff/u1/disable', { reason: 'ayrıldı' });
    await enableStaff('u1', 'geri döndü');
    expect(adminPost).toHaveBeenCalledWith('/api/admin/auth/staff/u1/enable', { reason: 'geri döndü' });
  });
});
