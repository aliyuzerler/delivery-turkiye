import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { DataTable, type DataTableColumn } from '@/components/data-table';
import { AppButton } from '@/components/ui/app-button';
import { Icon } from '@/components/ui/icon';
import { Screen, ScreenHeader } from '@/components/ui/screen';
import { SkeletonList } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/ui/state-view';
import { BrandColors, FontFamily, Layout, Radius, Spacing } from '@/constants/theme';
import { t } from '@/i18n';

export type ListFilter = {
  key: string;
  label: string;
};

type AdminListScreenProps<T> = {
  title: string;
  subtitle?: string;
  filters?: ListFilter[];
  activeFilter?: string;
  onFilter?: (key: string) => void;
  /** Optional free-text search; debounced by 400 ms. */
  search?: (value: string) => void;
  searchPlaceholder?: string;
  columns: DataTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  onRowPress?: (row: T) => void;
  loading?: boolean;
  loadingMore?: boolean;
  hasMore?: boolean;
  total?: number;
  onLoadMore?: () => void;
  error?: unknown;
  onRetry?: () => void;
  emptyTitle: string;
  testID: string;
};

/**
 * The shared shape of the admin list screens: a header, filter chips, an optional search box, the
 * table, and the footer with the shown count and a Load more button. Loading, error and empty
 * states draw the kit's skeleton, error view and empty view.
 */
export function AdminListScreen<T>(props: AdminListScreenProps<T>) {
  const [searchText, setSearchText] = useState('');
  const searching = Boolean(props.search);

  // Debounced search: typing settles for 400 ms before the list reloads.
  useEffect(() => {
    if (!props.search) return;
    const timer = setTimeout(() => props.search?.(searchText.trim()), 400);
    return () => clearTimeout(timer);
  }, [searchText, props.search]);

  return (
    <Screen>
      <ScreenHeader title={props.title} subtitle={props.subtitle} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {props.filters && props.filters.length > 0 && props.onFilter ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            {props.filters.map((filter) => {
              const selected = filter.key === props.activeFilter;
              return (
                <Pressable
                  key={filter.key}
                  testID={`${props.testID}-filter-${filter.key}`}
                  nativeID={`${props.testID}-filter-${filter.key}`}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  onPress={() => props.onFilter?.(filter.key)}
                  style={[styles.chip, selected && styles.chipSelected]}
                >
                  <ThemedText type="small" style={{ color: selected ? BrandColors.primaryText : BrandColors.textSecondary }}>
                    {filter.label}
                  </ThemedText>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}

        {searching ? (
          <View style={styles.searchField}>
            <Icon name="search" color={BrandColors.textSecondary} />
            <TextInput
              testID={`${props.testID}-search`}
              nativeID={`${props.testID}-search`}
              accessibilityLabel={props.searchPlaceholder ?? t('Search')}
              placeholder={props.searchPlaceholder ?? t('Search')}
              placeholderTextColor={BrandColors.textMuted}
              value={searchText}
              onChangeText={setSearchText}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              style={styles.searchInput}
            />
          </View>
        ) : null}

        {props.loading ? (
          <SkeletonList count={5} itemHeight={72} />
        ) : props.error ? (
          <ErrorState error={props.error} onRetry={props.onRetry} />
        ) : props.rows.length === 0 ? (
          <View style={styles.empty}>
            <ThemedText type="heading" style={styles.emptyTitle}>
              {props.emptyTitle}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {t('Try different filters or a different search.')}
            </ThemedText>
          </View>
        ) : (
          <>
            <DataTable columns={props.columns} rows={props.rows} rowKey={props.rowKey} onRowPress={props.onRowPress} testID={`${props.testID}-table`} />
            <View style={styles.footer}>
              {typeof props.total === 'number' ? (
                <ThemedText type="small" themeColor="textSecondary">
                  {t('Showing {count} of {total}', { count: props.rows.length, total: props.total })}
                </ThemedText>
              ) : null}
              {props.hasMore && props.onLoadMore ? (
                <AppButton
                  testID={`${props.testID}-load-more`}
                  title={t('Load more')}
                  onPress={props.onLoadMore}
                  loading={props.loadingMore}
                  variant="secondary"
                  size="sm"
                  fullWidth={false}
                />
              ) : null}
            </View>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

/** A cell that stacks its children vertically (e.g. a name over a muted line). */
export function CellLines({ lines }: { lines: { text: string | null | undefined; muted?: boolean }[] }) {
  return (
    <View style={styles.cellLines}>
      {lines.map((line, index) => (
        <ThemedText key={index} type={line.muted ? 'caption' : 'small'} themeColor={line.muted ? 'textSecondary' : undefined} numberOfLines={1}>
          {line.text || t('Not set')}
        </ThemedText>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.five,
    gap: Spacing.three,
  },
  chips: {
    gap: Spacing.two,
    paddingRight: Spacing.four,
  },
  chip: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.pill,
    backgroundColor: BrandColors.surface,
    borderWidth: 1,
    borderColor: BrandColors.border,
  },
  chipSelected: {
    backgroundColor: BrandColors.primarySoft,
    borderColor: BrandColors.primary,
  },
  searchField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: Layout.inputHeight,
    borderWidth: 1,
    borderColor: BrandColors.border,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.three,
    backgroundColor: BrandColors.surface,
  },
  searchInput: {
    flex: 1,
    minHeight: Layout.inputHeight - 2,
    fontSize: 16,
    fontFamily: FontFamily.regular,
    color: BrandColors.text,
    paddingVertical: 0,
    outlineWidth: 0,
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.six,
    gap: Spacing.one,
  },
  emptyTitle: {
    textAlign: 'center',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  cellLines: {
    gap: 2,
  },
});
