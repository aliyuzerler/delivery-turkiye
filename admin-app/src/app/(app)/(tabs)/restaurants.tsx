import { useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AdminListScreen, CellLines } from '@/components/admin-list-screen';
import { RestaurantBadges } from '@/components/status-meta';
import { t } from '@/i18n';
import { useAdminList } from '@/hooks/use-admin-list';
import type { StaffRestaurantRow } from '@/services/admin-restaurants';
import { listRestaurantQueue, listRestaurants } from '@/services/admin-restaurants';
import { formatRelativeTime } from '@/utils/format';

type RestaurantFilter = 'all' | 'queue' | 'approved' | 'draft' | 'rejected';

/** The filter chips map to the API's approvalStatus values; 'queue' uses its own endpoint. */
const FILTER_TO_APPROVAL: Record<Exclude<RestaurantFilter, 'all' | 'queue'>, 'APPROVED' | 'DRAFT' | 'REJECTED'> = {
  approved: 'APPROVED',
  draft: 'DRAFT',
  rejected: 'REJECTED',
};

/** Every restaurant with its two independent states: operating status and approval (#214). */
export default function RestaurantsScreen() {
  const router = useRouter();
  const [filter, setFilter] = useState<RestaurantFilter>('queue');
  const [query, setQuery] = useState('');

  const key = `admin-restaurants-${filter}-${query}`;

  const fetchPage = useMemo(
    () =>
      (page: number, limit: number) =>
        filter === 'queue'
          ? listRestaurantQueue({ page, limit })
          : listRestaurants({
              page,
              limit,
              ...(filter !== 'all' ? { approvalStatus: FILTER_TO_APPROVAL[filter] } : {}),
              ...(query ? { q: query } : {}),
            }),
    [filter, query],
  );

  const list = useAdminList(key, fetchPage);

  return (
    <AdminListScreen<StaffRestaurantRow>
      title={t('Restaurants')}
      subtitle={filter === 'queue' ? t('Waiting for review') : undefined}
      testID="restaurants"
      filters={[
        { key: 'queue', label: t('Waiting for review') },
        { key: 'all', label: t('All restaurants') },
        { key: 'approved', label: t('Approved') },
        { key: 'draft', label: t('Draft') },
        { key: 'rejected', label: t('Rejected') },
      ]}
      activeFilter={filter}
      onFilter={(key) => setFilter(key as RestaurantFilter)}
      search={setQuery}
      searchPlaceholder={t('Search by name')}
      rows={list.items}
      rowKey={(row) => row.id}
      onRowPress={(row) => router.navigate(`/restaurant/${row.id}`)}
      columns={[
        {
          key: 'name',
          label: t('Name'),
          grow: 2,
          render: (row) => <CellLines lines={[{ text: row.name }, { text: row.ownerName ?? undefined, muted: true }]} />,
        },
        {
          key: 'status',
          label: t('Status'),
          render: (row) => (
            <View style={styles.badges}>
              <RestaurantBadges restaurant={row} />
            </View>
          ),
        },
        { key: 'address', label: t('Address'), grow: 2, render: (row) => row.address },
        { key: 'submitted', label: t('Submitted'), render: (row) => (row.submittedAt ? formatRelativeTime(row.submittedAt) : t('Not set')) },
      ]}
      loading={list.loading}
      loadingMore={list.loadingMore}
      hasMore={list.hasMore}
      total={list.total}
      onLoadMore={list.loadMore}
      error={list.error}
      onRetry={list.refresh}
      emptyTitle={t('No restaurants found')}
    />
  );
}

const styles = StyleSheet.create({
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    maxWidth: 220,
  },
});
