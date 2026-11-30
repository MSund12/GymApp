import { Link, router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { WorkoutButton, workoutStyles } from '@/components/workout-ui';
import { colors } from '@/constants/theme';
import { listSavedWorkouts } from '@/data/workout-storage';
import { useWeightHistory } from '@/hooks/use-weight-history';
import { useWorkout } from '@/hooks/use-workout';
import { formatDate } from '@/utils/weight';
import type { SavedWorkoutSummary } from '@/utils/workout';

export default function WorkoutsScreen() {
  const workout = useWorkout();
  const weightHistory = useWeightHistory();
  const { bottom } = useSafeAreaInsets();
  const [sessions, setSessions] = useState<SavedWorkoutSummary[]>();
  const [error, setError] = useState('');
  const request = useRef(0);
  const waitingForDraft = !workout.ready && !workout.error;
  const waitingForUnit = !workout.draft && !weightHistory.ready && !weightHistory.error;
  const startingDisabled = waitingForDraft || waitingForUnit || workout.busy;

  const refresh = useCallback(async () => {
    const id = ++request.current;
    setError('');
    try {
      const saved = await listSavedWorkouts();
      if (request.current === id) setSessions(saved);
    } catch {
      if (request.current === id) setError('Could not load saved workouts.');
    }
  }, []);

  useFocusEffect(useCallback(() => {
    void refresh();
    return () => { request.current += 1; };
  }, [refresh]));

  return (
    <FlatList
      style={workoutStyles.screen}
      contentContainerStyle={[workoutStyles.content, { paddingBottom: bottom + 24 }]}
      contentInsetAdjustmentBehavior="automatic"
      data={sessions ?? []}
      keyExtractor={(item) => String(item.id)}
      ListHeaderComponent={
        <View style={{ gap: 16 }}>
          <Text accessibilityRole="header" style={workoutStyles.title}>Workouts</Text>
          <WorkoutButton
            label={waitingForDraft ? 'Loading workout…' : workout.draft ? 'Resume Workout' : 'Start Workout'}
            disabled={startingDisabled}
            onPress={() => {
              workout.start(weightHistory.unit);
              router.navigate('/workout');
            }}
          />
          <Text accessibilityRole="header" style={workoutStyles.sectionTitle}>Saved workouts</Text>
          {error ? (
            <View style={workoutStyles.errorBox}>
              <Text accessibilityRole="alert" style={workoutStyles.errorText}>{error}</Text>
              <WorkoutButton label="Try again" onPress={refresh} variant="secondary" />
            </View>
          ) : null}
        </View>
      }
      ListEmptyComponent={error ? null : sessions ? (
        <Text style={workoutStyles.muted}>Your completed workouts will appear here.</Text>
      ) : <ActivityIndicator color={colors.accent} accessibilityLabel="Loading saved workouts" />}
      renderItem={({ item }) => {
        const date = formatDate(item.date);
        const time = new Date(item.startedAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
        const details = `${item.exerciseCount} ${item.exerciseCount === 1 ? 'exercise' : 'exercises'} · ${item.setCount} ${item.setCount === 1 ? 'set' : 'sets'}`;
        return (
          <Link href={{ pathname: '/workout/edit', params: { id: item.id } }} asChild>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={`Edit workout from ${date} at ${time}, ${details}`}
              style={({ pressed }) => [workoutStyles.card, pressed && workoutStyles.selectedChip]}
            >
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <Text style={workoutStyles.sectionTitle}>{date}</Text>
                <Text style={workoutStyles.muted}>{time}</Text>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
                <Text style={workoutStyles.muted}>{details}</Text>
                <Text style={{ color: colors.accent, fontWeight: '700' }}>Edit</Text>
              </View>
            </Pressable>
          </Link>
        );
      }}
    />
  );
}
