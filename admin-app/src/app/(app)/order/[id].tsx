import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Badge } from '@/components/ui/badge';
import { ReasonDialog } from '@/components/reason-dialog';
import { orderStatusBadge } from '@/components/status-meta';
import { ThemedText } from '@/components/themed-text';
import { AppButton } from '@/components/ui/app-button';
import { Card } from '@/components/ui/card';
import { ErrorState } from '@/components/ui/state-view';
import { Screen, ScreenHeader } from '@/components/ui/screen';
import { Skeleton } from '@/components/ui/skeleton';
import { BrandColors, Spacing } from '@/constants/theme';
import { t } from '@/i18n';
import { useResource } from '@/hooks/use-resource';
import {
  addOrderNote,
  cancelOrder,
  getOrder,
  getOrderTimeline,
  redeliverOrder,
  type OrderTimelineEntry,
} from '@/services/admin-orders';
import { getPaymentByOrder, refundPayment, type AdminPaymentView } from '@/services/admin-payments';
import { formatDateTime, formatMoney, shortId } from '@/utils/format';

/** Who or what did it,, as the timeline shows the pair. */
function actorOf(entry: OrderTimelineEntry): string {
  if (!entry.actorId) return t('System');
  if (entry.actorId.startsWith('system:')) return entry.actorId.slice('system:'.length);
  if (entry.actorRole === 'ADMIN') return `${t('Support')} · ${shortId(entry.actorId)}`;
  return `${entry.actorRole ?? ''} · ${shortId(entry.actorId)}`;
}

/**
 * Faz 3.1 / Order 360 (#217 + #219): the order, its money and its timeline on one screen, with the
 * support actions — every one asks for a reason (it goes to the audit log and the timeline).
 */
