import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';

import { AdminListScreen, CellLines } from '@/components/admin-list-screen';
import { ReasonDialog } from '@/components/reason-dialog';
import { AppButton } from '@/components/ui/app-button';
import { Dialog } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { driverStatusBadge, driverVerificationBadge } from '@/components/status-meta';
import { t } from '@/i18n';
import { useAdminList } from '@/hooks/use-admin-list';
import type { StaffDriverRow } from '@/services/admin-drivers';
import { listDrivers, listDriverQueue, reviewDriver, undoDriverReview } from '@/services/admin-drivers';
import { formatDate } from '@/utils/format';

type DriverFilter = 'queue' | 'all' | 'verified' | 'pending' | 'rejected';

/** Drivers, with the application queue's approve / reject decisions (#207). */
export default function DriversScreen() {
  const [filter, setFilter] = useState<DriverFilter>('queue');
  const [deciding, setDeciding] = useState<StaffDriverRow | null>(null);
  const [approving, setApproving] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [undoing, setUndoing] = useState<StaffDriverRow | null>(null);
  const [lastDecision, setLastDecision] = useState<'VERIFIED' | 'REJECTED'>('VERIFIED');
  const [busy, setBusy] = useState(false);

  const key = `admin-drivers-${filter}`;

  const fetchPage = useMemo(
    () => (page: number, limit: number) =>
      filter === 'queue'
        ? listDriverQueue({ page, limit })
        : listDrivers({
            page,
            limit,
            ...(filter !== 'all' ? { verificationStatus: filter === 'verified' ? 'VERIFIED' : filter === 'pending' ? 'PENDING' : 'REJECTED' } : {}),
          }),
    [filter],
  );

  const list = useAdminList(key, fetchPage);

  async function decide(driver: StaffDriverRow, decision: 'VERIFIED' | 'REJECTED', reason: string) {
    if (!driver.submittedAt) return;
    setBusy(true);
    try {
      await reviewDriver(driver.id, { decision, submittedAt: driver.submittedAt, note: decision === 'REJECTED' ? reason : undefined, reason });
      setLastDecision(decision);
      setUndoing(driver);
      list.refresh();
    } finally {
      setBusy(false);
      setDeciding(null);
      setApproving(false);
      setRejecting(false);
    }
  }

  return (
    <>
      <AdminListScreen<StaffDriverRow>
        title={t('Drivers')}
        subtitle={filter === 'queue' ? t('Waiting for review') : undefined}
        testID="drivers"
        onRowPress={(row) => router.navigate(`/driver/${row.id}`)}
        filters={[
          { key: 'queue', label: t('Waiting for review') },
          { key: 'all', label: t('All verifications') },
          { key: 'verified', label: t('Verified') },
          { key: 'pending', label: t('Pending') },
          { key: 'rejected', label: t('Rejected') },
        ]}
        activeFilter={filter}
        onFilter={(key) => setFilter(key as DriverFilter)}
        rows={list.items}
        rowKey={(row) => row.id}
        columns={[
          {
            key: 'name',
            label: t('Full name'),
            grow: 2,
            render: (row) => <CellLines lines={[{ text: row.fullName ?? undefined }, { text: `${row.vehicleType} · ${row.licensePlate}`, muted: true }]} />,
          },
          {
            key: 'status',
            label: t('Status'),
            render: (row) => {
              const status = driverStatusBadge(row.status);
              return <Badge label={status.label} tone={status.tone} />;
            },
          },
          {
            key: 'verification',
            label: t('Verification'),
            render: (row) => {
              const verification = driverVerificationBadge(row.verificationStatus);
              return <Badge label={verification.label} tone={verification.tone} />;
            },
          },
          {
            key: 'licence',
            label: t('Licence expiry'),
            render: (row) => (row.drivingLicenceExpiresOn ? formatDate(row.drivingLicenceExpiresOn) : t('Not set')),
          },
          {
            key: 'actions',
            label: '',
            grow: 2,
            render: (row) =>
              row.verificationStatus === 'PENDING' && row.submittedAt ? (
                <View style={styles.actions}>
                  <AppButton
                    testID={`driver-approve-${row.id}`}
                    title={t('Approve')}
                    size="xs"
                    variant="secondary"
                    fullWidth={false}
                    onPress={() => {
                      setDeciding(row);
                      setApproving(true);
                    }}
                  />
                  <AppButton
                    testID={`driver-reject-${row.id}`}
                    title={t('Reject')}
                    size="xs"
                    variant="danger"
                    fullWidth={false}
                    onPress={() => {
                      setDeciding(row);
                      setRejecting(true);
                    }}
                  />
                </View>
              ) : null,
          },
        ]}
        loading={list.loading}
        loadingMore={list.loadingMore}
        hasMore={list.hasMore}
        total={list.total}
        onLoadMore={list.loadMore}
        error={list.error}
        onRetry={list.refresh}
        emptyTitle={t('No drivers found')}
      />

      <Dialog
        visible={Boolean(deciding && approving)}
        title={t('Approve this driver?')}
        message={t('The driver can go online and take jobs.')}
        confirmLabel={t('Approve')}
        onConfirm={() => deciding && void decide(deciding, 'VERIFIED', 'Approved via the admin panel')}
        onCancel={() => {
          setDeciding(null);
          setApproving(false);
        }}
        testID="driver-approve-dialog"
      />
      <ReasonDialog
        visible={Boolean(deciding && rejecting)}
        title={t('Reject this driver?')}
        message={t('The driver can fix the application and resubmit.')}
        fieldLabel={t('Rejection note')}
        confirmLabel={t('Reject')}
        maxLength={300}
        destructive
        onConfirm={(note) => deciding && void decide(deciding, 'REJECTED', note)}
        onCancel={() => {
          setDeciding(null);
          setRejecting(false);
        }}
        testID="driver-reject-dialog"
      />
      <Dialog
        visible={Boolean(undoing)}
        title={undoing && lastDecision === 'REJECTED' ? t('Driver rejected') : t('Driver approved')}
        message={t('The reason is recorded in the audit log.')}
        confirmLabel={t('Undo')}
        cancelLabel={t('OK')}
        onConfirm={() => {
          if (undoing) void undoDriverReview(undoing.id, 'Undone via the admin panel').finally(list.refresh);
          setUndoing(null);
        }}
        onCancel={() => setUndoing(null)}
        testID="driver-undo-dialog"
      />
    </>
  );
}

const styles = {
  actions: {
    flexDirection: 'row' as const,
    gap: 6,
  },
};
