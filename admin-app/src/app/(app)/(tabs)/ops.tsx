import { ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Circle, Text as SvgText } from 'react-native-svg';

import { Badge } from '@/components/ui/badge';
import { StatCard } from '@/components/stat-card';
import { orderStatusBadge } from '@/components/status-meta';
import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { ErrorState } from '@/components/ui/state-view';
import { Screen, ScreenHeader } from '@/components/ui/screen';
import { Skeleton } from '@/components/ui/skeleton';
import { BrandColors, Spacing } from '@/constants/theme';
import { t } from '@/i18n';
import { useResource } from '@/hooks/use-resource';
import { getOpsBoard, type OpsBoard } from '@/services/admin-ops';
import { formatDateTime, shortId } from '@/utils/format';

/** The board refreshes itself while staff watches (#218). */
const POLL_INTERVAL_MS = 10_000;

/** The map's canvas: positions plotted relative to each other (no tiles, no network). */
const MAP_SIZE = 260;
const MAP_PADDING = 28;

/**
 * Faz 3.2 / #218: the live operations board — attention queues (waiting dispatch, stuck kitchen
 * orders), the road (deliveries and their couriers), the online couriers and their live positions
 * on a dot map. Read-only: acting on what it shows happens through Order 360 (#219).
 */
export default function OpsScreen() {
  // useResource refetches on focus and polls while the screen is focused (#218: a live board).
  const board = useResource('admin-ops-board', () => getOpsBoard(), { pollIntervalMs: POLL_INTERVAL_MS, staleTimeMs: 5_000 });

  if (board.isLoading && !board.data) {
    return (
      <Screen>
        <ScreenHeader title={t('Operations')} />
        <View style={styles.skeletons}>
          <View style={styles.statRow}>
            <Skeleton height={72} />
            <Skeleton height={72} />
            <Skeleton height={72} />
            <Skeleton height={72} />
          </View>
          <Skeleton height={MAP_SIZE} />
          <Skeleton height={120} />
        </View>
      </Screen>
    );
  }

  if (board.error || !board.data) {
    return (
      <Screen>
        <ScreenHeader title={t('Operations')} />
        <ErrorState error={board.error} onRetry={board.revalidate} />
      </Screen>
    );
  }

  const data = board.data;

  return (
    <Screen>
      <ScreenHeader title={t('Operations')} subtitle={formatDateTime(data.generatedAt)} />
      <ScrollView contentContainerStyle={styles.content} refreshControl={undefined}>
        <View style={styles.statRow}>
          <StatCard testID="ops-waiting" label={t('Waiting dispatch')} value={data.counts.waitingDispatch} icon="clock" attention={data.counts.waitingDispatch > 0} />
          <StatCard testID="ops-road" label={t('On the road')} value={data.counts.onTheRoad} icon="delivery" />
          <StatCard testID="ops-kitchen" label={t('Stuck in kitchen')} value={data.counts.kitchenStuck} icon="food" attention={data.counts.kitchenStuck > 0} />
          <StatCard testID="ops-drivers" label={t('Online couriers')} value={data.counts.onlineDrivers} icon="person" />
        </View>

        <CouriersMap board={data} />

        <QueueCard title={t('Waiting dispatch')} testID="ops-waiting-list" empty={t('Nothing waiting: every delivery has a courier')}>
          {data.waitingDispatch.map((row) => (
            <View key={row.deliveryId} style={styles.queueRow}>
              <ThemedText type="small" numberOfLines={1}>
                {row.restaurantName ?? shortId(row.restaurantId)}
              </ThemedText>
              <View style={styles.rowEnd}>
                <ThemedText type="small" themeColor="textSecondary">
                  {t('{n} min', { n: row.waitingMinutes })}
                </ThemedText>
                {row.stuck ? <Badge label={t('Stuck')} tone="danger" /> : null}
              </View>
            </View>
          ))}
        </QueueCard>

        <QueueCard title={t('On the road')} testID="ops-road-list" empty={t('No deliveries on the road')}>
          {data.onTheRoad.map((row) => {
            const status = orderStatusBadge(row.status as never);
            return (
              <View key={row.deliveryId} style={styles.queueRow}>
                <View style={styles.rowStart}>
                  <Badge label={status.label} tone={status.tone} />
                  {row.driverId ? <ThemedText type="small">{shortId(row.driverId)}</ThemedText> : null}
                </View>
                <View style={styles.rowEnd}>
                  {row.assignedMinutes !== null ? (
                    <ThemedText type="small" themeColor="textSecondary">
                      {t('{n} min on the order', { n: row.assignedMinutes })}
                    </ThemedText>
                  ) : null}
                  {row.stuck ? <Badge label={t('Not picked up')} tone="danger" /> : null}
                </View>
              </View>
            );
          })}
        </QueueCard>

        <QueueCard title={t('Stuck in kitchen')} testID="ops-kitchen-list" empty={t('No kitchen order has aged out')}>
          {data.kitchenStuck.map((row) => (
            <View key={row.orderId} style={styles.queueRow}>
              <ThemedText type="small" numberOfLines={1}>
                {row.restaurantName ?? shortId(row.restaurantId)}
              </ThemedText>
              <View style={styles.rowEnd}>
                <ThemedText type="small" themeColor="textSecondary">
                  {t('{n} min in the kitchen', { n: row.stuckMinutes })}
                </ThemedText>
                {row.status === 'PREPARING' ? <Badge label={t('Cooking')} tone="warning" /> : <Badge label={t('Ready')} tone="info" />}
              </View>
            </View>
          ))}
        </QueueCard>

        <QueueCard title={t('Online couriers')} testID="ops-drivers-list" empty={t('No courier is online')}>
          {data.onlineDrivers.map((driver) => (
            <View key={driver.driverId} style={styles.queueRow}>
              <View style={styles.rowStart}>
                <ThemedText type="small">{shortId(driver.driverId)}</ThemedText>
                <Badge label={driver.status === 'BUSY' ? t('Busy') : t('Available')} tone={driver.status === 'BUSY' ? 'brand' : 'success'} />
              </View>
              {driver.activeDeliveryId ? (
                <ThemedText type="small" themeColor="textSecondary">
                  {shortId(driver.activeDeliveryId)}
                </ThemedText>
              ) : null}
            </View>
          ))}
        </QueueCard>
      </ScrollView>
    </Screen>
  );
}

