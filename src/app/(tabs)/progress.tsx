import { Link, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { workoutExerciseDetails } from '@/components/active-workout-log';
import { PrimaryAction } from '@/components/primary-action';
import { WorkoutResumeDialog } from '@/components/workout-resume-dialog';
import { colors } from '@/constants/theme';
import type { WorkoutRecord } from '@/data/workout';
import { listWorkouts } from '@/data/workout-storage';
import { useWorkoutStart } from '@/hooks/use-workout-start';
import { formatWeightDate } from '@/utils/weight';

type LoggedLift = { workoutId: WorkoutRecord['id']; date: WorkoutRecord['localDate']; name: string };
type ProgressState =
  | { status: 'loading' | 'error' }
  | { status: 'ready'; latestLift?: LoggedLift; sessionCount: number };

function summarizeLifts(workouts: WorkoutRecord[]): ProgressState {
  let latestLift: LoggedLift | undefined;
  let sessionCount = 0;
  for (const workout of workouts) {
    const exercise = workout.exercises.find(({ sets }) => sets.some((set) => set.kind === 'working' && set.logged));
    if (!exercise) continue;
    sessionCount += 1;
    latestLift ??= { workoutId: workout.id, date: workout.localDate, name: workoutExerciseDetails(exercise).name };
  }
  return { status: 'ready', latestLift, sessionCount };
}

export default function ProgressScreen() {
  const [state, setState] = useState<ProgressState>({ status: 'loading' });
  const latestRequest = useRef(0);
  const { starting, startError, chooseFirstExercise, resumePrompt, openWorkout, closeResumePrompt } = useWorkoutStart();

  const loadProgress = useCallback(async () => {
    const request = ++latestRequest.current;
    try {
      const workouts = await listWorkouts();
      if (request === latestRequest.current) setState(summarizeLifts(workouts));
    } catch {
      if (request === latestRequest.current) setState({ status: 'error' });
    }
  }, []);

  useFocusEffect(useCallback(() => {
    void loadProgress();
    return () => { latestRequest.current += 1; };
  }, [loadProgress]));

  const latestLift = state.status === 'ready' ? state.latestLift : undefined;
  const firstSession = state.status === 'ready' && state.sessionCount === 1;
  const heading = latestLift ? (firstSession ? 'Your first workout is logged' : 'Latest logged lift') : 'No workout data yet';
  const guidance = firstSession ? 'Log the same exercise on another day to see how it changes.' : undefined;

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={styles.title}>Progress</Text>
        {state.status === 'loading' && (
          <ActivityIndicator accessibilityLabel="Loading lift history" color={colors.accent} />
        )}
        {state.status === 'error' && (
          <View style={styles.card}>
            <Text accessibilityRole="alert" style={styles.error}>Couldn’t load lift history.</Text>
            <PrimaryAction label="Try again" onPress={() => {
              setState({ status: 'loading' });
              void loadProgress();
            }} />
          </View>
        )}
        {state.status === 'ready' && (
          <View style={styles.card}>
            <View style={styles.cardHeading}>
              <Text accessibilityRole="header" style={styles.cardTitle}>{heading}</Text>
              {!latestLift && <Text style={styles.cardDetail}>Log a workout to start tracking your lifts.</Text>}
              {guidance && <Text style={styles.cardDetail}>{guidance}</Text>}
            </View>
            {latestLift && (
              <Link href={{ pathname: '/workout-summary', params: { workoutId: latestLift.workoutId } }} push asChild>
                <Pressable accessibilityRole="link" accessibilityLabel={`View workout for ${latestLift.name}`} style={styles.lift}>
                  <View style={styles.liftCopy}>
                    <Text style={styles.liftName}>{latestLift.name}</Text>
                    <Text style={styles.liftDetail}>{firstSession ? '1 logged session' : formatWeightDate(latestLift.date)}</Text>
                  </View>
                  <Text style={styles.link}>View workout</Text>
                </Pressable>
              </Link>
            )}
            {startError ? <Text accessibilityRole="alert" style={styles.error}>{startError}</Text> : null}
            <PrimaryAction label="Start workout" onPress={() => void chooseFirstExercise()} disabled={starting} />
          </View>
        )}
      </ScrollView>
      <WorkoutResumeDialog draft={resumePrompt} onResume={openWorkout} onClose={closeResumePrompt} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 22, paddingTop: 18, paddingBottom: 12, gap: 20 },
  title: { color: colors.text, fontSize: 35, lineHeight: 44, fontWeight: '700', letterSpacing: -1.3 },
  card: { borderRadius: 20, backgroundColor: colors.surface, paddingTop: 15, paddingBottom: 16, paddingHorizontal: 16, gap: 12 },
  cardHeading: { gap: 4 },
  cardTitle: { color: colors.text, fontSize: 18, lineHeight: 23, fontWeight: '700' },
  cardDetail: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  lift: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 6 },
  liftCopy: { flex: 1, gap: 3 },
  liftName: { color: colors.text, fontSize: 15, lineHeight: 19, fontWeight: '500' },
  liftDetail: { color: colors.muted, fontSize: 12, lineHeight: 15 },
  link: { color: colors.accent, fontSize: 13, lineHeight: 17, fontWeight: '500' },
  error: { color: colors.error, fontSize: 14, lineHeight: 20 },
});
