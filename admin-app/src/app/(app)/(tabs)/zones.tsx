import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import { AppButton } from '@/components/ui/app-button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { FormTextInput } from '@/components/ui/form-text-input';
import { InlineAlert } from '@/components/ui/inline-alert';
import { ErrorState } from '@/components/ui/state-view';
import { Screen, ScreenHeader } from '@/components/ui/screen';
import { Skeleton } from '@/components/ui/skeleton';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { t } from '@/i18n';
import { useResource } from '@/hooks/use-resource';
import { ApiError } from '@/services/api';
import { getZones, createZone, updateZone, deleteZone, type ZoneRow, type ZoneDraft } from '@/services/admin-zones';

/** Faz 5.1: the delivery-zones module. Zones are circles with their own TRY fee; a restaurant
 * assigned to ≥1 zone is visible only inside those zones. Every mutation carries an audit
 * reason (ADR 002); deleting is refused while restaurants are still assigned. */
export default function ZonesScreen() {
  const zones = useResource('admin-zones', () => getZones(), { staleTimeMs: 30_000 });
  const [editing, setEditing] = useState<ZoneRow | 'new' | null>(null);

  const refresh = zones.revalidate;

  const remove = useCallback(
    async (zone: ZoneRow) => {
      // The reason is required (ADR 002); the dialog below collects it.
      setEditing(null);
      setReason('');
      setDeleting(zone);
    },
    [],
  );

  const [deleting, setDeleting] = useState<ZoneRow | null>(null);
  const [reason, setReason] = useState('');

  if (zones.isLoading && !zones.data) {
    return (
      <Screen>
        <ScreenHeader title={t('Zones')} />
        <View style={styles.skeletons}>
          <Skeleton height={180} />
          <Skeleton height={180} />
        </View>
      </Screen>
    );
  }

  if (zones.error || !zones.data) {
    return (
      <Screen>
        <ScreenHeader title={t('Zones')} />
        <ErrorState error={zones.error} onRetry={refresh} />
      </Screen>
    );
  }

  const rows = zones.data;

  return (
    <Screen>
      <ScreenHeader title={t('Zones')} subtitle={t('{n} zones', { n: rows.length })} />
      <View style={styles.headerRow}>
        <AppButton testID="zone-new" title={t('New zone')} size="sm" onPress={() => { setEditing('new'); setReason(''); }} />
      </View>
      <FlatList
        data={rows}
        keyExtractor={(zone) => zone.id}
        contentContainerStyle={styles.content}
        ListEmptyComponent={
          <Card testID="zone-empty">
            <ThemedText type="default">{t('No zones yet. Create the first delivery area with its own fee.')}</ThemedText>
          </Card>
        }
        renderItem={({ item }) => (
          <Card testID={`zone-${item.name}`}>
            <View style={styles.rowTop}>
              <ThemedText type="heading">{item.name}</ThemedText>
              <Badge label={item.isActive ? t('Active') : t('Paused')} tone={item.isActive ? 'success' : 'neutral'} />
            </View>
            <View style={styles.statRow}>
              <ZoneStat label={t('Fee')} value={`${item.deliveryFee} ${t('TRY')}`} />
              <ZoneStat label={t('Radius')} value={t('{n} km', { n: item.radiusKm })} />
              <ZoneStat label={t('Centre')} value={`${item.latitude.toFixed(4)}, ${item.longitude.toFixed(4)}`} />
              <ZoneStat label={t('Restaurants')} value={String(item.restaurantCount)} />
            </View>
            <View style={styles.rowActions}>
              <AppButton
                testID={`zone-edit-${item.name}`}
                title={t('Edit')}
                variant="secondary"
                size="sm"
                onPress={() => { setEditing(item); setReason(''); }}
              />
              <AppButton
                testID={`zone-delete-${item.name}`}
                title={t('Delete')}
                variant="danger"
                size="sm"
                disabled={item.restaurantCount > 0}
                onPress={() => void remove(item)}
              />
              {item.restaurantCount > 0 ? (
                <ThemedText type="small" themeColor="textSecondary">
                  {t('Move the {n} assigned restaurant(s) first', { n: item.restaurantCount })}
                </ThemedText>
              ) : null}
            </View>
          </Card>
        )}
      />

      {editing !== null ? (
        <ZoneForm
          zone={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            await refresh();
          }}
        />
      ) : null}

      {deleting !== null ? (
        <DeleteDialog
          zone={deleting}
          reason={reason}
          onReason={setReason}
          onCancel={() => setDeleting(null)}
          onConfirm={async () => {
            await deleteZone(deleting.id, reason);
            setDeleting(null);
            setReason('');
            await refresh();
          }}
        />
      ) : null}
    </Screen>
  );
}

/** One read-only figure on the zone card. */
function ZoneStat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText type="default">{value}</ThemedText>
    </View>
  );
}

