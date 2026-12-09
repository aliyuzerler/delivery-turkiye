import { adminGet, adminPost, adminPatch, type AdminQuery, type Paginated, toQueryString } from '@/services/admin-api';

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

/** Order 360 (#217): the order detail, with its items and everything the timeline needs. */
export type AdminOrderDetail = AdminOrderItem & {
  subtotalAmount: string | null;
  deliveryFee: string | null;
  deliveryAddress: string | null;
  deliveryNotes: string | null;
  paymentStatus: string | null;
  cancelledBy: string | null;
  cancellationReason: string | null;
  updatedAt: string;
  items: { name: string; quantity: number; price: string }[];
};

/** One row of the actor-aware timeline: a status change or a support note (#219). */
export type OrderTimelineEntry = {
  id: string;
  kind: 'STATUS' | 'NOTE';
  fromStatus: string | null;
  toStatus: string | null;
  actorId: string | null;
  actorRole: string | null;
  reason: string | null;
  note: string | null;
  createdAt: string;
};

export function getOrder(id: string): Promise<AdminOrderDetail> {
  return adminGet<AdminOrderDetail>(`/api/admin/orders/${id}`);
}

export function getOrderTimeline(id: string): Promise<OrderTimelineEntry[]> {
  return adminGet<OrderTimelineEntry[]>(`/api/admin/orders/${id}/timeline`);
}

/** Support actions (#219): every one needs a reason — it goes to the audit log and the timeline. */
export function cancelOrder(id: string, reason: string): Promise<{ orderId: string; status: string; acted: boolean }> {
  return adminPost(`/api/admin/orders/${id}/cancel`, { reason });
}

export function redeliverOrder(id: string, reason: string): Promise<{ orderId: string; status: string; acted: boolean }> {
  return adminPost(`/api/admin/orders/${id}/redeliver`, { reason });
}

export function addOrderNote(id: string, note: string): Promise<{ orderId: string; status: string; acted: boolean }> {
  return adminPost(`/api/admin/orders/${id}/notes`, { note });
}

/** One Istanbul day of a restaurant's 7-day stats (#307). Revenue is order-day based. */
export type RestaurantStatsDay = {
  date: string;
  orders: number;
  delivered: number;
  cancelled: number;
  revenue: string;
};

export type RestaurantStats = {
  restaurantId: string;
  windowDays: 7;
  currency: 'TRY';
  days: RestaurantStatsDay[];
  avgPrepSeconds: number | null;
};

/** #307: one restaurant's 7-day stats for the staff detail view. */
export function getRestaurantStats(restaurantId: string): Promise<RestaurantStats> {
  return adminGet(`/api/admin/orders/restaurant-stats/${restaurantId}`);
}
