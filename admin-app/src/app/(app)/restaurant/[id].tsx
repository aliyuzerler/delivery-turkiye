import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ReasonDialog } from '@/components/reason-dialog';
import { RestaurantBadges } from '@/components/status-meta';
import { ThemedText } from '@/components/themed-text';
import { AppButton } from '@/components/ui/app-button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { ErrorState } from '@/components/ui/state-view';
import { Screen, ScreenHeader } from '@/components/ui/screen';
import { FormTextInput } from '@/components/ui/form-text-input';
import { Skeleton } from '@/components/ui/skeleton';
import { BrandColors, Spacing } from '@/constants/theme';
import { t } from '@/i18n';
import { useResource } from '@/hooks/use-resource';
import {
  getRestaurant,
  reactivateRestaurant,
  revealRestaurantPhone,
  reviewRestaurant,
  setRestaurantCommissionRate,
  setRestaurantDeliveryRadius,
  suspendRestaurant,
  undoRestaurantReview,
} from '@/services/admin-restaurants';
import { getRestaurantZones, getZones, setRestaurantZones, type ZoneRow } from '@/services/admin-zones';
import { getRestaurantMenu, setMenuItemAvailability } from '@/services/admin-menu';
import { getRestaurantStats, type RestaurantStats } from '@/services/admin-orders';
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

  // Faz 3.3 / #307: statistics, the radius lever and the menu browser.
  const stats = useResource(id ? `restaurant-stats-${id}` : null, () => getRestaurantStats(id), { staleTimeMs: 60_000 });
  const menuBrowser = useResource(id ? `restaurant-menu-${id}` : null, () => getRestaurantMenu(id), { staleTimeMs: 60_000 });
  const [radiusDraft, setRadiusDraft] = useState<string>('');
  const [radiusBusy, setRadiusBusy] = useState(false);
  const [radiusError, setRadiusError] = useState<string | null>(null);
  // Faz 5.1: the restaurant's zone assignments; empty means the plain radius rule applies.
  const [zonesBusy, setZonesBusy] = useState(false);
  const [zoneError, setZoneError] = useState<string | null>(null);
  const [zoneReason, setZoneReason] = useState('');
  const [availabilityTarget, setAvailabilityTarget] = useState<{ id: string; name: string; next: boolean } | null>(null);
  const [menuBusy, setMenuBusy] = useState(false);
  const [radiusDialogOpen, setRadiusDialogOpen] = useState(false);
  // Faz 5.4: the commission-rate lever, mirroring the radius one.
  const [commissionDraft, setCommissionDraft] = useState<string>('');
  const [commissionBusy, setCommissionBusy] = useState(false);
  const [commissionError, setCommissionError] = useState<string | null>(null);
  const [commissionDialogOpen, setCommissionDialogOpen] = useState(false);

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

  // Faz 5.1: this restaurant's zones and the full zone list (assignment picker).
  const zoneList = useResource(`restaurant-zones-${restaurant.id}`, () => getRestaurantZones(restaurant.id), { staleTimeMs: 30_000 });
  const allZones = useResource('admin-zones', () => getZones(), { staleTimeMs: 30_000 });

  async function reassign(zoneIds: string[]) {
    if (zoneReason.trim().length < 3) {
      setZoneError(t('A reason of at least 3 characters is required'));
      return;
    }
    setZonesBusy(true);
    setZoneError(null);
    try {
      await setRestaurantZones(restaurant.id, zoneIds, zoneReason.trim());
      setZoneReason('');
      await zoneList.revalidate();
    } catch (caught) {
      setZoneError(caught instanceof Error ? caught.message : t('Something went wrong. Please try again.'));
    } finally {
      setZonesBusy(false);
    }
  }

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
          <DetailRow label={t('Trade registry no.')} value={application.tradeRegistryNumber} />
          <DetailRow label={t('Tax identity no. (VKN)')} value={application.vkn} />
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

        <Card testID="restaurant-stats">
          <ThemedText type="heading">{t('Last 7 days')}</ThemedText>
          {stats.data ? (
            stats.data.days.length === 0 ? (
              <ThemedText type="small" themeColor="textSecondary">
                {t('No orders in this period')}
              </ThemedText>
            ) : (
              <View style={styles.statsTable}>
                <View style={styles.statsHead}>
                  <ThemedText type="small" themeColor="textSecondary" style={styles.colDate}>{t('Date')}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary" style={styles.colNum}>{t('Orders')}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary" style={styles.colNum}>{t('Delivered')}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary" style={styles.colNum}>{t('Cancelled')}</ThemedText>
                  <ThemedText type="small" themeColor="textSecondary" style={styles.colNum}>{t('Revenue')}</ThemedText>
                </View>
                {stats.data.days.map((day) => (
                  <View key={day.date} style={styles.statsRow} testID={`restaurant-stats-day-${day.date}`}>
                    <ThemedText type="small" style={styles.colDate}>{day.date.slice(5)}</ThemedText>
                    <ThemedText type="small" style={styles.colNum}>{day.orders}</ThemedText>
                    <ThemedText type="small" style={styles.colNum}>{day.delivered}</ThemedText>
                    <ThemedText type="small" style={styles.colNum}>{day.cancelled}</ThemedText>
                    <ThemedText type="small" style={styles.colNum}>{day.revenue}</ThemedText>
                  </View>
                ))}
                <ThemedText type="small" themeColor="textSecondary" style={styles.prepRow}>
                  {stats.data.avgPrepSeconds === null
                    ? t('Average prep time: no data yet')
                    : t('Average prep time: {n}s', { n: Math.round(stats.data.avgPrepSeconds) })}
                  {' · '}
                  {t('Revenue is order-day based')}
                </ThemedText>
              </View>
            )
          ) : (
            <ThemedText type="small" themeColor="textSecondary">{t('Loading…')}</ThemedText>
          )}
        </Card>

        <Card testID="restaurant-radius">
          <ThemedText type="heading">{t('Delivery radius')}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {t('0.01–50 km; leave empty for the platform default.')}
          </ThemedText>
          <View style={styles.radiusRow}>
            <View style={styles.radiusInput}>
              <FormTextInput
                testID="restaurant-radius-input"
                label={t('Radius (km)')}
                value={radiusDraft === '' && application.deliveryRadiusKm != null ? String(application.deliveryRadiusKm) : radiusDraft}
                onChangeText={setRadiusDraft}
                keyboardType="decimal-pad"
                editable={!radiusBusy}
              />
            </View>
            <AppButton
              testID="restaurant-radius-save"
              title={t('Save')}
              variant="secondary"
              size="sm"
              fullWidth={false}
              loading={radiusBusy}
              onPress={() => setRadiusDialogOpen(true)}
            />
          </View>
          {radiusError ? <ThemedText type="small" style={styles.errorText}>{radiusError}</ThemedText> : null}
        </Card>

        <Card testID="restaurant-commission">
          <ThemedText type="heading">{t('Commission rate')}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {t('0–25 % of the payment; leave empty for the platform default (10 %). Applies to the next charge; existing orders keep their snapshot.')}
          </ThemedText>
          <View style={styles.radiusRow}>
            <View style={styles.radiusInput}>
              <FormTextInput
                testID="restaurant-commission-input"
                label={t('Rate (%)')}
                value={commissionDraft === '' && restaurant.commissionRate != null ? String(restaurant.commissionRate * 100) : commissionDraft}
                onChangeText={setCommissionDraft}
                keyboardType="decimal-pad"
                editable={!commissionBusy}
              />
            </View>
            <AppButton
              testID="restaurant-commission-save"
              title={t('Save')}
              variant="secondary"
              size="sm"
              fullWidth={false}
              loading={commissionBusy}
              onPress={() => setCommissionDialogOpen(true)}
            />
          </View>
          {restaurant.commissionRate == null ? (
            <ThemedText type="small" themeColor="textSecondary">{t('Currently on the platform default.')}</ThemedText>
          ) : null}
          {commissionError ? <ThemedText type="small" style={styles.errorText}>{commissionError}</ThemedText> : null}
        </Card>

        <Card testID="restaurant-zones">
          <ThemedText type="heading">{t('Delivery zones')}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {t('A restaurant assigned to zones is visible only inside those zones; an empty list keeps the radius rule.')}
          </ThemedText>
          {zoneList.data === undefined ? (
            <ThemedText type="small" themeColor="textSecondary">{t('Loading…')}</ThemedText>
          ) : (
            <View style={styles.menuList}>
              {zoneList.data.map((zone) => (
                <View key={zone.id} style={styles.menuItem}>
                  <View style={styles.menuItemStart}>
                    <Badge label={zone.name} tone="neutral" />
                    <ThemedText type="small" themeColor="textSecondary">
                      {t('{fee} TRY · {km} km', { fee: zone.deliveryFee, km: zone.radiusKm })}
                    </ThemedText>
                  </View>
                  <AppButton
                    testID={`restaurant-zone-remove-${zone.name}`}
                    title={t('Remove')}
                    variant="secondary"
                    size="sm"
                    fullWidth={false}
                    disabled={zonesBusy}
                    onPress={() => void reassign(zoneList.data!.filter((z) => z.id !== zone.id).map((z) => z.id))}
                  />
                </View>
              ))}
              {allZones.data
                ?.filter((zone) => !zoneList.data!.some((assigned) => assigned.id === zone.id))
                .map((zone) => (
                  <View key={zone.id} style={styles.menuItem}>
                    <View style={styles.menuItemStart}>
                      <Badge label={zone.name} tone="brand" />
                      <ThemedText type="small" themeColor="textSecondary">
                        {t('{fee} TRY · {km} km', { fee: zone.deliveryFee, km: zone.radiusKm })}
                      </ThemedText>
                    </View>
                    <AppButton
                      testID={`restaurant-zone-add-${zone.name}`}
                      title={t('Assign')}
                      variant="secondary"
                      size="sm"
                      fullWidth={false}
                      disabled={zonesBusy}
                      onPress={() => void reassign([...zoneList.data!.map((z) => z.id), zone.id])}
                    />
                  </View>
                ))}
            </View>
          )}
          <FormTextInput
            testID="restaurant-zone-reason"
            label={t('Reason (audit log)')}
            value={zoneReason}
            onChangeText={setZoneReason}
            editable={!zonesBusy}
          />
          {zoneError ? <ThemedText type="small" style={styles.errorText}>{zoneError}</ThemedText> : null}
        </Card>

        <Card testID="restaurant-menu">
          <ThemedText type="heading">{t('Menu browser')}</ThemedText>
          {menuBrowser.data ? (
            menuBrowser.data.items.length === 0 ? (
              <ThemedText type="small" themeColor="textSecondary">
                {t('No menu items yet')}
              </ThemedText>
            ) : (
              <View style={styles.menuList}>
                {menuBrowser.data.categories.map((category) => (
                  <View key={category.id} style={styles.menuCategory}>
                    <ThemedText type="smallBold">{category.name}</ThemedText>
                    {menuBrowser.data?.items.filter((item) => item.categoryId === category.id).map((item) => (
                      <View key={item.id} style={styles.menuItem} testID={`restaurant-menu-item-${item.id.slice(0, 8)}`}>
                        <View style={styles.menuItemStart}>
                          <ThemedText type="small" numberOfLines={1} style={styles.menuItemName}>{item.name}</ThemedText>
                          <ThemedText type="small" themeColor="textSecondary">{item.price} {t('TRY')}</ThemedText>
                        </View>
                        <AppButton
                          testID={`restaurant-menu-toggle-${item.id.slice(0, 8)}`}
                          title={item.available ? t('Mark sold out') : t('Make available')}
                          variant={item.available ? 'secondary' : 'primary'}
                          size="xs"
                          fullWidth={false}
                          loading={menuBusy}
                          onPress={() => setAvailabilityTarget({ id: item.id, name: item.name, next: !item.available })}
                        />
                      </View>
                    ))}
                  </View>
                ))}
              </View>
            )
          ) : (
            <ThemedText type="small" themeColor="textSecondary">{t('Loading…')}</ThemedText>
          )}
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
        visible={commissionDialogOpen}
        title={t('Change the commission rate?')}
        message={t('The new rate applies to the next charge; existing orders keep their snapshot.')}
        fieldLabel={t('Reason (for the audit log)')}
        confirmLabel={t('Save')}
        onConfirm={(reason) => {
          setCommissionDialogOpen(false);
          const trimmed = commissionDraft.trim();
          const percent = trimmed === '' ? null : parseFloat(trimmed);
          const rate = percent === null ? null : percent / 100;
          if (rate !== null && (isNaN(rate) || rate < 0 || rate > 0.25)) {
            setCommissionError(t('The rate must be between 0 and 25 %.'));
            return;
          }
          setCommissionBusy(true);
          setCommissionError(null);
          setRestaurantCommissionRate(restaurant.id, rate, reason)
            .then(() => {
              setCommissionDraft(trimmed === '' ? '' : String(percent));
              return resource.revalidate();
            })
            .catch((caught: unknown) => setCommissionError(caught instanceof Error ? caught.message : t('Something went wrong. Please try again.')))
            .finally(() => setCommissionBusy(false));
        }}
        onCancel={() => setCommissionDialogOpen(false)}
        testID="restaurant-commission-dialog"
      />
      <ReasonDialog
        visible={radiusDialogOpen}
        title={t('Change the delivery radius?')}
        message={t('The new radius applies to customer searches at once.')}
        fieldLabel={t('Reason (for the audit log)')}
        confirmLabel={t('Save')}
        onConfirm={(reason) => {
          setRadiusDialogOpen(false);
          const trimmed = radiusDraft.trim();
          const km = trimmed === '' ? null : parseFloat(trimmed);
          if (km !== null && (isNaN(km) || km < 0.01 || km > 50)) {
            setRadiusError(t('The radius must be between 0.01 and 50 km.'));
            return;
          }
          setRadiusBusy(true);
          setRadiusError(null);
          setRestaurantDeliveryRadius(restaurant.id, km, reason)
            .then(() => {
              setRadiusDraft(trimmed === '' ? '' : String(km));
              return resource.revalidate();
            })
            .catch((caught: unknown) => setRadiusError(caught instanceof Error ? caught.message : t('Something went wrong. Please try again.')))
            .finally(() => setRadiusBusy(false));
        }}
        onCancel={() => setRadiusDialogOpen(false)}
        testID="restaurant-radius-dialog"
      />
      <ReasonDialog
        visible={availabilityTarget !== null}
        title={availabilityTarget?.next ? t('Make this item available?') : t('Mark this item sold out?')}
        message={availabilityTarget ? t('{name}: the change applies to the customer menu at once.', { name: availabilityTarget.name }) : ''}
        fieldLabel={t('Reason (for the audit log)')}
        confirmLabel={availabilityTarget?.next ? t('Make available') : t('Mark sold out')}
        onConfirm={(reason) => {
          const target = availabilityTarget;
          setAvailabilityTarget(null);
          if (!target) return;
          setMenuBusy(true);
          setMenuItemAvailability(target.id, target.next, reason)
            .then(() => menuBrowser.revalidate())
            .catch((caught: unknown) => setActionError(caught instanceof Error ? caught.message : t('Something went wrong. Please try again.')))
            .finally(() => setMenuBusy(false));
        }}
        onCancel={() => setAvailabilityTarget(null)}
        testID="restaurant-menu-dialog"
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
  statsTable: { gap: Spacing.one, marginTop: Spacing.two },
  statsHead: { flexDirection: 'row', gap: Spacing.one },
  statsRow: { flexDirection: 'row', gap: Spacing.one },
  colDate: { flex: 2 },
  colNum: { flex: 1, textAlign: 'right' },
  prepRow: { marginTop: Spacing.two },
  radiusRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, marginTop: Spacing.two },
  radiusInput: { flex: 1 },
  menuList: { gap: Spacing.three, marginTop: Spacing.two },
  menuCategory: { gap: Spacing.one },
  menuItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  menuItemStart: { flexDirection: 'column', flexShrink: 1 },
  menuItemName: { maxWidth: 200 },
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

