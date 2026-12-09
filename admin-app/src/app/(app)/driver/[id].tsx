import { useState } from 'react';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import { Badge } from '@/components/ui/badge';
import { AppButton } from '@/components/ui/app-button';
import { Card } from '@/components/ui/card';
import { ErrorState } from '@/components/ui/state-view';
import { Screen, ScreenHeader } from '@/components/ui/screen';
import { Skeleton } from '@/components/ui/skeleton';
import { ThemedText } from '@/components/themed-text';
import { driverStatusBadge, driverVerificationBadge } from '@/components/status-meta';
import { Spacing } from '@/constants/theme';
import { t } from '@/i18n';
import { useResource } from '@/hooks/use-resource';
import { formatDate, formatDateTime, shortId } from '@/utils/format';
import {
  getDriverDetail,
  getDriverDocumentUrl,
  type DriverDocumentType,
  type DriverDocumentView,
} from '@/services/admin-drivers';

/** The five documents, named for people (#207). */
const DOCUMENT_LABELS: Record<DriverDocumentType, string> = {
  'national-id-front': 'National ID (front)',
  'national-id-back': 'National ID (back)',
  'driving-licence': 'Driving licence',
  'vehicle-licence': 'Vehicle licence',
  selfie: 'Selfie',
};

/** One document row: opens the 5-minute URL in the browser; every open is recorded (#323). */
function DocumentButton({
  document: doc,
  opening,
  onOpen,
}: {
  document: DriverDocumentView;
  opening: boolean;
  onOpen: (doc: DriverDocumentView) => void;
}) {
  return (
    <AppButton
      testID={`driver-document-${doc.type}`}
      title={`${t(DOCUMENT_LABELS[doc.type])} · v${doc.version} · ${doc.contentType}`}
      variant="secondary"
      size="sm"
      loading={opening}
      onPress={() => onOpen(doc)}
    />
  );
}

/** Faz 3.6 / #323: the driver page — identity, application, and the documents viewer. */
export default function DriverDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const detail = useResource(`admin-driver-${id}`, () => getDriverDetail(id));
  const [openingType, setOpeningType] = useState<DriverDocumentType | null>(null);
  const [openError, setOpenError] = useState<string | null>(null);

  async function openDocument(doc: DriverDocumentView) {
    setOpenError(null);
    setOpeningType(doc.type);
    try {
      const read = await getDriverDocumentUrl(id, doc.type);
      await Linking.openURL(read.url);
    } catch (caught) {
      setOpenError(caught instanceof Error ? caught.message : t('Something went wrong. Please try again.'));
    } finally {
      setOpeningType(null);
    }
  }

  if (detail.isLoading) {
    return (
      <Screen>
        <ScreenHeader title={t('Driver')} showBack />
        <View style={styles.skeletons}>
          <Skeleton height={110} />
          <Skeleton height={150} />
          <Skeleton height={130} />
        </View>
      </Screen>
    );
  }

  if (detail.error || !detail.data) {
    return (
      <Screen>
        <ScreenHeader title={t('Driver')} showBack />
        <ErrorState error={detail.error} onRetry={detail.revalidate} />
      </Screen>
    );
  }

  const { driver, application, summary } = detail.data;
  const status = driverStatusBadge(driver.status);
  const verification = driverVerificationBadge(driver.verificationStatus);

  return (
    <Screen>
      <ScreenHeader title={t('Driver')} showBack />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {openError ? <ThemedText type="small" style={styles.errorText}>{openError}</ThemedText> : null}

        <Card testID="driver-detail-card">
          <View style={styles.headRow}>
            <View style={styles.headText}>
              <ThemedText type="smallBold">{driver.fullName ?? t('Unknown driver')}</ThemedText>
              <ThemedText type="caption" themeColor="textSecondary">
                {driver.vehicleType} · {driver.licensePlate} · {shortId(driver.id)}
              </ThemedText>
            </View>
            <View style={styles.badgeColumn}>
              <Badge label={status.label} tone={status.tone} />
              <Badge label={verification.label} tone={verification.tone} />
            </View>
          </View>
          <View style={styles.factGrid}>
            <ThemedText type="caption">
              {t('National ID: {digits}', { digits: application.nationalIdLast4 ? `••••${application.nationalIdLast4}` : t('Not set') })}
            </ThemedText>
            <ThemedText type="caption">
              {t('Driving licence expiry: {when}', { when: application.drivingLicenceExpiresOn ? formatDate(application.drivingLicenceExpiresOn) : t('Not set') })}
            </ThemedText>
            <ThemedText type="caption">
              {t('Vehicle licence expiry: {when}', { when: application.vehicleLicenceExpiresOn ? formatDate(application.vehicleLicenceExpiresOn) : t('Not set') })}
            </ThemedText>
            {summary ? (
              <ThemedText type="caption">
                {t('Balance: {amount} · rating {rating} ({count})', {
                  amount: `${summary.earnings.balance} ${summary.earnings.currency}`,
                  rating: summary.rating.average,
                  count: summary.rating.count,
                })}
              </ThemedText>
            ) : null}
          </View>
        </Card>

        <Card testID="driver-application-card">
          <ThemedText type="heading">{t('Application')}</ThemedText>
          <View style={styles.factGrid}>
            <ThemedText type="caption">
              {t('Status: {status}', { status: application.status })}
            </ThemedText>
            <ThemedText type="caption">
              {t('Submitted: {when}', { when: application.submittedAt ? formatDateTime(application.submittedAt) : t('Not set') })}
            </ThemedText>
            {application.lastReview ? (
              <ThemedText type="caption">
                {t('Last review: {decision} at {when}', { decision: application.lastReview.decision, when: formatDateTime(application.lastReview.at) })}
              </ThemedText>
            ) : null}
            {application.lastReview?.note ? (
              <ThemedText type="caption" themeColor="textSecondary">
                {t('Note: {note}', { note: application.lastReview.note })}
              </ThemedText>
            ) : null}
          </View>
        </Card>

        <Card testID="driver-documents-card">
          <ThemedText type="heading">{t('Documents')}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {t('Each view opens a link that works for 5 minutes; every view is recorded.')}
          </ThemedText>
          <View style={styles.documentList}>
            {application.documents.length > 0 ? (
              application.documents.map((doc) => (
                <DocumentButton key={doc.type} document={doc} opening={openingType === doc.type} onOpen={(d) => void openDocument(d)} />
              ))
            ) : (
              <ThemedText type="caption" themeColor="textSecondary">{t('No documents uploaded yet.')}</ThemedText>
            )}
            {application.missingDocuments.length > 0 ? (
              <ThemedText type="caption" style={styles.missingText}>
                {t('Missing: {types}', { types: application.missingDocuments.map((type) => t(DOCUMENT_LABELS[type])).join(', ') })}
              </ThemedText>
            ) : null}
          </View>
        </Card>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: Spacing.three, padding: Spacing.three },
  skeletons: { gap: Spacing.two, padding: Spacing.three },
  errorText: { color: '#b3261e' },
  headRow: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.two },
  headText: { flexDirection: 'column', flexShrink: 1, gap: 2 },
  badgeColumn: { flexDirection: 'column', alignItems: 'flex-end', gap: Spacing.one },
  factGrid: { gap: Spacing.one, marginTop: Spacing.two },
  documentList: { gap: Spacing.two, marginTop: Spacing.two },
  missingText: { marginTop: Spacing.one },
});
