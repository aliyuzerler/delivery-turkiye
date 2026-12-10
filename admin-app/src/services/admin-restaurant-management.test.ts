import { afterEach, describe, expect, it, vi } from 'vitest';

import { getRestaurantStats } from './admin-orders';
import { setRestaurantCommissionRate, setRestaurantDeliveryRadius } from './admin-restaurants';
import { adminGet, adminPatch } from '@/services/admin-api';

vi.mock('@/services/admin-api', () => ({
  adminGet: vi.fn().mockResolvedValue(undefined),
  adminPatch: vi.fn().mockResolvedValue(undefined),
}));

/** Faz 3.3 / #307: restaurant management — the stats view and the radius lever. */
describe('restaurant management clients (#307)', () => {
  afterEach(() => vi.clearAllMocks());

  it('reads the 7-day stats', async () => {
    await getRestaurantStats('r1');
    expect(adminGet).toHaveBeenCalledWith('/api/admin/orders/restaurant-stats/r1');
  });

  it('sets the radius with a reason', async () => {
    await setRestaurantDeliveryRadius('r1', 4.5, 'daraltıldı');
    expect(adminPatch).toHaveBeenCalledWith('/api/admin/restaurants/r1/delivery-radius', {
      deliveryRadiusKm: 4.5,
      reason: 'daraltıldı',
    });
  });

  it('clears the radius with null', async () => {
    await setRestaurantDeliveryRadius('r1', null, 'varsayılana dön');
    expect(adminPatch).toHaveBeenCalledWith('/api/admin/restaurants/r1/delivery-radius', {
      deliveryRadiusKm: null,
      reason: 'varsayılana dön',
    });
  });
});

/** Faz 5.4: the commission-rate client mirrors the radius one — body carries the value and the reason. */
describe('setRestaurantCommissionRate', () => {
  it('sets the rate as a fraction', async () => {
    await setRestaurantCommissionRate('r1', 0.12, 'sözleşme yenilemesi');
    expect(adminPatch).toHaveBeenCalledWith('/api/admin/restaurants/r1/commission-rate', { commissionRate: 0.12, reason: 'sözleşme yenilemesi' });
  });

  it('clears the rate back to the platform default with null', async () => {
    await setRestaurantCommissionRate('r1', null, 'varsayılana dön');
    expect(adminPatch).toHaveBeenCalledWith('/api/admin/restaurants/r1/commission-rate', { commissionRate: null, reason: 'varsayılana dön' });
  });
});
