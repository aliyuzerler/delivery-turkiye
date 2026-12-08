import { adminGet, adminPost, type AdminQuery, type Paginated, toQueryString } from '@/services/admin-api';

/** One driver in the staff lists and the review queue (delivery-plus #214). */
export type StaffDriverRow = {
  id: string;
  userId: string;
  fullName: string | null;
  vehicleType: string;
  licensePlate: string;
  status: 'OFFLINE' | 'AVAILABLE' | 'BUSY' | 'SUSPENDED';
  verificationStatus: 'PENDING' | 'VERIFIED' | 'REJECTED';
  submittedAt: string | null;
  verifiedAt: string | null;
  drivingLicenceExpiresOn: string | null;
  vehicleLicenceExpiresOn: string | null;
  createdAt: string;
};

export type DriverListQuery = AdminQuery & {
  status?: StaffDriverRow['status'];
  verificationStatus?: StaffDriverRow['verificationStatus'];
  licenceExpiringWithinDays?: number;
  q?: string;
};

export type DriverReviewUndoResult = {
  driverId: string;
  undone: boolean;
};

export function listDrivers(query: DriverListQuery = {}): Promise<Paginated<StaffDriverRow>> {
  return adminGet<Paginated<StaffDriverRow>>(`/api/admin/drivers${toQueryString(query)}`);
}

export function listDriverQueue(query: AdminQuery = {}): Promise<Paginated<StaffDriverRow>> {
  return adminGet<Paginated<StaffDriverRow>>(`/api/admin/drivers/queue${toQueryString(query)}`);
}

/**
 * Decides the driver's submitted application (#207): the driver enum is VERIFIED, not APPROVED.
 * `submittedAt` pins the exact submission under review.
 */
export function reviewDriver(
  id: string,
  payload: { decision: 'VERIFIED' | 'REJECTED'; submittedAt: string; note?: string; reason: string },
): Promise<StaffDriverRow> {
  return adminPost<StaffDriverRow>(`/api/admin/drivers/${id}/review`, payload);
}

/** Undo your own review decision within 10 seconds (#318); the driver is told. */
export function undoDriverReview(id: string, reason: string): Promise<DriverReviewUndoResult> {
  return adminPost<DriverReviewUndoResult>(`/api/admin/drivers/${id}/review/undo`, { reason });
}
