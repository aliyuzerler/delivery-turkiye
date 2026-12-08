import { Badge, type BadgeTone } from '@/components/ui/badge';
import { t } from '@/i18n';

import type { StaffDriverRow } from '@/services/admin-drivers';
import type { AdminOrderItem } from '@/services/admin-orders';
import type { StaffRestaurantRow } from '@/services/admin-restaurants';
import type { StaffUserView } from '@/services/admin-users';

/** Operating status of a restaurant (#214). */
const RESTAURANT_STATUS: Record<StaffRestaurantRow['status'], { label: string; tone: BadgeTone }> = {
  OPEN: { label: 'Open', tone: 'success' },
  CLOSED: { label: 'Closed', tone: 'neutral' },
  BUSY: { label: 'Busy', tone: 'warning' },
  SUSPENDED: { label: 'Suspended', tone: 'danger' },
};

/** Application status of a restaurant (#208). */
const RESTAURANT_APPROVAL: Record<StaffRestaurantRow['approvalStatus'], { label: string; tone: BadgeTone }> = {
  DRAFT: { label: 'Draft', tone: 'neutral' },
  SUBMITTED: { label: 'Submitted', tone: 'warning' },
  APPROVED: { label: 'Approved', tone: 'success' },
  REJECTED: { label: 'Rejected', tone: 'danger' },
};

/** Driver availability (#33). */
const DRIVER_STATUS: Record<StaffDriverRow['status'], { label: string; tone: BadgeTone }> = {
  OFFLINE: { label: 'Offline', tone: 'neutral' },
  AVAILABLE: { label: 'Available', tone: 'success' },
  BUSY: { label: 'Busy', tone: 'warning' },
  SUSPENDED: { label: 'Suspended', tone: 'danger' },
};

/** Driver verification (#207). */
const DRIVER_VERIFICATION: Record<StaffDriverRow['verificationStatus'], { label: string; tone: BadgeTone }> = {
  PENDING: { label: 'Pending', tone: 'warning' },
  VERIFIED: { label: 'Verified', tone: 'success' },
  REJECTED: { label: 'Rejected', tone: 'danger' },
};

/** Order lifecycle (shared/enums.ts). */
const ORDER_STATUS: Record<AdminOrderItem['status'], { label: string; tone: BadgeTone }> = {
  CREATED: { label: 'Created', tone: 'neutral' },
  PAYMENT_PENDING: { label: 'Payment pending', tone: 'warning' },
  CONFIRMED: { label: 'Confirmed', tone: 'info' },
  PREPARING: { label: 'Preparing', tone: 'info' },
  READY_FOR_PICKUP: { label: 'Ready for pickup', tone: 'info' },
  DRIVER_ASSIGNED: { label: 'Driver assigned', tone: 'info' },
  PICKED_UP: { label: 'Picked up', tone: 'info' },
  DELIVERED: { label: 'Delivered', tone: 'success' },
  CANCELLED: { label: 'Cancelled', tone: 'neutral' },
  FAILED: { label: 'Failed', tone: 'danger' },
};

/** Platform roles. */
const USER_ROLE: Record<NonNullable<StaffUserView['role']>, { label: string; tone: BadgeTone }> = {
  CUSTOMER: { label: 'Customer', tone: 'neutral' },
  RESTAURANT_OWNER: { label: 'Owner', tone: 'brand' },
  DRIVER: { label: 'Drivers', tone: 'brand' },
  ADMIN: { label: 'Admin', tone: 'danger' },
  SYSTEM: { label: 'Unknown', tone: 'neutral' },
};

const USER_STATUS: Record<'ACTIVE' | 'SUSPENDED', { label: string; tone: BadgeTone }> = {
  ACTIVE: { label: 'Active', tone: 'success' },
  SUSPENDED: { label: 'Suspended', tone: 'danger' },
};

/** The badge a value renders as, with its Turkish label. */
export function metaBadge(meta: { label: string; tone: BadgeTone } | undefined) {
  return meta ? { label: t(meta.label), tone: meta.tone } : { label: t('Unknown'), tone: 'neutral' as BadgeTone };
}

export function restaurantStatusBadge(status: StaffRestaurantRow['status']) {
  return metaBadge(RESTAURANT_STATUS[status]);
}

export function restaurantApprovalBadge(approvalStatus: StaffRestaurantRow['approvalStatus']) {
  return metaBadge(RESTAURANT_APPROVAL[approvalStatus]);
}

export function driverStatusBadge(status: StaffDriverRow['status']) {
  return metaBadge(DRIVER_STATUS[status]);
}

export function driverVerificationBadge(verificationStatus: StaffDriverRow['verificationStatus']) {
  return metaBadge(DRIVER_VERIFICATION[verificationStatus]);
}

export function orderStatusBadge(status: AdminOrderItem['status']) {
  return metaBadge(ORDER_STATUS[status]);
}

export function userRoleBadge(role: StaffUserView['role']) {
  return metaBadge(role ? USER_ROLE[role] : undefined);
}

export function userStatusBadge(status: StaffUserView['status']) {
  return metaBadge(status ? USER_STATUS[status] : undefined);
}

/** A badge row for the two independent restaurant dimensions: operating status and approval. */
export function RestaurantBadges({ restaurant }: { restaurant: StaffRestaurantRow }) {
  const status = restaurantStatusBadge(restaurant.status);
  const approval = restaurantApprovalBadge(restaurant.approvalStatus);
  return (
    <>
      <Badge label={status.label} tone={status.tone} testID={`restaurant-status-${restaurant.id}`} />
      <Badge label={approval.label} tone={approval.tone} testID={`restaurant-approval-${restaurant.id}`} />
    </>
  );
}
