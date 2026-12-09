import { afterEach, describe, expect, it, vi } from 'vitest';

import { getRestaurantMenu, setMenuItemAvailability } from './admin-menu';
import { adminGet, adminPatch } from '@/services/admin-api';

vi.mock('@/services/admin-api', () => ({
  adminGet: vi.fn().mockResolvedValue(undefined),
  adminPatch: vi.fn().mockResolvedValue(undefined),
}));

/** Faz 3.3 / #307: the admin menu browser — read + the availability lever. */
describe('admin menu client', () => {
  afterEach(() => vi.clearAllMocks());

  it('reads the staff menu', async () => {
    await getRestaurantMenu('r1');
    expect(adminGet).toHaveBeenCalledWith('/api/admin/menu/restaurants/r1/menu');
  });

  it('flips availability with the reason', async () => {
    await setMenuItemAvailability('i1', false, 'tükendi');
    expect(adminPatch).toHaveBeenCalledWith('/api/admin/menu/menu-items/i1/availability', { available: false, reason: 'tükendi' });
  });
});
