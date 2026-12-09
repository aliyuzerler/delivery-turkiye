import { adminGet } from '@/services/admin-api';

/** Faz 3.2 / #218: the live operations board, one call. */
export type OpsBoard = {
  generatedAt: string;
  thresholds: { waitingDispatchStuckMinutes: number; assignedNotPickedStuckMinutes: number; kitchenStuckMinutes: number };
  counts: { waitingDispatch: number; onTheRoad: number; kitchenStuck: number; onlineDrivers: number };
  waitingDispatch: {
    deliveryId: string;
    orderId: string;
    restaurantId: string;
    restaurantName: string | null;
    waitingMinutes: number;
    stuck: boolean;
  }[];
  onTheRoad: {
    deliveryId: string;
    orderId: string;
    status: string;
    driverId: string | null;
    assignedMinutes: number | null;
    stuck: boolean;
  }[];
  kitchenStuck: { orderId: string; restaurantId: string; restaurantName: string | null; status: string; stuckMinutes: number }[];
  onlineDrivers: { driverId: string; userId: string; status: string; activeDeliveryId: string | null }[];
  positions: { userId: string; latitude: number; longitude: number; updatedAt: string }[];
};

/** The whole board (ops.read): queues, the road, the kitchen, the couriers, the live positions. */
export function getOpsBoard(): Promise<OpsBoard> {
  return adminGet<OpsBoard>('/api/admin/deliveries/ops/board');
}
