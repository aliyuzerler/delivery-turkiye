import type { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Dialog } from '@/components/ui/dialog';
import { Icon, type IconName } from '@/components/ui/icon';
import { signOut } from '@/services/api';
import { useAuthSession } from '@/services/session';
import { BrandColors, IconSize, Layout, Radius, Spacing } from '@/constants/theme';
import { LOCALE_NAMES, setLocale, t, useLocale } from '@/i18n';

type BottomTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

/** From this width the dashboard shows the sidebar instead of the bottom tabs (Figma R-03, R-11). */
export const SIDEBAR_MIN_WIDTH = 1024;

const ROUTE_ICONS: Record<string, IconName> = {
  dashboard: 'home',
  restaurants: 'store',
  drivers: 'delivery',
  orders: 'orders',
  people: 'person',
  audit: 'shield',
};

/** The desktop navigation: logo, the signed-in staff member, the six modules, then language and sign out. */
export function DashboardSidebar({ state, descriptors, navigation }: BottomTabBarProps) {
  const { session } = useAuthSession();
  const locale = useLocale();
  const otherLocale = locale === 'tr' ? 'en' : 'tr';
  const [confirmingSignOut, setConfirmingSignOut] = useState(false);

  return (
    <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={styles.root} testID="sidebar" nativeID="sidebar">
      <Image source={require('@/assets/logo.png')} style={styles.logo} resizeMode="contain" accessibilityLabel={t('Delivery Plus')} />

      <View style={styles.member}>
        <View style={styles.memberIcon}>
          <Icon name="person" size={IconSize.md} color={BrandColors.primary} />
        </View>
        <View style={styles.flex}>
          <ThemedText type="smallBold" numberOfLines={1}>
            {t('Delivery Plus Admin')}
          </ThemedText>
          <ThemedText type="caption" themeColor="textSecondary" numberOfLines={1}>
            {session?.user.email}
          </ThemedText>
        </View>
      </View>

      <View style={styles.nav} accessibilityRole="tablist">
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const { options } = descriptors[route.key];
          const label = typeof options.title === 'string' ? options.title : route.name;
          return (
            <Pressable
              key={route.key}
              testID={options.tabBarButtonTestID}
              nativeID={options.tabBarButtonTestID}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              onPress={() => {
                const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) navigation.navigate(route.name, route.params);
              }}
              style={({ pressed }) => [styles.item, focused && styles.itemActive, pressed && !focused && styles.itemPressed]}
            >
              <Icon name={ROUTE_ICONS[route.name] ?? 'home'} size={IconSize.md} color={focused ? BrandColors.primary : BrandColors.textSecondary} />
              <ThemedText type="smallBold" style={{ color: focused ? BrandColors.primaryText : BrandColors.text }}>
                {label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.footer}>
        <SidebarAction
          testID={`language-${otherLocale}`}
          icon="language"
          label={LOCALE_NAMES[otherLocale]}
          onPress={() => void setLocale(otherLocale)}
        />
        <SidebarAction testID="sign-out" icon="logout" label={t('Sign out')} onPress={() => setConfirmingSignOut(true)} />
      </View>

      <Dialog
        visible={confirmingSignOut}
        title={t('Sign out of Delivery Plus?')}
        message={t('You can sign in again any time.')}
        confirmLabel={t('Sign out')}
        cancelLabel={t('Cancel')}
        icon="logout"
        onConfirm={() => {
          setConfirmingSignOut(false);
          void signOut();
        }}
        onCancel={() => setConfirmingSignOut(false)}
        testID="sign-out-dialog"
      />
    </SafeAreaView>
  );
}

function SidebarAction({ testID, icon, label, onPress }: { testID: string; icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable
      testID={testID}
      nativeID={testID}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}
    >
      <Icon name={icon} size={IconSize.md} color={BrandColors.textSecondary} />
      <ThemedText type="small">{label}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    width: 264,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.four,
    gap: Spacing.two,
    backgroundColor: BrandColors.surface,
    borderEndWidth: 1,
    borderEndColor: BrandColors.border,
  },
  flex: {
    flex: 1,
  },
  logo: {
    width: 170,
    height: 42,
    marginBottom: Spacing.three,
    marginHorizontal: Spacing.two,
  },
  member: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + Spacing.half,
    padding: Spacing.two + Spacing.half,
    borderRadius: Radius.md,
    backgroundColor: BrandColors.surfaceMuted,
    marginBottom: Spacing.two,
  },
  memberIcon: {
    width: 40,
    height: 40,
    borderRadius: Radius.sm,
    backgroundColor: BrandColors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nav: {
    gap: Spacing.one,
    flex: 1,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three - Spacing.one,
    minHeight: Layout.minTouch,
    paddingHorizontal: Spacing.three - Spacing.one,
    borderRadius: Radius.sm,
  },
  itemActive: {
    backgroundColor: BrandColors.primarySoft,
  },
  itemPressed: {
    backgroundColor: BrandColors.surfaceMuted,
  },
  footer: {
    gap: Spacing.one,
    paddingTop: Spacing.two,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: BrandColors.border,
  },
});
