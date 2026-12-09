import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';

import { AdminListScreen } from '@/components/admin-list-screen';
import { Badge } from '@/components/ui/badge';
import { orderStatusBadge } from '@/components/status-meta';
import { t } from '@/i18n';
import { useAdminList } from '@/hooks/use-admin-list';
import type { AdminOrderItem } from '@/services/admin-orders';
import { listOrders } from '@/services/admin-orders';
import { formatDateTime, formatMoney, shortId } from '@/utils/format';

type OrderFilter = 'all' | 'active' | 'completed' | 'cancelled';

/** All orders, grouped by the backend's status groups (#212); q matches a full order id only. */
export default function OrdersScreen() {
  const router = useRouter();
  const [filter, setFilter] = useState<OrderFilter>('active');

  const key = `admin-orders-${filter}`;

  const fetchPage = useMemo(
    () => (page: number, limit: number) => listOrders({ page, limit, ...(filter !== 'all' ? { status: filter } : {}), sort: 'createdAt:desc' }),
    [filter],
  );

  const list = useAdminList(key, fetchPage);

  return (
    <AdminListScreen<AdminOrderItem>
      title={t('Orders')}
      testID="orders"
      filters={[
        { key: 'active', label: t('Active') },
        { key: 'all', label: t('All statuses') },
        { key: 'completed', label: t('Delivered') },
        { key: 'cancelled', label: t('Cancelled') },
      ]}
      activeFilter={filter}
      onFilter={(key) => setFilter(key as OrderFilter)}
      rows={list.items}
      rowKey={(row) => row.id}
      columns={[
        { key: 'id', label: t('Order'), render: (row) => shortId(row.id) },
        {
          key: 'status',
          label: t('Status'),
          render: (row) => {
            const status = orderStatusBadge(row.status);
            return <Badge label={status.label} tone={status.tone} />;
          },
        },
        { key: 'customer', label: t('Customer'), grow: 2, render: (row) => shortId(row.customerId) },
        { key: 'restaurant', label: t('Restaurant'), grow: 2, render: (row) => shortId(row.restaurantId) },
        { key: 'total', label: t('Total'), render: (row) => formatMoney(row.totalAmount) },
        { key: 'created', label: t('Created'), render: (row) => formatDateTime(row.createdAt) },
      ]}
      loading={list.loading}
      loadingMore={list.loadingMore}
      hasMore={list.hasMore}
      total={list.total}
      onLoadMore={list.loadMore}
      error={list.error}
      onRetry={list.refresh}
      emptyTitle={t('No orders found')}
      onRowPress={(row) => router.navigate(`/order/${row.id}`)}
    />
  );
}
