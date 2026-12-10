import { adminGet, adminPatch, adminPost, type AdminQuery, type Paginated, toQueryString } from '@/services/admin-api';

/** One restaurant in the staff lists and the review queue (delivery-plus #214). */
export type StaffRestaurantRow = {
  id: string;
  name: string;
  ownerId: string;
  ownerName: string | null;
  status: 'OPEN' | 'CLOSED' | 'BUSY' | 'SUSPENDED';
  approvalStatus: 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED';
  address: string;
  latitude: number | null;
  longitude: number | null;
  deliveryRadiusKm: string | null;
  /** Faz 5.4: the restaurant's own commission rate as a fraction; null = the platform default. */
  commissionRate: number | null;
  contactPhone: string | null;
  submittedAt: string | null;
  approvedAt: string | null;
  createdAt: string;
};

export type RestaurantReview = {
  id: string;
  decision: 'APPROVED' | 'REJECTED' | 'WITHDRAWN';
  note: string | null;
  reviewerUserId: string;
  applicationSubmittedAt: string;
  reviewedAt: string;
};

/** The restaurant's application as staff see it (delivery-plus #208, #214). */
export type StaffRestaurantApplication = {
  id: string;
  name: string;
  description: string | null;
  coverImageUrl: string | null;
  logoUrl: string | null;
  address: string;
  latitude: number | null;
  longitude: number | null;
  deliveryRadiusKm: number;
  status: StaffRestaurantRow['status'];
  approvalStatus: StaffRestaurantRow['approvalStatus'];
  cuisineTags: string[];
  submittedAt: string | null;
  approvedAt: string | null;
  approvalNote: string | null;
  legalName: string;
  tradeRegistryNumber: string | null;
  vkn: string | null;
  contactPhone: string | null;
  lastReview: RestaurantReview | null;
  ownerId: string;
  reviews: RestaurantReview[];
};

export type StaffRestaurantDetail = {
  restaurant: StaffRestaurantRow;
  application: StaffRestaurantApplication;
  menu: { categories: number; availableItems: number } | null;
  ordersToday: number | null;
};

export type RestaurantListQuery = AdminQuery & {
  approvalStatus?: 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED';
  status?: StaffRestaurantRow['status'];
  q?: string;
};

export type RestaurantActionResult = {
  restaurant: { id: string; status: StaffRestaurantRow['status'] };
  changed: boolean;
};

export type RestaurantReviewUndoResult = {
  restaurantId: string;
  undone: boolean;
};

export type RevealedField = {
  field: string;
  value: string | null;
};

export function listRestaurants(query: RestaurantListQuery = {}): Promise<Paginated<StaffRestaurantRow>> {
  return adminGet<Paginated<StaffRestaurantRow>>(`/api/admin/restaurants${toQueryString(query)}`);
}

export function listRestaurantQueue(query: AdminQuery = {}): Promise<Paginated<StaffRestaurantRow>> {
  return adminGet<Paginated<StaffRestaurantRow>>(`/api/admin/restaurants/queue${toQueryString(query)}`);
}

export function getRestaurant(id: string): Promise<StaffRestaurantDetail> {
  return adminGet<StaffRestaurantDetail>(`/api/admin/restaurants/${id}`);
}

/**
 * Decides the submitted application (#215): approve or reject with a note. `submittedAt` pins the
 * exact submission under review; `reason` goes to the audit log, `note` (required to reject) to the owner.
 */
export function reviewRestaurant(
  id: string,
  payload: { decision: 'APPROVED' | 'REJECTED'; submittedAt: string; note?: string; reason: string },
): Promise<StaffRestaurantApplication> {
  return adminPost<StaffRestaurantApplication>(`/api/admin/restaurants/${id}/review`, payload);
}

/** Undo your own latest decision within 10 seconds (#318); the owner is told. */
export function undoRestaurantReview(id: string, reason: string): Promise<RestaurantReviewUndoResult> {
  return adminPost<RestaurantReviewUndoResult>(`/api/admin/restaurants/${id}/review/undo`, { reason });
}

/** Suspends: the restaurant disappears from customers at once (#215). */
export function suspendRestaurant(id: string, reason: string): Promise<RestaurantActionResult> {
  return adminPost<RestaurantActionResult>(`/api/admin/restaurants/${id}/suspend`, { reason });
}

/** Lifts a suspension; the restaurant comes back CLOSED (#215). */
export function reactivateRestaurant(id: string, reason: string): Promise<RestaurantActionResult> {
  return adminPost<RestaurantActionResult>(`/api/admin/restaurants/${id}/reactivate`, { reason });
}

/** Reveals the masked contact phone; every read is audited as pii.reveal (#317). */
export function revealRestaurantPhone(id: string, reason: string): Promise<RevealedField> {
  return adminPost<RevealedField>(`/api/admin/restaurants/${id}/reveal`, { reason });
}

/**
 * Faz 5.4: staff sets (0–0.25, i.e. 0 %–25 %) or clears (null = the platform default) the
 * restaurant's marketplace commission rate; always with a reason. The rate applies to the
 * next charge and is frozen there — existing orders keep their snapshot.
 */
export function setRestaurantCommissionRate(
  id: string,
  commissionRate: number | null,
  reason: string,
): Promise<{ restaurantId: string; commissionRate: number | null }> {
  return adminPatch(`/api/admin/restaurants/${id}/commission-rate`, { commissionRate, reason });
}

/** #307: staff sets (0.01–50 km) or clears (null) the delivery radius; always with a reason. */
export function setRestaurantDeliveryRadius(
  id: string,
  deliveryRadiusKm: number | null,
  reason: string,
): Promise<{ restaurantId: string; deliveryRadiusKm: number | null }> {
  return adminPatch(`/api/admin/restaurants/${id}/delivery-radius`, { deliveryRadiusKm, reason });
}
