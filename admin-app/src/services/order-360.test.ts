import { afterEach, describe, expect, it, vi } from 'vitest';

import { cancelOrder, getOrder, getOrderTimeline, addOrderNote, redeliverOrder } from './admin-orders';
import { getPaymentByOrder, refundPayment } from './admin-payments';
import { adminGet, adminPost } from './admin-api';

vi.mock('./admin-api', () => ({
  adminGet: vi.fn().mockResolvedValue(undefined),
  adminPost: vi.fn().mockResolvedValue(undefined),
  toQueryString: (query: Record<string, unknown>) => `?${Object.entries(query).filter(([, v]) => v !== undefined).map(([k, v]) => `${k}=${v}`).join('&')}`,
}));

/** Faz 3.1 / Order 360: the panel's Order 360 client — where each call lands on the gateway. */
describe('Order 360 clients (#217/#219)', () => {
  afterEach(() => vi.clearAllMocks());

  it('reads the order, its timeline and its payment through the admin route space', async () => {
    await getOrder('order-1');
    expect(adminGet).toHaveBeenCalledWith('/api/admin/orders/order-1');

    await getOrderTimeline('order-1');
    expect(adminGet).toHaveBeenCalledWith('/api/admin/orders/order-1/timeline');

    await getPaymentByOrder('order-1');
    expect(adminGet).toHaveBeenCalledWith('/api/admin/payments?orderId=order-1');
  });

  it('every support action posts a reason to the audited action route', async () => {
    await cancelOrder('order-1', 'müşteri istedi');
    expect(adminPost).toHaveBeenCalledWith('/api/admin/orders/order-1/cancel', { reason: 'müşteri istedi' });

    await redeliverOrder('order-1', 'kurye 40 dakikadır gelmedi');
    expect(adminPost).toHaveBeenCalledWith('/api/admin/orders/order-1/redeliver', { reason: 'kurye 40 dakikadır gelmedi' });

    await addOrderNote('order-1', 'müşteri 20:00 sonra aranacak');
    expect(adminPost).toHaveBeenCalledWith('/api/admin/orders/order-1/notes', { note: 'müşteri 20:00 sonra aranacak' });
  });

  it('the refund goes to the payment (not the order), with the reason', async () => {
    await refundPayment('pay-9', 'iade kararı');
    expect(adminPost).toHaveBeenCalledWith('/api/admin/payments/pay-9/refund', { reason: 'iade kararı' });
  });
});
