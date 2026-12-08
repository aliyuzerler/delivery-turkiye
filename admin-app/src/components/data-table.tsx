import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { BrandColors, Radius, Spacing } from '@/constants/theme';

export type DataTableColumn<T> = {
  key: string;
  label: string;
  /** How the cell renders; a plain string is styled automatically. */
  render: (row: T) => ReactNode;
  /** Flex share of the width; defaults to 1. */
  grow?: number;
};

type DataTableProps<T> = {
  columns: DataTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  /** Whether a row can be opened; renders it as a pressable row that calls `onRowPress`. */
  onRowPress?: (row: T) => void;
  testID?: string;
};

/**
 * A table for the admin lists: a header row and equal-height rows laid out with flex, so it reads as
 * a table on wide screens and scrolls sideways on narrow ones. Cells render through the column's
 * `render`, which can return any node (a Badge, a link, plain text).
 */
export function DataTable<T>({ columns, rows, rowKey, onRowPress, testID }: DataTableProps<T>) {
  return (
    <ScrollView horizontal contentContainerStyle={styles.horizontal} testID={testID} nativeID={testID}>
      <View style={styles.table}>
        <View style={styles.headerRow} accessibilityElementsHidden={false}>
          {columns.map((column) => (
            <View key={column.key} style={[styles.headerCell, { flex: column.grow ?? 1 }]}>
              <ThemedText type="caption" themeColor="textSecondary">
                {column.label}
              </ThemedText>
            </View>
          ))}
        </View>
        {rows.map((row, index) => {
          const cells = (
            <>
              {columns.map((column) => (
                <View key={column.key} style={[styles.cell, { flex: column.grow ?? 1 }]}>
                  {renderCell(column.render(row))}
                </View>
              ))}
            </>
          );
          const last = index === rows.length - 1;
          if (onRowPress) {
            return (
              <Pressable
                key={rowKey(row)}
                accessibilityRole="button"
                onPress={() => onRowPress(row)}
                style={({ pressed }) => [styles.row, !last && styles.rowDivider, pressed && styles.rowPressed]}
              >
                {cells}
              </Pressable>
            );
          }
          return (
            <View key={rowKey(row)} style={[styles.row, !last && styles.rowDivider]}>
              {cells}
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

/** A cell's plain string content gets the table's text style; nodes render as they are. */
function renderCell(content: ReactNode): ReactNode {
  return typeof content === 'string' ? (
    <ThemedText type="small" numberOfLines={2}>
      {content}
    </ThemedText>
  ) : (
    content
  );
}

const styles = StyleSheet.create({
  horizontal: {
    flexGrow: 1,
  },
  table: {
    minWidth: 640,
    width: '100%',
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: BrandColors.divider,
    backgroundColor: BrandColors.surface,
    overflow: 'hidden',
  },
  headerRow: {
    flexDirection: 'row',
    backgroundColor: BrandColors.surfaceMuted,
    paddingHorizontal: Spacing.two + Spacing.half,
    paddingVertical: Spacing.two,
    borderBottomWidth: 1,
    borderBottomColor: BrandColors.divider,
  },
  headerCell: {
    paddingRight: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    paddingHorizontal: Spacing.two + Spacing.half,
    paddingVertical: Spacing.two,
  },
  rowPressed: {
    backgroundColor: BrandColors.surfaceMuted,
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: BrandColors.divider,
  },
  cell: {
    paddingRight: Spacing.two,
    justifyContent: 'center',
  },
});
