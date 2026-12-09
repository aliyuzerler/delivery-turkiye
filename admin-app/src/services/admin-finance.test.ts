import { afterEach, describe, expect, it, vi } from 'vitest';

import { getFinanceCouriers, getFinanceCouriersCsv, getFinanceDaily, getFinanceDailyCsv, getFinanceRefunds } from './admin-finance';
import { apiGet, apiGetText } from '@/services/api';

vi.mock('@/services/api', () => ({
  apiGet: vi.fn().mockResolvedValue(undefined),
  apiGetText: vi.fn().mockResolvedValue(''),
}));

/** Faz 3.3 / #220: the finance views are admin reads in the payment and delivery route spaces. */
describe('finance client', () => {
  afterEach(() => vi.clearAllMocks());

  it('reads the daily ledger with its range in the query string', async () => {
    await getFinanceDaily('2026-12-02T00:00:00Z', '2026-12-09T00:00:00Z');
    expect(apiGet).toHaveBeenCalledWith(
      '/api/admin/payments/finance/daily?from=2026-12-02T00%3A00%3A00Z&to=2026-12-09T00%3A00%3A00Z',
      true,
    );
  });

  it('reads the refunds and the courier ledgers, paginated', async () => {
    await getFinanceRefunds(2, 10);
    expect(apiGet).toHaveBeenCalledWith('/api/admin/payments/finance/refunds?page=2&limit=10', true);
    await getFinanceCouriers(3, 5);
    expect(apiGet).toHaveBeenCalledWith('/api/admin/deliveries/finance/couriers?page=3&limit=5', true);
  });

  it('downloads both CSVs as text', async () => {
    await getFinanceDailyCsv('2026-12-02T00:00:00Z', '2026-12-09T00:00:00Z');
    expect(apiGetText).toHaveBeenCalledWith(
      '/api/admin/payments/finance/daily.csv?from=2026-12-02T00%3A00%3A00Z&to=2026-12-09T00%3A00%3A00Z',
      true,
    );
    await getFinanceCouriersCsv('2026-12-02T00:00:00Z', '2026-12-09T00:00:00Z');
    expect(apiGetText).toHaveBeenCalledWith(
      '/api/admin/deliveries/finance/couriers.csv?from=2026-12-02T00%3A00%3A00Z&to=2026-12-09T00%3A00%3A00Z',
      true,
    );
  });
});