export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const order = useResource(id ? `admin-order-${id}` : null, () => getOrder(id), { pollIntervalMs: 15_000 });
  const timeline = useResource(id ? `admin-order-${id}-timeline` : null, () => getOrderTimeline(id), { pollIntervalMs: 15_000 });
  const payment = useResource<AdminPaymentView | null>(id ? `admin-order-${id}-payment` : null, () =>
    getPaymentByOrder(id).catch(() => null),
  );

  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState<'cancel' | 'redeliver' | 'refund' | 'note' | null>(null);

  if (order.isLoading) {
    return (
      <Screen>
        <ScreenHeader title={t('Order')} showBack />
        <View style={styles.skeletons}>
          <Skeleton height={80} />
          <Skeleton height={140} />
          <Skeleton height={200} />
        </View>
      </Screen>
    );
  }

  if (order.error || !order.data) {
    return (
      <Screen>
        <ScreenHeader title={t('Order')} showBack />
        <ErrorState error={order.error} onRetry={order.revalidate} />
      </Screen>
    );
  }

  const detail = order.data;
  const badge = orderStatusBadge(detail.status);
  const canCancel = !['CANCELLED', 'DELIVERED', 'FAILED'].includes(detail.status);
  const canRedeliver = detail.status === 'DRIVER_ASSIGNED';
  const canRefund = payment.data?.payment.status === 'COMPLETED' && payment.data.refund === null;

  async function refreshAll() {
    await Promise.all([order.revalidate(), timeline.revalidate(), payment.revalidate()]);
  }

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setActionError(null);
    try {
      await action();
      await refreshAll();
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : t('Something went wrong. Please try again.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <ScreenHeader title={`${t('Order')} ${shortId(detail.id)}`} subtitle={formatDateTime(detail.createdAt)} showBack right={<Badge label={badge.label} tone={badge.tone} />} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {actionError ? <ThemedText type="small" style={styles.errorText}>{actionError}</ThemedText> : null}

        <Card>
          <ThemedText type="heading">{t('Order summary')}</ThemedText>
          <View style={styles.factGrid}>
            <View style={styles.fact}>
              <ThemedText type="small" themeColor="textSecondary">{t('Customer')}</ThemedText>
              <ThemedText>{shortId(detail.customerId)}</ThemedText>
            </View>
            <View style={styles.fact}>
              <ThemedText type="small" themeColor="textSecondary">{t('Restaurant')}</ThemedText>
              <ThemedText>{shortId(detail.restaurantId)}</ThemedText>
            </View>
            <View style={styles.fact}>
              <ThemedText type="small" themeColor="textSecondary">{t('Total')}</ThemedText>
              <ThemedText>{formatMoney(detail.totalAmount)}</ThemedText>
            </View>
            <View style={styles.fact}>
              <ThemedText type="small" themeColor="textSecondary">{t('Delivery fee')}</ThemedText>
              <ThemedText>{detail.deliveryFee ? formatMoney(detail.deliveryFee) : '—'}</ThemedText>
            </View>
          </View>
          {detail.deliveryAddress ? (
            <ThemedText type="small" themeColor="textSecondary">
              {t('Delivery address')}: {detail.deliveryAddress}
            </ThemedText>
          ) : null}
          {detail.items.map((item, index) => (
            <ThemedText key={`${item.name}-${index}`} type="small">
              {item.quantity}× {item.name} · {formatMoney(item.price)}
            </ThemedText>
          ))}
          {detail.cancellationReason ? (
            <ThemedText type="small" style={styles.errorText}>
              {t('Cancelled')}: {detail.cancellationReason}
            </ThemedText>
          ) : null}
        </Card>

        <Card>
          <ThemedText type="heading">{t('Payment')}</ThemedText>
          {payment.isLoading ? (
            <ThemedText type="small" themeColor="textSecondary">{t('Loading…')}</ThemedText>
          ) : payment.data?.payment ? (
            <View>
              <ThemedText type="small" themeColor="textSecondary">
                {t('Status')}: {payment.data.payment.status} · {formatMoney(payment.data.payment.amount)}
              </ThemedText>
              {payment.data.refund ? (
                <ThemedText type="small" themeColor="textSecondary">
                  {t('Refunded')} · {formatMoney(payment.data.refund.amount)} · {payment.data.refund.reason ?? ''}
                </ThemedText>
              ) : null}
            </View>
          ) : (
            <ThemedText type="small" themeColor="textSecondary">{t('No payment yet')}</ThemedText>
          )}
        </Card>

        <Card>
          <ThemedText type="heading">{t('Support actions')}</ThemedText>
          <View style={styles.actionRow}>
            {canCancel ? (
              <AppButton testID="order-cancel" title={t('Cancel order')} variant="danger" size="sm" fullWidth={false} disabled={busy} onPress={() => setDialog('cancel')} />
            ) : null}
            {canRedeliver ? (
              <AppButton testID="order-redeliver" title={t('Re-dispatch')} variant="secondary" size="sm" fullWidth={false} disabled={busy} onPress={() => setDialog('redeliver')} />
            ) : null}
            {canRefund ? (
              <AppButton testID="order-refund" title={t('Refund')} variant="secondary" size="sm" fullWidth={false} disabled={busy} onPress={() => setDialog('refund')} />
            ) : null}
            <AppButton testID="order-note" title={t('Add note')} variant="ghost" size="sm" fullWidth={false} disabled={busy} onPress={() => setDialog('note')} />
          </View>
          <ThemedText type="small" themeColor="textSecondary">
            {t('Every support action is recorded with your name and its reason.')}
          </ThemedText>
        </Card>

        <Card>
          <ThemedText type="heading">{t('Timeline')}</ThemedText>
          {timeline.isLoading && !timeline.data ? (
            <ThemedText type="small" themeColor="textSecondary">{t('Loading…')}</ThemedText>
          ) : (
            (timeline.data ?? []).map((entry) => (
              <View key={entry.id} style={styles.timelineRow}>
                <ThemedText type="small" themeColor="textSecondary">
                  {formatDateTime(entry.createdAt)} · {actorOf(entry)}
                </ThemedText>
                {entry.kind === 'NOTE' ? (
                  <ThemedText type="small">{t('Note')}: {entry.note}</ThemedText>
                ) : (
                  <ThemedText type="small">
                    {entry.toStatus ? `${entry.fromStatus ?? '—'} → ${entry.toStatus}` : ''} {entry.reason ? `· ${entry.reason}` : ''}
                  </ThemedText>
                )}
              </View>
            ))
          )}
        </Card>
      </ScrollView>

      <ReasonDialog
        visible={dialog === 'cancel'}
        title={t('Cancel order')}
        message={t('The customer is refunded and the courier is released and compensated. This cannot be undone.')}
        fieldLabel={t('Reason')}
        confirmLabel={t('Cancel order')}
        destructive
        onConfirm={(reason) => {
          setDialog(null);
          void run(() => cancelOrder(detail.id, reason));
        }}
        onCancel={() => setDialog(null)}
        testID="order-cancel-dialog"
      />
      <ReasonDialog
        visible={dialog === 'redeliver'}
        title={t('Re-dispatch')}
        message={t('The assigned courier is released and the order returns to the dispatch queue for a new courier.')}
        fieldLabel={t('Reason')}
        confirmLabel={t('Re-dispatch')}
        onConfirm={(reason) => {
          setDialog(null);
          void run(() => redeliverOrder(detail.id, reason));
        }}
        onCancel={() => setDialog(null)}
        testID="order-redeliver-dialog"
      />
      <ReasonDialog
        visible={dialog === 'refund'}
        title={t('Refund')}
        message={t('The whole payment is refunded to the customer through the payment provider.')}
        fieldLabel={t('Reason')}
        confirmLabel={t('Refund')}
        onConfirm={(reason) => {
          setDialog(null);
          const paymentId = payment.data?.payment.id;
          if (paymentId) void run(() => refundPayment(paymentId, reason));
        }}
        onCancel={() => setDialog(null)}
        testID="order-refund-dialog"
      />
      <ReasonDialog
        visible={dialog === 'note'}
        title={t('Add note')}
        message={t('Notes stay internal: only staff sees them, on the order timeline.')}
        fieldLabel={t('Note')}
        confirmLabel={t('Add note')}
        maxLength={1000}
        onConfirm={(note) => {
          setDialog(null);
          void run(() => addOrderNote(detail.id, note));
        }}
        onCancel={() => setDialog(null)}
        testID="order-note-dialog"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: Spacing.three, paddingHorizontal: Spacing.four, paddingBottom: Spacing.five },
  skeletons: { gap: Spacing.three, padding: Spacing.four },
  factGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.four },
  fact: { minWidth: 140, gap: Spacing.one },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, marginBottom: Spacing.two },
  timelineRow: { gap: Spacing.one, paddingVertical: Spacing.one },
  errorText: { color: BrandColors.danger },
});
