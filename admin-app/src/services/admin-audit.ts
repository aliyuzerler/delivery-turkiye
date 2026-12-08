import { adminGet, type AdminQuery, type Paginated, toQueryString } from '@/services/admin-api';

/** One staff action in the append-only audit log (delivery-plus #213). */
export type AuditEvent = {
  id: string;
  actorId: string;
  actorEmail: string | null;
  permission: string;
  action: string;
  targetType: string;
  targetId: string;
  reason: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  service: string;
  correlationId: string;
  occurredAt: string;
  recordedAt: string;
};

export type AuditListQuery = AdminQuery & {
  actorId?: string;
  targetType?: string;
  targetId?: string;
  action?: string;
  from?: string;
  to?: string;
};

export function listAuditEvents(query: AuditListQuery = {}): Promise<Paginated<AuditEvent>> {
  return adminGet<Paginated<AuditEvent>>(`/api/admin/audit${toQueryString(query)}`);
}
