import { afterEach, describe, expect, it, vi } from 'vitest';

import { getDriverDetail, getDriverDocumentUrl, listDrivers, listDriverQueue } from './admin-drivers';
import { adminGet, adminPost } from '@/services/admin-api';

vi.mock('@/services/admin-api', () => ({
  adminGet: vi.fn().mockResolvedValue(undefined),
  adminPost: vi.fn().mockResolvedValue(undefined),
  toQueryString: (query: Record<string, unknown>) =>
    Object.keys(query).length === 0
      ? ''
      : `?${Object.entries(query).map(([key, value]) => `${key}=${value}`).join('&')}`,
}));

/** Faz 3.6 / #323: the driver detail and the documents viewer's read-url call. */
describe('admin drivers client', () => {
  afterEach(() => vi.clearAllMocks());

  it('lists drivers and the review queue', async () => {
    await listDrivers({ status: 'AVAILABLE' });
    expect(adminGet).toHaveBeenCalledWith('/api/admin/drivers?status=AVAILABLE');
    await listDriverQueue({ page: 1 });
    expect(adminGet).toHaveBeenCalledWith('/api/admin/drivers/queue?page=1');
  });

  it('fetches one driver page', async () => {
    await getDriverDetail('d1');
    expect(adminGet).toHaveBeenCalledWith('/api/admin/drivers/d1');
  });

  it('asks for a document URL with a POST, so the read is never cached', async () => {
    await getDriverDocumentUrl('d1', 'driving-licence');
    expect(adminPost).toHaveBeenCalledWith('/api/admin/drivers/d1/documents/driving-licence/read-url', {});
  });
});
