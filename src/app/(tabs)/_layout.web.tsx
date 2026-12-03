import { Tabs } from 'expo-router';
import { Image, StyleSheet } from 'react-native';

import { colors } from '@/constants/theme';

export default function WebTabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.icon,
        tabBarActiveBackgroundColor: colors.control,
        tabBarStyle: styles.bar,
        tabBarItemStyle: styles.item,
        tabBarLabelPosition: 'below-icon',
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => (
            <Image source={require('../../../assets/home-tab.svg')} style={[styles.home, { tintColor: color }]} />
          ),
        }}
      />
      <Tabs.Screen
        name="weight"
        options={{
          title: 'Weight',
          tabBarIcon: ({ color }) => (
            <Image source={require('../../../assets/weighing-scale.png')} style={[styles.weight, { tintColor: color }]} />
          ),
        }}
      />
      <Tabs.Protected guard={false}>
        <Tabs.Screen name="workouts" />
        <Tabs.Screen name="workout-history" />
        <Tabs.Screen name="progress" />
      </Tabs.Protected>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: colors.surface, borderTopColor: colors.border, height: 60, paddingHorizontal: 8 },
  item: { borderRadius: 12, overflow: 'hidden', marginVertical: 5, marginHorizontal: 4 },
  home: { width: 15.075, height: 16.575 },
  weight: { width: 16, height: 16 },
});
