import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Card } from '@/components/ui/card';
import { Icon, type IconName } from '@/components/ui/icon';
import { BrandColors, IconSize, Spacing } from '@/constants/theme';

type StatCardProps = {
  label: string;
  value: string | number | null | undefined;
  icon: IconName;
  /** An attention stat (a waiting queue) is drawn in the warning tone. */
  attention?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/** A dashboard number: a label, the value and an icon; the whole card is a link when `onPress` is set. */
export function StatCard({ label, value, icon, attention = false, onPress, style, testID }: StatCardProps) {
  return (
    <Card onPress={onPress} accessibilityLabel={`${label}: ${value ?? '…'}`} testID={testID} style={style}>
      <View style={styles.row}>
        <View style={[styles.icon, attention && styles.iconAttention]}>
          <Icon name={icon} size={IconSize.md} color={attention ? BrandColors.warning : BrandColors.primaryText} />
        </View>
        <View style={styles.column}>
          <ThemedText type="title" accessibilityRole="summary">
            {value ?? '…'}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
            {label}
          </ThemedText>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  column: {
    flex: 1,
    gap: Spacing.one,
  },
  icon: {
    width: 48,
    height: 48,
    borderRadius: 999,
    backgroundColor: BrandColors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconAttention: {
    backgroundColor: BrandColors.warningSoft,
  },
});
