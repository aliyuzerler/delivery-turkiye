import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ReasonDialog } from '@/components/reason-dialog';
import { RestaurantBadges } from '@/components/status-meta';
import { ThemedText } from '@/components/themed-text';
import { AppButton } from '@/components/ui/app-button';
import { Card } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { ErrorState } from '@/components/ui/state-view';
import { Screen, ScreenHeader } from '@/components/ui/screen';
import { Skeleton } from '@/components/ui/skeleton';
import { BrandColors, Spacing } from '@/constants/theme';
import { t } from '@/i18n';
import { useResource } from '@/hooks/use-resource';
import {
  getRestaurant,
  reactivateRestaurant,
  revealRestaurantPhone,
  reviewRestaurant,
  suspendRestaurant,
  undoRestaurantReview,
} from '@/services/admin-restaurants';
import { formatDateTime } from '@/utils/format';

/** The staff restaurant page (#214): the application, the numbers, the review decisions. */
export default function RestaurantDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const resource = useResource(id ? `admin-restaurant-${id}` : null, () => getRestaurant(id), { pollIntervalMs: 30_000 });
  const detail = resource.data;

  const [confirmingApprove, setConfirmingApprove] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [rejectNote, setRejectNote] = useState('');
  const [suspending, setSuspending] = useState(false);
  const [reactivating, setReactivating] = useState(false);
  const [revealing, setRevealing] = useState(false);
  const [revealedPhone, setRevealedPhone] = useState<string | null>(null);
  const [undoWindow, setUndoWindow] = useState<'APPROVED' | 'REJECTED' | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (resource.isLoading) {
    return (
      <Screen>
        <ScreenHeader title={t('Restaurants')} showBack />
        <View style={styles.skeletons}>
          <Skeleton height={80} />
          <Skeleton height={140} />
          <Skeleton height={100} />
        </View>
      </Screen>
    );
  }

  if (resource.error || !detail) {
    return (
      <Screen>
        <ScreenHeader title={t('Restaurants')} showBack />
        <ErrorState error={resource.error} onRetry={resource.revalidate} />
      </Screen>
    );
  }

  const { restaurant, application, menu, ordersToday } = detail;
  const submitted = application.approvalStatus === 'SUBMITTED' && application.submittedAt;

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setActionError(null);
    try {
      await action();
      await resource.revalidate();
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : t('Something went wrong. Please try again.'));
    } finally {
      setBusy(false);
    }
  }

  function decide(decision: 'APPROVED' | 'REJECTED') {
    const submittedAt = application.submittedAt;
    if (!submittedAt) return;
    const note = decision === 'REJECTED' ? rejectNote : undefined;
    void run(async () => {
      await reviewRestaurant(restaurant.id, {
        decision,
        submittedAt,
        note,
        reason: decision === 'REJECTED' ? (note || 'Rejected via the admin panel') : 'Approved via the admin panel',
      });
      setRejectNote('');
      setUndoWindow(decision);
    });
  }

  return (
    <Screen>
      <ScreenHeader
        title={restaurant.name}
        subtitle={application.legalName}
        showBack
        right={
          <View style={styles.headerBadges}>
            <RestaurantBadges restaurant={restaurant} />
          </View>
        }
      />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {actionError ? <ThemedText type="small" style={styles.errorText}>{actionError}</ThemedText> : null}

        {submitted ? (
          <Card>
            <ThemedText type="heading">{t('Review history')}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {t('Waiting for review')} · {formatDateTime(application.submittedAt ?? undefined)}
            </ThemedText>
            <View style={styles.actionRow}>
              <AppButton
                testID="restaurant-approve"
                title={t('Approve')}
                variant="secondary"
                size="sm"
                fullWidth={false}
                loading={busy}
                onPress={() => setConfirmingApprove(true)}
              />
              <AppButton
                testID="restaurant-reject"
                title={t('Reject')}
                variant="danger"
                size="sm"
                fullWidth={false}
                onPress={() => setRejecting(true)}
              />
              {undoWindow ? (
                <AppButton
                  testID="restaurant-undo"
                  title={t('Undo')}
                  variant="ghost"
                  size="sm"
                  fullWidth={false}
                  onPress={() => {
                    void run(() => undoRestaurantReview(restaurant.id, 'Undone via the admin panel'));
                    setUndoWindow(null);
                  }}
                />
              ) : null}
            </View>
          </Card>
        ) : null}

        <Card>
          <ThemedText type="heading">{t('Restaurant application')}</ThemedText>
          <DetailRow label={t('Legal name')} value={application.legalName} />
          <DetailRow label={t('Commercial registration no.')} value={application.commercialRegistrationNumber} />
          <DetailRow label={t('Tax card no.')} value={application.taxCardNumber} />
          <DetailRow label={t('Cuisines')} value={application.cuisineTags.join(', ')} />
          <DetailRow label={t('Address')} value={application.address} />
          <DetailRow label={t('Delivery radius')} value={t('{km} km', { km: application.deliveryRadiusKm })} />
          <View style={styles.phoneRow}>
            <DetailRow
              label={t('Contact phone')}
              value={revealedPhone ?? restaurant.contactPhone ?? t('Not set')}
            />
            <AppButton
              testID="restaurant-reveal-phone"
              title={revealedPhone ? t('Phone revealed') : t('Reveal phone')}
              variant="ghost"
              size="xs"
              fullWidth={false}
              onPress={() => setRevealing(true)}
            />
          </View>
        </Card>

        <Card>
          <ThemedText type="heading">{t('Dashboard')}</ThemedText>
          <View style={styles.numbers}>
            <Number label={t("Today's orders")} value={ordersToday} />
            <Number label={t('Categories')} value={menu?.categories} />
            <Number label={t('Available items')} value={menu?.availableItems} />
          </View>
        </Card>

        <Card>
          <ThemedText type="heading">{t('Last review')}</ThemedText>
          {application.lastReview ? (
            <DetailRow
              label={application.lastReview.decision === 'APPROVED' ? t('Approved') : application.lastReview.decision === 'REJECTED' ? t('Rejected') : t('Decision undone')}
              value={application.lastReview.note ?? t('Not set')}
            />
          ) : (
            <ThemedText type="small" themeColor="textSecondary">
              {t('No reviews yet')}
            </ThemedText>
          )}
          {application.reviews.length > 0 ? (
            <View style={styles.reviews}>
              {application.reviews.map((review) => (
                <View key={review.id} style={styles.reviewRow}>
                  <ThemedText type="small">{review.decision}</ThemedText>
                  <ThemedText type="caption" themeColor="textSecondary" style={styles.flex}>
                    {formatDateTime(review.reviewedAt)}
                  </ThemedText>
                </View>
              ))}
            </View>
          ) : null}
        </Card>

        {restaurant.status === 'SUSPENDED' ? (
          <Card>
            <ThemedText type="heading">{t('Suspend restaurant')}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {t('It comes back closed.')}
            </ThemedText>
            <AppButton
              testID="restaurant-reactivate"
              title={t('Reactivate restaurant')}
              variant="secondary"
              size="sm"
              loading={busy}
              onPress={() => setReactivating(true)}
            />
          </Card>
        ) : restaurant.approvalStatus === 'APPROVED' ? (
          <Card>
            <ThemedText type="heading">{t('Suspend restaurant')}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {t('It disappears from customers at once.')}
            </ThemedText>
            <AppButton
              testID="restaurant-suspend"
              title={t('Suspend restaurant')}
              variant="danger"
              size="sm"
              loading={busy}
              onPress={() => setSuspending(true)}
            />
          </Card>
        ) : null}
      </ScrollView>

      <Dialog
        visible={confirmingApprove}
        title={t('Approve this application?')}
        message={t('The restaurant becomes visible to customers.')}
        confirmLabel={t('Approve')}
        onConfirm={() => {
          setConfirmingApprove(false);
          decide('APPROVED');
        }}
        onCancel={() => setConfirmingApprove(false)}
        testID="restaurant-approve-dialog"
      />
      <ReasonDialog
        visible={rejecting}
        title={t('Reject this application?')}
        message={t('The owner can fix the application and resubmit.')}
        fieldLabel={t('Rejection note')}
        confirmLabel={t('Reject')}
        maxLength={300}
        destructive
        onConfirm={(note) => {
          setRejecting(false);
          setRejectNote(note);
          decide('REJECTED');
        }}
        onCancel={() => setRejecting(false)}
        testID="restaurant-reject-dialog"
      />
      <ReasonDialog
        visible={suspending}
        title={t('Suspend this restaurant?')}
        message={t('It disappears from customers at once.')}
        fieldLabel={t('Reason (for the audit log)')}
        confirmLabel={t('Suspend restaurant')}
        destructive
        onConfirm={(reason) => {
          setSuspending(false);
          void run(() => suspendRestaurant(restaurant.id, reason));
        }}
        onCancel={() => setSuspending(false)}
        testID="restaurant-suspend-dialog"
      />
      <ReasonDialog
        visible={reactivating}
        title={t('Reactivate this restaurant?')}
        message={t('It comes back closed.')}
        fieldLabel={t('Reason (for the audit log)')}
        confirmLabel={t('Reactivate restaurant')}
        onConfirm={(reason) => {
          setReactivating(false);
          void run(() => reactivateRestaurant(restaurant.id, reason));
        }}
        onCancel={() => setReactivating(false)}
        testID="restaurant-reactivate-dialog"
      />
      <ReasonDialog
        visible={revealing}
        title={t('Reveal phone')}
        message={t('Why do you need this phone number?')}
        fieldLabel={t('Reason (for the audit log)')}
        confirmLabel={t('Reveal phone')}
        maxLength={300}
        onConfirm={(reason) => {
          setRevealing(false);
          void run(async () => {
            const revealed = await revealRestaurantPhone(restaurant.id, reason);
            setRevealedPhone(revealed.value ?? t('Not set'));
          });
        }}
        onCancel={() => setRevealing(false)}
        testID="restaurant-reveal-dialog"
      />
    </Screen>
  );
}

