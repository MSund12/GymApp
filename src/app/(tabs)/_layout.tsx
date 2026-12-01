import { NativeTabs } from 'expo-router/unstable-native-tabs';
import { Platform, StyleSheet, View } from 'react-native';

import { colors } from '@/constants/theme';

export default function TabLayout() {
  const tabs = (
    <NativeTabs
      backgroundColor={colors.surface}
      tintColor={colors.accent}
      iconColor={{ default: colors.muted, selected: colors.accent }}
      labelStyle={{ default: { color: colors.muted }, selected: { color: colors.accent } }}
      indicatorColor={colors.selected}
      disableTransparentOnScrollEdge
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Icon sf={{ default: 'house', selected: 'house.fill' }} md="home" />
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="weight">
        <NativeTabs.Trigger.Icon sf="scalemass.fill" md="monitor_weight" />
        <NativeTabs.Trigger.Label>Weight</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="workouts">
        <NativeTabs.Trigger.Icon sf="dumbbell.fill" md="fitness_center" />
        <NativeTabs.Trigger.Label>Workouts</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );

  if (Platform.OS === 'web') {
    return <View style={styles.webTabs}>{tabs}</View>;
  }

  return tabs;
}

const styles = StyleSheet.create({
  // Expo Router positions the web tab bar at the top of the viewport.
  webTabs: { flex: 1, paddingTop: 64, backgroundColor: colors.background },
});
