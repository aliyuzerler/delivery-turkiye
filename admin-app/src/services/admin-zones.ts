import { adminDelete, adminGet, adminPatch, adminPost, adminPut } from '@/services/admin-api';

/**
 * Faz 5.1: a staff-defined delivery zone — a circle (centre + radius) with its own delivery
 * fee in TRY. A restaurant assigned to at least one zone is visible only inside those
 * zones; the zone covering the customer's point prices the delivery fee at checkout.
 */
export type ZoneRow = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  /** Kilometre; 0.1–30. */
  radiusKm: number;
  /** TRY, ondalık metin olarak (ör. "29.90"). */
  deliveryFee: string;
  isActive: boolean;
  restaurantCount: number;
  createdAt: string;
};

/** The zone fields a create/update form sends; `reason` rides along for the audit log. */
export type ZoneDraft = {
  name: string;
  latitude: number;
  longitude: number;
  radiusKm: number;
  deliveryFee: number;
  reason: string;
};

export async function getZones(): Promise<ZoneRow[]> {
  return adminGet<ZoneRow[]>('/api/admin/zones');
}

export async function createZone(draft: ZoneDraft): Promise<ZoneRow> {
  return adminPost<ZoneRow>('/api/admin/zones', draft);
}

export async function updateZone(id: string, draft: Partial<ZoneDraft> & { reason: string; isActive?: boolean }): Promise<ZoneRow> {
  return adminPatch<ZoneRow>(`/api/admin/zones/${id}`, draft);
}

/** Refused (409) while restaurants are still assigned to the zone — move them first. */
export async function deleteZone(id: string, reason: string): Promise<void> {
  await adminDelete(`/api/admin/zones/${id}`, { reason });
}

/** The zones a restaurant serves, name-ordered. */
export async function getRestaurantZones(restaurantId: string): Promise<ZoneRow[]> {
  return adminGet<ZoneRow[]>(`/api/admin/restaurants/${restaurantId}/zones`);
}

/** Replace a restaurant's zone assignments wholesale; `[]` returns it to the radius rule. */
export async function setRestaurantZones(restaurantId: string, zoneIds: string[], reason: string): Promise<{ restaurantId: string; zoneIds: string[] }> {
  return adminPut<{ restaurantId: string; zoneIds: string[] }>(`/api/admin/restaurants/${restaurantId}/zones`, { zoneIds, reason });
}