function DetailRow({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <View style={styles.detailRow}>
      <ThemedText type="small" themeColor="textSecondary" style={styles.detailLabel}>
        {label}
      </ThemedText>
      <ThemedText type="small" style={styles.flex}>
        {value || t('Not set')}
      </ThemedText>
    </View>
  );
}

function Number({ label, value }: { label: string; value: number | null | undefined }) {
  return (
    <View style={styles.number}>
      <ThemedText type="heading">{value ?? '—'}</ThemedText>
      <ThemedText type="caption" themeColor="textSecondary">
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.five,
    gap: Spacing.three,
  },
  headerBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    justifyContent: 'flex-end',
  },
  actionRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    flexWrap: 'wrap',
    marginTop: Spacing.two,
  },
  detailRow: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  detailLabel: {
    width: 170,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  numbers: {
    flexDirection: 'row',
    gap: Spacing.four,
    flexWrap: 'wrap',
  },
  number: {
    gap: 2,
    minWidth: 90,
  },
  reviews: {
    gap: Spacing.two,
    marginTop: Spacing.two,
    paddingTop: Spacing.two,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: BrandColors.divider,
  },
  reviewRow: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  skeletons: {
    padding: Spacing.four,
    gap: Spacing.three,
  },
  errorText: {
    color: BrandColors.danger,
    paddingHorizontal: Spacing.four,
  },
  flex: {
    flex: 1,
  },
});

