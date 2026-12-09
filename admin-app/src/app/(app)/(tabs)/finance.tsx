import { useMemo, useState } from 'react';
import { Platform, ScrollView, Share, StyleSheet, View } from 'react-native';

import { Badge } from '@/components/ui/badge';
import { AppButton } from '@/components/ui/app-button';
import { Card } from '@/components/ui/card';
import { ErrorState } from '@/components/ui/state-view';
import { Screen, ScreenHeader } from '@/components/ui/screen';
import { Skeleton } from '@/components/ui/skeleton';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { t } from '@/i18n';
import { useResource } from '@/hooks/use-resource';
import {
  getFinanceCouriers,
  getFinanceCouriersCsv,
  getFinanceDaily,
  getFinanceDailyCsv,
  getFinanceRefunds,
  type FinanceDaily,
} from '@/services/admin-finance';
import { formatDate, shortId } from '@/utils/format';

/** The finance office looks at whole weeks; the range picker is a simple day-back selector. */
const RANGE_CHOICES = [7, 14, 31] as const;

function isoDaysAgo(days: number): string {
  return new Date(Date.now() - days * 24 * 3600_000).toISOString();
}

/** Web downloads the file; native hands the text to the OS share sheet (no file dep). */
function offerCsv(filename: string, csv: string): void {
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  } else {
    void Share.share({ title: filename, message: csv });
  }
}

/**
 * Faz 3.3 / #220: the finance views — the daily ledger (paid in, refunded out, net, courier
 * payouts, commission), the refunds with the who and the why, and the couriers' ledger totals.
 * Read-only: acting on money stays in Order 360 (#219). Columns a failing sibling can't answer
 * show an explicit gap, never a zero that looks like one.
 */
