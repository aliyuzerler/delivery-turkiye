import { apiGet, apiGetText } from '@/services/api';

/** Faz 3.3 / #220: one day of the finance ledger. */
export type FinanceDay = {
  date: string;
  paidCount: number;
  gross: string;
  refundsCount: number;
  refunded: string;
  net: string;
  courierPayouts: string | null;
  commission: string | null;
};

export type FinanceDaily = {
  currency: 'TRY';
  from: string;
  to: string;
  courierPayoutsAvailable: boolean;
  commissionAvailable: boolean;
  commissionIsOrderDayBased: true;
  days: FinanceDay[];
};

export type FinanceRefund = {
  id: string;
  orderId: string;
  customerId: string;
  amount: string;
  currency: string;
  initiatedBy: string;
  requestedBy: string | null;
  reason: string;
  source: string;
  createdAt: string;
};

export type FinanceCouriers = {
  currency: 'TRY';
  page: number;
  limit: number;
  total: number;
  items: { driverId: string; pending: string; available: string; balance: string; entryCount: number }[];
};

/** The daily finance ledger for a range (finance.read). */
export function getFinanceDaily(from: string, to: string): Promise<FinanceDaily> {
  return apiGet<FinanceDaily>(`/api/admin/payments/finance/daily?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`, true);
}

/** The refunds with the who and the why (finance.read). */
export function getFinanceRefunds(page = 1, limit = 20): Promise<{ currency: 'TRY'; page: number; limit: number; total: number; items: FinanceRefund[] }> {
  return apiGet(`/api/admin/payments/finance/refunds?page=${page}&limit=${limit}`, true);
}

/** Every courier's ledger totals (finance.read). */
export function getFinanceCouriers(page = 1, limit = 20): Promise<FinanceCouriers> {
  return apiGet(`/api/admin/deliveries/finance/couriers?page=${page}&limit=${limit}`, true);
}

/** The daily ledger as CSV text (finance.read). */
export function getFinanceDailyCsv(from: string, to: string): Promise<string> {
  return apiGetText(`/api/admin/payments/finance/daily.csv?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`, true);
}

/** The courier ledger entries of a range as CSV text (finance.read). */
export function getFinanceCouriersCsv(from: string, to: string): Promise<string> {
  return apiGetText(`/api/admin/deliveries/finance/couriers.csv?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`, true);
}
