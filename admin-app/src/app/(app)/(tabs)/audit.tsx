import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AdminListScreen } from '@/components/admin-list-screen';
import { AppButton } from '@/components/ui/app-button';
import { Card } from '@/components/ui/card';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { t } from '@/i18n';
import { useAdminList } from '@/hooks/use-admin-list';
import { listAuditEvents, type AuditEvent } from '@/services/admin-audit';
import { FormTextInput } from '@/components/ui/form-text-input';
import { formatDateTime, shortId } from '@/utils/format';

/** The audit target types the backend filters by; the first chip (All) clears the filter. */
const TARGET_TYPES = ['ALL', 'USER', 'DRIVER', 'RESTAURANT', 'ORDER', 'DELIVERY', 'PAYMENT', 'MENU_ITEM', 'STAFF'] as const;

/** Faz 3.5 / #216: the append-only staff action log (#213) — now with the filters the backend already spoke. */
export default function AuditScreen() {
  const [targetTypeDraft, setTargetTypeDraft] = useState<(typeof TARGET_TYPES)[number]>('ALL');
  const [actionDraft, setActionDraft] = useState('');
  const [actorDraft, setActorDraft] = useState('');
  const [targetDraft, setTargetDraft] = useState('');

  const [applied, setApplied] = useState({ targetType: 'ALL', action: '', actorId: '', targetId: '' });

  const fetchPage = useMemo(
    () => (page: number, limit: number) =>
      listAuditEvents({
        page,
        limit,
        ...(applied.targetType !== 'ALL' ? { targetType: applied.targetType } : {}),
        ...(applied.action !== '' ? { action: applied.action.trim() } : {}),
        ...(applied.actorId !== '' ? { actorId: applied.actorId.trim() } : {}),
        ...(applied.targetId !== '' ? { targetId: applied.targetId.trim() } : {}),
      }),
    [applied],
  );

  const list = useAdminList('admin-audit', fetchPage);

  return (
    <View style={styles.wrap}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow} keyboardShouldPersistTaps="handled">
        {TARGET_TYPES.map((type) => (
          <Pressable
            key={type}
            onPress={() => setTargetTypeDraft(type)}
            style={[styles.chip, targetTypeDraft === type && styles.chipOn]}
            testID={`audit-filter-type-${type}`}
          >
            <ThemedText type="caption" style={targetTypeDraft === type ? styles.chipTextOn : undefined}>
              {type === 'ALL' ? t('All types') : type}
            </ThemedText>
          </Pressable>
        ))}
      </ScrollView>
      <Card testID="audit-filters" style={styles.filterCard}>
        <View style={styles.filterRow}>
          <View style={styles.filterField}>
            <FormTextInput label={t('Action')} value={actionDraft} onChangeText={setActionDraft} autoCapitalize="none" placeholder="order.cancel" />
          </View>
          <View style={styles.filterField}>
            <FormTextInput label={t('Actor id')} value={actorDraft} onChangeText={setActorDraft} autoCapitalize="none" />
          </View>
          <View style={styles.filterField}>
            <FormTextInput label={t('Target id')} value={targetDraft} onChangeText={setTargetDraft} autoCapitalize="none" />
          </View>
          <AppButton
            title={t('Apply')}
            variant="secondary"
            size="sm"
            fullWidth={false}
            onPress={() => {
              setApplied({ targetType: targetTypeDraft, action: actionDraft, actorId: actorDraft, targetId: targetDraft });
              list.refresh();
            }}
            testID="audit-filter-apply"
          />
        </View>
      </Card>
      <AdminListScreen<AuditEvent>
        title={t('Audit log')}
        testID="audit"
        rows={list.items}
        rowKey={(row) => row.id}
        columns={[
          { key: 'when', label: t('When'), render: (row) => formatDateTime(row.occurredAt) },
          { key: 'actor', label: t('Actor'), grow: 2, render: (row) => row.actorEmail ?? shortId(row.actorId) },
          { key: 'action', label: t('Action'), render: (row) => row.action },
          { key: 'target', label: t('Target'), grow: 2, render: (row) => `${row.targetType} ${shortId(row.targetId)}` },
          { key: 'reason', label: t('Reason'), grow: 2, render: (row) => row.reason || t('Not set') },
        ]}
        loading={list.loading}
        loadingMore={list.loadingMore}
        hasMore={list.hasMore}
        total={list.total}
        onLoadMore={list.loadMore}
        error={list.error}
        onRetry={list.refresh}
        emptyTitle={t('No audit events found')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  chipRow: { gap: Spacing.one, paddingHorizontal: Spacing.three, paddingTop: Spacing.two },
  chip: { borderWidth: 1, borderColor: '#ccc', borderRadius: 999, paddingHorizontal: Spacing.two, paddingVertical: Spacing.one },
  chipOn: { borderColor: '#0a7ea4', backgroundColor: 'rgba(10,126,164,0.12)' },
  chipTextOn: { color: '#0a7ea4' },
  filterCard: { marginHorizontal: Spacing.three, marginTop: Spacing.two },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, alignItems: 'flex-end' },
  filterField: { flex: 1, minWidth: 140 },
});
