import { Stack } from 'expo-router';

import { BrandColors } from '@/constants/theme';

/** The staff sign-in stack; there is no self-service registration (staff are invited, #216). */
export default function AuthLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: BrandColors.background } }}>
      <Stack.Screen name="login" />
    </Stack>
  );
}