/** Create (zone=null) or edit (zone set) a zone. Every save needs the audit reason. */
function ZoneForm({ zone, onClose, onSaved }: { zone: ZoneRow | null; onClose: () => void; onSaved: () => Promise<void> }) {
  const [name, setName] = useState(zone?.name ?? '');
  const [latitude, setLatitude] = useState(zone ? String(zone.latitude) : '41.0082');
  const [longitude, setLongitude] = useState(zone ? String(zone.longitude) : '28.9784');
  const [radiusKm, setRadiusKm] = useState(zone ? String(zone.radiusKm) : '3');
  const [deliveryFee, setDeliveryFee] = useState(zone ? String(Number(zone.deliveryFee)) : '29.90');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const parseNumber = (raw: string): number | null => {
    const value = Number(raw.replace(',', '.'));
    return Number.isFinite(value) ? value : null;
  };

  const save = async () => {
    setError(null);
    const lat = parseNumber(latitude);
    const lng = parseNumber(longitude);
    const radius = parseNumber(radiusKm);
    const fee = parseNumber(deliveryFee);
    if (!name.trim()) return setError(t('Zone name is required'));
    if (lat === null || lng === null) return setError(t('Centre coordinates are required'));
    if (radius === null || radius < 0.1 || radius > 30) return setError(t('Radius must be between 0.1 and 30 km'));
    if (fee === null || fee < 0 || fee > 500) return setError(t('Fee must be between 0 and 500 TRY'));
    if (reason.trim().length < 3) return setError(t('A reason of at least 3 characters is required'));
    setSaving(true);
    try {
      const draft: ZoneDraft = { name: name.trim(), latitude: lat, longitude: lng, radiusKm: radius, deliveryFee: fee, reason: reason.trim() };
      if (zone === null) {
        await createZone(draft);
      } else {
        await updateZone(zone.id, draft);
      }
      await onSaved();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : t('Something went wrong.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card testID={zone === null ? 'zone-form-new' : 'zone-form-edit'}>
      <ThemedText type="heading">{zone === null ? t('New zone') : t('Edit zone')}</ThemedText>
      <View style={styles.formGrid}>
        <FormTextInput label={t('Zone name')} value={name} onChangeText={setName} placeholder="Kadıköy" />
        <View style={styles.formPair}>
          <FormTextInput label={t('Latitude')} value={latitude} onChangeText={setLatitude} keyboardType="decimal-pad" />
          <FormTextInput label={t('Longitude')} value={longitude} onChangeText={setLongitude} keyboardType="decimal-pad" />
        </View>
        <View style={styles.formPair}>
          <FormTextInput label={t('Radius (km)')} value={radiusKm} onChangeText={setRadiusKm} keyboardType="decimal-pad" />
          <FormTextInput label={t('Delivery fee (TRY)')} value={deliveryFee} onChangeText={setDeliveryFee} keyboardType="decimal-pad" />
        </View>
        <FormTextInput label={t('Reason (audit log)')} value={reason} onChangeText={setReason} placeholder={t('Why, for the audit log')} />
      </View>
      {error !== null ? <InlineAlert testID="zone-form-error" tone="danger" message={error} /> : null}
      <View style={styles.rowActions}>
        <AppButton title={t('Cancel')} variant="secondary" size="sm" onPress={onClose} disabled={saving} />
        <AppButton testID="zone-form-save" title={t('Save')} size="sm" loading={saving} onPress={() => void save()} />
      </View>
    </Card>
  );
}

/** The delete confirmation; collects the required audit reason. */
function DeleteDialog({ zone, reason, onReason, onCancel, onConfirm }: {
  zone: ZoneRow;
  reason: string;
  onReason: (value: string) => void;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const confirm = async () => {
    setError(null);
    if (reason.trim().length < 3) return setError(t('A reason of at least 3 characters is required'));
    setBusy(true);
    try {
      await onConfirm();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : t('Something went wrong.'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card testID="zone-delete-dialog">
      <ThemedText type="heading">{t('Delete zone')}</ThemedText>
      <ThemedText type="default">
        {t('Delete "{name}"? Restaurants assigned to it must be moved first.', { name: zone.name })}
      </ThemedText>
      <FormTextInput label={t('Reason (audit log)')} value={reason} onChangeText={onReason} />
      {error !== null ? <InlineAlert tone="danger" message={error} /> : null}
      <View style={styles.rowActions}>
        <AppButton title={t('Cancel')} variant="secondary" size="sm" onPress={onCancel} disabled={busy} />
        <AppButton testID="zone-delete-confirm" title={t('Delete')} variant="danger" size="sm" loading={busy} onPress={() => void confirm()} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: Spacing.three },
  content: { gap: Spacing.three, paddingBottom: Spacing.five },
  skeletons: { gap: Spacing.three, padding: Spacing.three },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.four },
  stat: { minWidth: 80 },
  rowActions: { flexDirection: 'row', gap: Spacing.one, alignItems: 'center', flexWrap: 'wrap', marginTop: Spacing.one },
  formGrid: { gap: Spacing.one, marginTop: Spacing.one },
  formPair: { flexDirection: 'row', gap: Spacing.one },
});