function QueueCard({ title, empty, testID, children }: { title: string; empty: string; testID: string; children: React.ReactNode }) {
  return (
    <Card testID={testID}>
      <ThemedText type="heading">{title}</ThemedText>
      {children ? (
        <View style={styles.queue}>{children}</View>
      ) : (
        <ThemedText type="small" themeColor="textSecondary">
          {empty}
        </ThemedText>
      )}
    </Card>
  );
}

/**
 * The couriers' live positions on one canvas. No street tiles (offline panel): dots are plotted
 * relative to each other within the bounding box of the current reports, labelled by courier —
 * one projection pass, then the dots and their labels.
 */
function CouriersMap({ board }: { board: OpsBoard }) {
  const driverIdByUser = new Map(board.onlineDrivers.map((driver) => [driver.userId, driver.driverId]));
  const reports = board.positions.map((position) => ({
    id: shortId(driverIdByUser.get(position.userId) ?? position.userId),
    latitude: position.latitude,
    longitude: position.longitude,
  }));

  // The projection: fit the bounding box into the canvas; a single report sits in the middle.
  const usable = MAP_SIZE - 2 * MAP_PADDING;
  const span = reports.length
    ? Math.max(
        Math.max(...reports.map((r) => r.latitude)) - Math.min(...reports.map((r) => r.latitude)),
        Math.max(...reports.map((r) => r.longitude)) - Math.min(...reports.map((r) => r.longitude)),
        0.002,
      )
    : 1;
  const projected = reports.map((report) => ({
    ...report,
    x: MAP_PADDING + ((report.longitude - Math.min(...reports.map((r) => r.longitude))) / span) * usable,
    y: MAP_SIZE - MAP_PADDING - ((report.latitude - Math.min(...reports.map((r) => r.latitude))) / span) * usable,
  }));

  return (
    <Card testID="ops-map">
      <ThemedText type="heading">{t('Live positions')}</ThemedText>
      {projected.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          {t('No courier position reported yet')}
        </ThemedText>
      ) : (
        <View style={styles.mapWrap}>
          <Svg width="100%" height={MAP_SIZE} viewBox={`0 0 ${MAP_SIZE} ${MAP_SIZE}`}>
            <Circle cx={MAP_SIZE / 2} cy={MAP_SIZE / 2} r={MAP_SIZE / 2 - 4} fill={BrandColors.primarySoft} />
            {projected.map((point) => (
              <Circle key={`dot-${point.id}`} cx={point.x} cy={point.y} r={5} fill={BrandColors.primary} />
            ))}
            {projected.map((point) => (
              <SvgText key={`label-${point.id}`} x={point.x} y={point.y - 10} fontSize={9} fill={BrandColors.textSecondary} textAnchor="middle">
                {point.id}
              </SvgText>
            ))}
          </Svg>
          <ThemedText type="small" themeColor="textSecondary">
            {t('Relative positions of couriers on the road; refreshes every 10 s.')}
          </ThemedText>
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { gap: Spacing.three, paddingHorizontal: Spacing.four, paddingBottom: Spacing.five },
  skeletons: { gap: Spacing.three, padding: Spacing.four },
  statRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  mapWrap: { gap: Spacing.one, marginTop: Spacing.two },
  queue: { gap: Spacing.two, marginTop: Spacing.two },
  queueRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.two },
  rowStart: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexShrink: 1 },
  rowEnd: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
});
