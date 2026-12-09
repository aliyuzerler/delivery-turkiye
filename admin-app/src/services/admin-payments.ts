import { adminGet, adminPost } from '@/services/admin-api';

/** The money side of an order, as the Order 360 screen shows it (#219). */
export type AdminPaymentView = {
  payment: { id: string; orderId: string; customerId: string; amount: string; status: string; createdAt: string };
  refund: { id: string; amount: string; reason: string | null; initiatedBy: string; source: string; createdAt: string } | null;
};

/** The latest payment of an order with its refund, if any (support.read). */
export function getPaymentByOrder(orderId: string): Promise<AdminPaymentView> {
  return adminGet<AdminPaymentView>(`/api/admin/payments?orderId=${encodeURIComponent(orderId)}`);
}

/** A support refund of a completed payment (support.act); the reason goes to the audit log. */
export function refundPayment(paymentId: string, reason: string): Promise<{ id: string; orderId: string; status: string }> {
  return adminPost(`/api/admin/payments/${paymentId}/refund`, { reason });
}
