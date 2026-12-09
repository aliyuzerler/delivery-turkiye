import { afterEach, describe, expect, it, vi } from 'vitest';

import { getOpsBoard } from './admin-ops';
import { adminGet } from './admin-api';

vi.mock('./admin-api', () => ({
  adminGet: vi.fn().mockResolvedValue(undefined),
  adminPost: vi.fn().mockResolvedValue(undefined),
  toQueryString: (query: Record<string, unknown>) => `?${Object.entries(query).filter(([, v]) => v !== undefined).map(([k, v]) => `${k}=${v}`).join('&')}`,
}));

/** Faz 3.2 / #218: the board is one admin read through the delivery route space. */
describe('ops board client', () => {
  afterEach(() => vi.clearAllMocks());

  it('reads the whole board through the delivery admin route', async () => {
    await getOpsBoard();
    expect(adminGet).toHaveBeenCalledWith('/api/admin/deliveries/ops/board');
  });
});
