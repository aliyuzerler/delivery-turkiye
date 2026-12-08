import { adminGet, type AdminQuery, type Paginated, toQueryString } from '@/services/admin-api';

/** One order in the staff list (delivery-plus #212): the order-service's Order entity. */
export type AdminOrderItem = {
  id: string;
  customerId: string;
  restaurantId: string;
  status:
    | 'CREATED'
    | 'PAYMENT_PENDING'
    | 'CONFIRMED'
    | 'PREPARING'
    | 'READY_FOR_PICKUP'
    | 'DRIVER_ASSIGNED'
    | 'PICKED_UP'
    | 'DELIVERED'
    | 'CANCELLED'
    | 'FAILED';
  totalAmount: string;
  subtotalAmount: string | null;
  deliveryFee: string | null;
  createdAt: string;
};

export type OrderListQuery = AdminQuery & {
  q?: string;
  id?: string;
  customerId?: string;
  restaurantId?: string;
  /** The backend groups statuses; the panel sends the group it wants. */
  status?: string;
  sort?: 'createdAt:asc' | 'createdAt:desc';
};

export function listOrders(query: OrderListQuery = {}): Promise<Paginated<AdminOrderItem>> {
  return adminGet<Paginated<AdminOrderItem>>(`/api/admin/orders${toQueryString(query)}`);
}
