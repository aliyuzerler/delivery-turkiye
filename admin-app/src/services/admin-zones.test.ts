import { afterEach, describe, expect, it, vi } from 'vitest';

import { createZone, deleteZone, getRestaurantZones, getZones, setRestaurantZones, updateZone } from './admin-zones';
import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from '@/services/api';

vi.mock('@/services/api', () => ({
  apiGet: vi.fn().mockResolvedValue(undefined),
  apiPost: vi.fn().mockResolvedValue(undefined),
  apiPatch: vi.fn().mockResolvedValue(undefined),
  apiPut: vi.fn().mockResolvedValue(undefined),
  apiDelete: vi.fn().mockResolvedValue(undefined),
}));

/** Faz 5.1: the zone client — admin reads and audited mutations on the /api/admin/zones space. */
describe('zones client', () => {
  afterEach(() => vi.clearAllMocks());

  it('lists the zones', async () => {
    await getZones();
    expect(apiGet).toHaveBeenCalledWith('/api/admin/zones', true);
  });

  it('creates a zone with the audit reason in the body', async () => {
    await createZone({ name: 'Kadıköy', latitude: 41.0082, longitude: 28.9784, radiusKm: 3, deliveryFee: 29.9, reason: 'İlk bölge' });
    expect(apiPost).toHaveBeenCalledWith(
      '/api/admin/zones',
      { name: 'Kadıköy', latitude: 41.0082, longitude: 28.9784, radiusKm: 3, deliveryFee: 29.9, reason: 'İlk bölge' },
      true,
    );
  });

  it('updates a zone and deletes it with the reason in the DELETE body', async () => {
    await updateZone('z-1', { name: 'Kadıköy ve çevresi', reason: 'İsim netleştirme' });
    expect(apiPatch).toHaveBeenCalledWith('/api/admin/zones/z-1', { name: 'Kadıköy ve çevresi', reason: 'İsim netleştirme' }, true);
    await deleteZone('z-1', 'Alan değişti');
    expect(apiDelete).toHaveBeenCalledWith('/api/admin/zones/z-1', true, { reason: 'Alan değişti' });
  });

  it('reads and replaces a restaurant’s zone assignments; an empty list means the radius rule', async () => {
    await getRestaurantZones('r-1');
    expect(apiGet).toHaveBeenCalledWith('/api/admin/restaurants/r-1/zones', true);
    await setRestaurantZones('r-1', ['z-1', 'z-2'], 'Bölge genişletmesi');
    expect(apiPut).toHaveBeenCalledWith('/api/admin/restaurants/r-1/zones', { zoneIds: ['z-1', 'z-2'], reason: 'Bölge genişletmesi' }, true);
    await setRestaurantZones('r-1', [], 'Yarıçapa dönüş');
    expect(apiPut).toHaveBeenCalledWith('/api/admin/restaurants/r-1/zones', { zoneIds: [], reason: 'Yarıçapa dönüş' }, true);
  });
});
