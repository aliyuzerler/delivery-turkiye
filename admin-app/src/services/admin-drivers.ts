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

/** The five document types a driver application collects (#207). */
export type DriverDocumentType = 'national-id-front' | 'national-id-back' | 'driving-licence' | 'vehicle-licence' | 'selfie';

/** One uploaded document's current version; read it with getDriverDocumentUrl (#323). */
export type DriverDocumentView = {
  type: DriverDocumentType;
  version: number;
  contentType: string;
  sizeBytes: number;
  uploadedAt: string;
};

/** The driver's application as the staff page shows it (#214): fields, documents, what is missing. */
export type StaffDriverApplication = {
  driverId: string;
  status: string;
  submittedAt: string | null;
  lastReview: { decision: string; at: string; note?: string } | null;
  nationalIdLast4: string | null;
  drivingLicenceExpiresOn: string | null;
  vehicleLicenceExpiresOn: string | null;
  documents: DriverDocumentView[];
  missingDocuments: DriverDocumentType[];
  expiringLicences: string[];
};

/** One driver: the row, the application and the ledger summary (delivery-plus #214). */
export type StaffDriverDetail = {
  driver: StaffDriverRow;
  application: StaffDriverApplication;
  summary: { earnings: { currency: string; balance: string }; rating: { average: string; count: number } } | null;
};

/** The 5-minute URL the read-url endpoint returns; every fetch is recorded (#323). */
export type DriverDocumentReadUrl = {
  type: DriverDocumentType;
  version: number;
  contentType: string;
  url: string;
  expiresIn: number;
};

export function getDriverDetail(id: string): Promise<StaffDriverDetail> {
  return adminGet<StaffDriverDetail>(`/api/admin/drivers/${id}`);
}

/** POST, so the read is never cached or prefetched; the URL nor the key is never logged (#323). */
export function getDriverDocumentUrl(id: string, type: DriverDocumentType): Promise<DriverDocumentReadUrl> {
  return adminPost<DriverDocumentReadUrl>(`/api/admin/drivers/${id}/documents/${type}/read-url`, {});
}