export default function FinanceScreen() {
  const [rangeDays, setRangeDays] = useState<number>(7);
  const [downloading, setDownloading] = useState<'daily' | 'couriers' | null>(null);

  const daily = useResource(`finance-daily-${rangeDays}`, () => getFinanceDaily(isoDaysAgo(rangeDays), new Date().toISOString()), {
    staleTimeMs: 30_000,
  });
  const refunds = useResource('finance-refunds', () => getFinanceRefunds(1, 20), { staleTimeMs: 30_000 });
  const couriers = useResource('finance-couriers', () => getFinanceCouriers(1, 20), { staleTimeMs: 30_000 });

  const [fromIso, toIso] = useMemo(() => [isoDaysAgo(rangeDays), new Date().toISOString()] as const, [rangeDays]);

  if (daily.isLoading && !daily.data) {
    return (
      <Screen>
        <ScreenHeader title={t('Finance')} />
        <View style={styles.skeletons}>
          <Skeleton height={72} />
          <Skeleton height={180} />
          <Skeleton height={140} />
        </View>
      </Screen>
    );
  }

  if (daily.error || !daily.data) {
    return (
      <Screen>
        <ScreenHeader title={t('Finance')} />
        <ErrorState error={daily.error} onRetry={daily.revalidate} />
      </Screen>
    );
  }

  const download = async (kind: 'daily' | 'couriers') => {
    setDownloading(kind);
    try {
      const csv =
        kind === 'daily'
          ? await getFinanceDailyCsv(fromIso, toIso)
          : await getFinanceCouriersCsv(fromIso, toIso);
      offerCsv(`${kind === 'daily' ? 'finance-daily' : 'courier-ledger'}-${fromIso.slice(0, 10)}_${toIso.slice(0, 10)}.csv`, csv);
    } finally {
      setDownloading(null);
    }
  };

  const data = daily.data;
  const totals = data.days.reduce(
    (acc, day) => ({
      paidCount: acc.paidCount + day.paidCount,
      gross: acc.gross + parseFloat(day.gross || '0'),
      refunded: acc.refunded + parseFloat(day.refunded || '0'),
      net: acc.net + parseFloat(day.net || '0'),
      courierPayouts: acc.courierPayouts + parseFloat(day.courierPayouts || '0'),
      commission: acc.commission + parseFloat(day.commission || '0'),
    }),
    { paidCount: 0, gross: 0, refunded: 0, net: 0, courierPayouts: 0, commission: 0 },
  );
  const money = (value: number) => value.toFixed(2);

  return (
    <Screen>
      <ScreenHeader title={t('Finance')} subtitle={t('Last {n} days', { n: rangeDays })} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.rangeRow}>
          {RANGE_CHOICES.map((choice) => (
            <AppButton
              key={choice}
              testID={`finance-range-${choice}`}
              title={t('{n} days', { n: choice })}
              variant={choice === rangeDays ? 'primary' : 'secondary'}
              onPress={() => setRangeDays(choice)}
              size="sm"
            />
          ))}
        </View>

        <Card testID="finance-summary">
          <View style={styles.summaryHeader}>
            <ThemedText type="heading">{t('Range total')}</ThemedText>
            <AppButton
              testID="finance-download-daily"
              title={downloading === 'daily' ? t('Downloading…') : t('Download CSV')}
              variant="secondary"
              size="sm"
              loading={downloading === 'daily'}
              disabled={downloading !== null}
              onPress={() => void download('daily')}
            />
          </View>
          <View style={styles.statRow}>
            <MoneyStat testID="finance-total-gross" label={t('Gross volume')} value={`${money(totals.gross)} ${t('TRY')}`} sub={t('{n} orders', { n: totals.paidCount })} />
            <MoneyStat testID="finance-total-refunded" label={t('Refunded')} value={`${money(totals.refunded)} ${t('TRY')}`} />
            <MoneyStat testID="finance-total-net" label={t('Net')} value={`${money(totals.net)} ${t('TRY')}`} />
            <MoneyStat
              testID="finance-total-payouts"
              label={t('Courier payouts')}
              value={data.courierPayoutsAvailable ? `${money(totals.courierPayouts)} ${t('TRY')}` : '—'}
              sub={data.courierPayoutsAvailable ? undefined : t('Currently unavailable')}
            />
            <MoneyStat
              testID="finance-total-commission"
              label={t('Platform commission')}
              value={data.commissionAvailable ? `${money(totals.commission)} ${t('TRY')}` : '—'}
              sub={data.commissionAvailable ? t('Order-day based') : t('Currently unavailable')}
            />
          </View>
        </Card>

        <DailyTable data={data} />

        <Card testID="finance-refunds">
          <ThemedText type="heading">{t('Refunds')}</ThemedText>
          {refunds.data && refunds.data.items.length > 0 ? (
            <View style={styles.list}>
              {refunds.data.items.map((refund) => (
                <View key={refund.id} style={styles.row}>
                  <View style={styles.rowStart}>
                    <ThemedText type="small">{shortId(refund.orderId)}</ThemedText>
                    <Badge label={refund.initiatedBy === 'SUPPORT' ? t('Support') : t('Customer')} tone={refund.initiatedBy === 'SUPPORT' ? 'brand' : 'neutral'} />
                  </View>
                  <View style={styles.rowEnd}>
                    <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={styles.reason}>
                      {refund.reason}
                    </ThemedText>
                    <ThemedText type="small">
                      {refund.amount} {t('TRY')}
                    </ThemedText>
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <ThemedText type="small" themeColor="textSecondary">
              {t('No refunds in this period')}
            </ThemedText>
          )}
        </Card>

        <Card testID="finance-couriers">
          <View style={styles.summaryHeader}>
            <ThemedText type="heading">{t('Courier ledgers')}</ThemedText>
            <AppButton
              testID="finance-download-couriers"
              title={downloading === 'couriers' ? t('Downloading…') : t('Download CSV')}
              variant="secondary"
              size="sm"
              loading={downloading === 'couriers'}
              disabled={downloading !== null}
              onPress={() => void download('couriers')}
            />
          </View>
          {couriers.data && couriers.data.items.length > 0 ? (
            <View style={styles.list}>
              {couriers.data.items.map((courier) => (
                <View key={courier.driverId} style={styles.row}>
                  <ThemedText type="small">{shortId(courier.driverId)}</ThemedText>
                  <View style={styles.rowEnd}>
                    <ThemedText type="small" themeColor="textSecondary">
                      {t('{n} entries', { n: courier.entryCount })}
                    </ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      {t('Pending')}: {courier.pending}
                    </ThemedText>
                    <ThemedText type="small">
                      {courier.balance} {t('TRY')}
                    </ThemedText>
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <ThemedText type="small" themeColor="textSecondary">
              {t('No courier has ledger entries yet')}
            </ThemedText>
          )}
        </Card>
      </ScrollView>
    </Screen>
  );
}

function MoneyStat({ label, value, sub, testID }: { label: string; value: string; sub?: string; testID: string }) {
  return (
    <View testID={testID} style={styles.moneyStat}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="defaultBold">{value}</ThemedText>
      {sub ? (
        <ThemedText type="small" themeColor="textSecondary">
          {sub}
        </ThemedText>
      ) : null}
    </View>
  );
}

function DailyTable({ data }: { data: FinanceDaily }) {
  const cell = (value: string | number | null) => (value === null ? '—' : String(value));
  return (
    <Card testID="finance-daily-table">
      <ThemedText type="heading">{t('Daily ledger')}</ThemedText>
      {data.days.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">
          {t('No movement in this period')}
        </ThemedText>
      ) : (
        <View style={styles.table}>
          <View style={[styles.tableRow, styles.tableHead]} key="head">
            <ThemedText type="small" themeColor="textSecondary" style={styles.colDate}>
              {t('Date')}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={styles.colNum}>
              {t('Gross')}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={styles.colNum}>
              {t('Refunded')}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={styles.colNum}>
              {t('Net')}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={styles.colNum}>
              {t('Couriers')}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={styles.colNum}>
              {t('Commission')}
            </ThemedText>
          </View>
          {data.days.map((day) => (
            <View key={day.date} style={styles.tableRow}>
              <ThemedText type="small" style={styles.colDate}>
                {formatDate(day.date)}
              </ThemedText>
              <ThemedText type="small" style={styles.colNum}>
                {day.gross}
              </ThemedText>
              <ThemedText type="small" style={styles.colNum}>
                {day.refunded}
              </ThemedText>
              <ThemedText type="small" style={styles.colNum}>
                {day.net}
              </ThemedText>
              <ThemedText type="small" style={styles.colNum}>
                {cell(day.courierPayouts)}
              </ThemedText>
              <ThemedText type="small" style={styles.colNum}>
                {cell(day.commission)}
              </ThemedText>
            </View>
          ))}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { gap: Spacing.three, paddingHorizontal: Spacing.four, paddingBottom: Spacing.five },
  skeletons: { gap: Spacing.three, padding: Spacing.four },
  rangeRow: { flexDirection: 'row', gap: Spacing.two },
  summaryHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.two },
  statRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three, marginTop: Spacing.two },
  moneyStat: { gap: Spacing.one, minWidth: 120 },
  table: { gap: Spacing.one, marginTop: Spacing.two },
  tableRow: { flexDirection: 'row', gap: Spacing.one },
  tableHead: { paddingBottom: Spacing.one },
  colDate: { flex: 2 },
  colNum: { flex: 1, textAlign: 'right' },
  list: { gap: Spacing.two, marginTop: Spacing.two },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.two },
  rowStart: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexShrink: 1 },
  rowEnd: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  reason: { maxWidth: 140 },
});
