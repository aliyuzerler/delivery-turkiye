import { Redirect, Stack } from 'expo-router';
import { useEffect } from 'react';

import { BrandColors } from '@/constants/theme';
import { signOut } from '@/services/api';
import { useAuthSession } from '@/services/session';
import { ADMIN_ROLE } from '@/services/auth';

export default function AppLayout() {
  const { hydrated, session } = useAuthSession();
  const notAnAdmin = Boolean(session && session.user.role !== ADMIN_ROLE);

  useEffect(() => {
    // Sign-in already refuses other roles; this covers a session stored by an older build or another app.
    if (notAnAdmin) void signOut();
  }, [notAnAdmin]);

  if (!hydrated) {
    return null;
  }

  if (!session || notAnAdmin) {
    return <Redirect href="/login" />;
  }

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: BrandColors.background } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="restaurant/[id]" />
    </Stack>
  );
}
