import { useMemo } from 'react';

import { AdminListScreen } from '@/components/admin-list-screen';
import { t } from '@/i18n';
import { useAdminList } from '@/hooks/use-admin-list';
import { listAuditEvents, type AuditEvent } from '@/services/admin-audit';
import { formatDateTime, shortId } from '@/utils/format';

/** The append-only staff action log (#213): every decision, with who, what, when and why. */
export default function AuditScreen() {
  const fetchPage = useMemo(() => (page: number, limit: number) => listAuditEvents({ page, limit }), []);

  const list = useAdminList('admin-audit', fetchPage);

  return (
    <AdminListScreen<AuditEvent>
      title={t('Audit log')}
      testID="audit"
      rows={list.items}
      rowKey={(row) => row.id}
      columns={[
        { key: 'when', label: t('When'), render: (row) => formatDateTime(row.occurredAt) },
        { key: 'actor', label: t('Actor'), grow: 2, render: (row) => row.actorEmail ?? shortId(row.actorId) },
        { key: 'action', label: t('Action'), render: (row) => row.action },
        { key: 'target', label: t('Target'), grow: 2, render: (row) => `${row.targetType} ${shortId(row.targetId)}` },
        { key: 'reason', label: t('Reason'), grow: 2, render: (row) => row.reason || t('Not set') },
      ]}
      loading={list.loading}
      loadingMore={list.loadingMore}
      hasMore={list.hasMore}
      total={list.total}
      onLoadMore={list.loadMore}
      error={list.error}
      onRetry={list.refresh}
      emptyTitle={t('No audit events found')}
    />
  );
}
