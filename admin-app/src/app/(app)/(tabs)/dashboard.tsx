import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { StatCard } from '@/components/stat-card';
import { Screen, ScreenHeader } from '@/components/ui/screen';
import { Spacing } from '@/constants/theme';
import { useResource } from '@/hooks/use-resource';
import { t } from '@/i18n';
import { listDriverQueue } from '@/services/admin-drivers';
import { listRestaurants } from '@/services/admin-restaurants';
import { listUsers } from '@/services/admin-users';
import { greetingFor } from '@/utils/format';

/** The numbers a reviewer opens the panel for: what waits for a decision, and how big the platform is. */
export default function DashboardScreen() {
  const router = useRouter();

  const restaurantQueue = useResource('admin-dashboard-restaurant-queue', () => listRestaurants({ approvalStatus: 'SUBMITTED', limit: 1 }), { pollIntervalMs: 30_000 });
  const driverQueue = useResource('admin-dashboard-driver-queue', () => listDriverQueue({ limit: 1 }), { pollIntervalMs: 30_000 });
  const restaurants = useResource('admin-dashboard-restaurants', () => listRestaurants({ limit: 1 }), { pollIntervalMs: 60_000 });
  const people = useResource('admin-dashboard-people', () => listUsers({ limit: 1 }), { pollIntervalMs: 60_000 });

  return (
    <Screen>
      <ScreenHeader title={t('Dashboard')} subtitle={greetingFor()} />
      <View style={styles.grid}>
        <StatCard
          testID="dashboard-restaurant-queue"
          style={styles.card}
          label={t('Pending restaurant applications')}
          value={restaurantQueue.data?.total}
          icon="store"
          attention={(restaurantQueue.data?.total ?? 0) > 0}
          onPress={() => router.navigate('/restaurants')}
        />
        <StatCard
          testID="dashboard-driver-queue"
          style={styles.card}
          label={t('Pending driver applications')}
          value={driverQueue.data?.total}
          icon="delivery"
          attention={(driverQueue.data?.total ?? 0) > 0}
          onPress={() => router.navigate('/drivers')}
        />
        <StatCard
          testID="dashboard-restaurants"
          style={styles.card}
          label={t('Restaurants on the platform')}
          value={restaurants.data?.total}
          icon="store"
          onPress={() => router.navigate('/restaurants')}
        />
        <StatCard
          testID="dashboard-people"
          style={styles.card}
          label={t('People on the platform')}
          value={people.data?.total}
          icon="person"
          onPress={() => router.navigate('/people')}
        />
      </View>
      {(restaurantQueue.data?.total ?? 0) > 0 || (driverQueue.data?.total ?? 0) > 0 ? (
        <View style={styles.notice}>
          <StatCard
            testID="dashboard-review-queue"
            label={t('Open review queue')}
            value={(restaurantQueue.data?.total ?? 0) + (driverQueue.data?.total ?? 0)}
            icon="shield"
            attention
            onPress={() => router.navigate((restaurantQueue.data?.total ?? 0) > 0 ? '/restaurants' : '/drivers')}
          />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
  },
  card: {
    flexGrow: 1,
    flexBasis: '40%',
  },
  notice: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    marginTop: Spacing.three,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(0, 0, 0, 0.06)',
    alignSelf: 'stretch',
  },
});
