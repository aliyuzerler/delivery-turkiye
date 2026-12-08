import { useMemo, useState } from 'react';

import { AdminListScreen, CellLines } from '@/components/admin-list-screen';
import { Badge } from '@/components/ui/badge';
import { userRoleBadge, userStatusBadge } from '@/components/status-meta';
import { t } from '@/i18n';
import { useAdminList } from '@/hooks/use-admin-list';
import type { StaffUserView } from '@/services/admin-users';
import { listUsers } from '@/services/admin-users';
import { formatRelativeTime } from '@/utils/format';

type RoleFilter = 'all' | 'customer' | 'owner' | 'driver' | 'admin';
type StatusFilter = 'all' | 'active' | 'suspended';

const ROLE_TO_API: Record<Exclude<RoleFilter, 'all'>, 'CUSTOMER' | 'RESTAURANT_OWNER' | 'DRIVER' | 'ADMIN'> = {
  customer: 'CUSTOMER',
  owner: 'RESTAURANT_OWNER',
  driver: 'DRIVER',
  admin: 'ADMIN',
};

/** The people directory (#214): profiles and accounts, personal data masked by default (#317). */
export default function PeopleScreen() {
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [query, setQuery] = useState('');

  const key = `admin-people-${roleFilter}-${statusFilter}-${query}`;

  const fetchPage = useMemo(
    () => (page: number, limit: number) =>
      listUsers({
        page,
        limit,
        ...(roleFilter !== 'all' ? { role: ROLE_TO_API[roleFilter] } : {}),
        ...(statusFilter !== 'all' ? { status: statusFilter === 'active' ? 'ACTIVE' : 'SUSPENDED' } : {}),
        ...(query ? { q: query } : {}),
      }),
    [roleFilter, statusFilter, query],
  );

  const list = useAdminList(key, fetchPage);

  return (
    <AdminListScreen<StaffUserView>
      title={t('People')}
      testID="people"
      filters={[
        { key: 'all', label: t('All roles') },
        { key: 'customer', label: t('Customer') },
        { key: 'owner', label: t('Owner') },
        { key: 'driver', label: t('Drivers') },
        { key: 'admin', label: t('Admin') },
      ]}
      activeFilter={roleFilter}
      onFilter={(key) => setRoleFilter(key as RoleFilter)}
      rows={list.items}
      rowKey={(row) => row.id}
      columns={[
        {
          key: 'name',
          label: t('Name'),
          grow: 2,
          render: (row) => <CellLines lines={[{ text: row.fullName ?? undefined }, { text: row.email, muted: true }]} />,
        },
        {
          key: 'role',
          label: t('Role'),
          render: (row) => {
            const role = userRoleBadge(row.role);
            return <Badge label={role.label} tone={role.tone} />;
          },
        },
        {
          key: 'status',
          label: t('Status'),
          render: (row) => {
            const status = userStatusBadge(row.status);
            return <Badge label={status.label} tone={status.tone} />;
          },
        },
        { key: 'lastLogin', label: t('Last login'), render: (row) => (row.lastLoginAt ? formatRelativeTime(row.lastLoginAt) : t('Not set')) },
      ]}
      loading={list.loading}
      loadingMore={list.loadingMore}
      hasMore={list.hasMore}
      total={list.total}
      onLoadMore={list.loadMore}
      error={list.error}
      onRetry={list.refresh}
      emptyTitle={t('No people found')}
    />
  );
}
