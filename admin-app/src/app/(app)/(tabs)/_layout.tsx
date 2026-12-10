import { Tabs } from 'expo-router';
import { useWindowDimensions, type ColorValue } from 'react-native';

import { DashboardSidebar, SIDEBAR_MIN_WIDTH } from '@/components/dashboard-sidebar';
import { TabBarIcon, type IconName } from '@/components/ui/icon';
import { BrandColors, TabBar } from '@/constants/theme';
import { t } from '@/i18n';

function tabIcon(name: IconName) {
  return function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    return <TabBarIcon name={name} color={color} focused={focused} />;
  };
}

/** The six admin modules (the Production 3 admin API areas): reviews, operations, people, audit. */
export default function TabsLayout() {
  // Figma R-03/R-11: a sidebar on desktop widths, the bottom tabs on tablets and phones.
  const sidebar = useWindowDimensions().width >= SIDEBAR_MIN_WIDTH;
  return (
    <Tabs
      tabBar={sidebar ? (props) => <DashboardSidebar {...props} /> : undefined}
      screenOptions={{
        tabBarPosition: sidebar ? 'left' : 'bottom',
        headerShown: false,
        tabBarActiveTintColor: BrandColors.primaryText,
        tabBarInactiveTintColor: BrandColors.textSecondary,
        // Shared tab-bar sizes (#53, #45) leave room for the whole label on the web.
        tabBarStyle: [{ backgroundColor: BrandColors.surface, borderTopColor: BrandColors.border }, TabBar.style],
        tabBarLabelStyle: TabBar.labelStyle,
        sceneStyle: { backgroundColor: BrandColors.background },
      }}
    >
      <Tabs.Screen name="dashboard" options={{ title: t('Dashboard'), tabBarIcon: tabIcon('home'), tabBarButtonTestID: 'tab-dashboard' }} />
      <Tabs.Screen name="ops" options={{ title: t('Operations'), tabBarIcon: tabIcon('location'), tabBarButtonTestID: 'tab-ops' }} />
      <Tabs.Screen name="zones" options={{ title: t('Zones'), tabBarIcon: tabIcon('location'), tabBarButtonTestID: 'tab-zones' }} />
      <Tabs.Screen name="finance" options={{ title: t('Finance'), tabBarIcon: tabIcon('wallet'), tabBarButtonTestID: 'tab-finance' }} />
      <Tabs.Screen name="restaurants" options={{ title: t('Restaurants'), tabBarIcon: tabIcon('store'), tabBarButtonTestID: 'tab-restaurants' }} />
      <Tabs.Screen name="drivers" options={{ title: t('Drivers'), tabBarIcon: tabIcon('delivery'), tabBarButtonTestID: 'tab-drivers' }} />
      <Tabs.Screen name="orders" options={{ title: t('Orders'), tabBarIcon: tabIcon('orders'), tabBarButtonTestID: 'tab-orders' }} />
      <Tabs.Screen name="staff" options={{ title: t('Staff'), tabBarIcon: tabIcon('user'), tabBarButtonTestID: 'tab-staff' }} />
      <Tabs.Screen name="people" options={{ title: t('People'), tabBarIcon: tabIcon('person'), tabBarButtonTestID: 'tab-people' }} />
      <Tabs.Screen name="audit" options={{ title: t('Audit log'), tabBarIcon: tabIcon('shield'), tabBarButtonTestID: 'tab-audit' }} />
    </Tabs>
  );
}
