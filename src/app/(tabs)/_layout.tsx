import { Tabs } from 'expo-router';
import { Platform } from 'react-native';

import { MainTabBar } from '@/components/main-tab-bar';

export default function TabLayout() {
  return (
    <Tabs
      detachInactiveScreens={Platform.OS !== 'android'}
      screenOptions={{ headerShown: false, animation: 'none' }}
      tabBar={(props) => <MainTabBar {...props} />}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="weight" options={{ title: 'Weight' }} />
      <Tabs.Screen name="workouts" options={{ title: 'Workouts' }} />
      <Tabs.Screen name="workout-history" options={{ title: 'History' }} />
      <Tabs.Screen name="progress" options={{ title: 'Progress' }} />
    </Tabs>
  );
}
