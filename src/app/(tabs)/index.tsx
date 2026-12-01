import { Link } from 'expo-router';
import { Pressable, ScrollView, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { workoutStyles } from '@/components/workout-ui';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      style={workoutStyles.screen}
      contentContainerStyle={[workoutStyles.content, { paddingBottom: insets.bottom + 24 }]}
      contentInsetAdjustmentBehavior="automatic"
    >
      <Text accessibilityRole="header" style={workoutStyles.title}>Home</Text>
      <Link href="/weight" asChild>
        <Pressable accessibilityRole="link" style={workoutStyles.card}>
          <Text style={workoutStyles.sectionTitle}>Weight tracker</Text>
        </Pressable>
      </Link>
      <Link href="/workouts" asChild>
        <Pressable accessibilityRole="link" style={workoutStyles.card}>
          <Text style={workoutStyles.sectionTitle}>Workouts</Text>
        </Pressable>
      </Link>
    </ScrollView>
  );
}
