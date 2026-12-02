import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { workoutExerciseDetails } from '@/components/active-workout-log';
import { PrimaryAction, PrimaryActionFooter } from '@/components/primary-action';
import { ScreenHeader } from '@/components/screen-header';
import { colors } from '@/constants/theme';
import { workoutTitle, type WorkoutRecord } from '@/data/workout';
import { getWorkout } from '@/data/workout-storage';
import { formatDate } from '@/utils/weight';

type LoadState = { status: 'loading' | 'missing' | 'error' } | { status: 'ready'; workout: WorkoutRecord };

function close() {
  if (router.canGoBack()) router.back();
  else router.replace('/workouts');
}

function countLabel(count: number, label: string) {
  return `${count} ${label}${count === 1 ? '' : 's'}`;
}

function SummaryRow({ name, detail }: { name: string; detail: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowName}>{name}</Text>
      <Text style={styles.rowDetail}>{detail}</Text>
    </View>
  );
}

function WorkoutDetails({ workout }: { workout: WorkoutRecord }) {
  const { routine } = workout;
  const exercises = workout.exercises.map((exercise) => {
    const working = exercise.sets.filter((set) => set.logged && set.kind === 'working').length;
    const warmup = exercise.sets.filter((set) => set.logged && set.kind === 'warmup').length;
    return { name: workoutExerciseDetails(exercise).name, working, warmup };
  }).filter(({ working, warmup }) => working + warmup > 0);
  const totals = exercises.reduce((total, exercise) => ({
    working: total.working + exercise.working,
    warmup: total.warmup + exercise.warmup,
  }), { working: 0, warmup: 0 });

  const minutes = Math.floor((workout.finishedAt - workout.startedAt) / 60_000);
  const quickDetails = [countLabel(exercises.length, 'exercise'), countLabel(totals.working, 'working set')];
  if (totals.warmup) quickDetails.push(countLabel(totals.warmup, 'warm-up set'));
  quickDetails.push(minutes === 0 ? '<1 min' : `${minutes} min`);

  return (
    <>
      <View style={[styles.hero, !routine && styles.quickHero]}>
        <Text style={routine ? styles.saved : styles.badge}>{routine ? 'WORKOUT SAVED' : 'Workout saved'}</Text>
        <Text accessibilityRole="header" style={styles.title}>{workoutTitle(workout)}</Text>
        {routine ? (
          <>
            <Text style={styles.date}>{formatDate(workout.localDate, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</Text>
            <View style={styles.metrics}>
              <View style={styles.metric}>
                <Text style={styles.count}>{totals.working}</Text>
                <Text style={styles.metricLabel}>Working sets</Text>
              </View>
              <View style={styles.metric}>
                <Text style={styles.count}>{totals.warmup}</Text>
                <Text style={styles.metricLabel}>Warm-up sets</Text>
              </View>
            </View>
          </>
        ) : <Text style={styles.quickDetail}>{quickDetails.join(' · ')}</Text>}
      </View>
      <View style={styles.section}>
        {routine && <Text accessibilityRole="header" style={styles.sectionTitle}>Routine</Text>}
        <SummaryRow name={routine?.name ?? 'No routine'} detail={routine ? 'Routine used' : 'Started as an empty workout'} />
      </View>
      <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>Exercises</Text>
        {exercises.map(({ name, working, warmup }, index) => (
          <SummaryRow
            key={index}
            name={name}
            detail={[
              working > 0 && countLabel(working, 'working set'),
              warmup > 0 && countLabel(warmup, 'warm-up set'),
            ].filter(Boolean).join(' · ')}
          />
        ))}
        {exercises.length === 0 && <Text style={styles.rowDetail}>No logged exercises.</Text>}
      </View>
    </>
  );
}

function WorkoutSummary({ workoutId }: { workoutId?: string }) {
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const load = workoutId ? getWorkout(workoutId) : Promise.resolve(null);
    void load.then((workout) => {
      if (active) setState(workout ? { status: 'ready', workout } : { status: 'missing' });
    }, () => { if (active) setState({ status: 'error' }); });
    return () => { active = false; };
  }, [attempt, workoutId]);

  const routineWorkout = state.status === 'ready' && !!state.workout.routine;
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <ScreenHeader title={routineWorkout ? 'Workout details' : 'Workout summary'} onBack={close} />
      <ScrollView style={styles.screen} contentContainerStyle={[styles.content, !routineWorkout && styles.quickContent]}>
        {state.status === 'ready' && <WorkoutDetails workout={state.workout} />}
        {state.status === 'loading' && <ActivityIndicator accessibilityLabel="Loading workout" color={colors.accent} />}
        {state.status === 'missing' && <Text accessibilityRole="alert" style={styles.rowDetail}>This saved workout is no longer available.</Text>}
        {state.status === 'error' && (
          <View style={styles.errorCard}>
            <Text accessibilityRole="alert" style={styles.errorText}>Couldn’t load the saved workout.</Text>
            <PrimaryAction label="Try again" onPress={() => {
              setState({ status: 'loading' });
              setAttempt((current) => current + 1);
            }} />
          </View>
        )}
      </ScrollView>
      <PrimaryActionFooter label="Done" onPress={close} />
    </SafeAreaView>
  );
}

export default function WorkoutSummaryScreen() {
  const { workoutId } = useLocalSearchParams<{ workoutId?: string }>();
  return <WorkoutSummary key={workoutId} workoutId={workoutId} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 22, paddingVertical: 12, gap: 18 },
  quickContent: { paddingTop: 10, gap: 11 },
  hero: { backgroundColor: colors.highlight, borderRadius: 20, paddingHorizontal: 16, paddingTop: 15, paddingBottom: 16, gap: 10 },
  quickHero: { paddingTop: 16, gap: 8 },
  saved: { color: colors.onBlue, fontSize: 11, lineHeight: 14, fontWeight: '700' },
  badge: {
    alignSelf: 'flex-start', backgroundColor: colors.control, borderRadius: 12, paddingHorizontal: 11,
    paddingVertical: 8, color: colors.accent, fontSize: 13, lineHeight: 17, fontWeight: '500',
  },
  title: { color: colors.text, fontSize: 32, lineHeight: 40, fontWeight: '700' },
  date: { color: colors.onBlue, fontSize: 13, lineHeight: 18 },
  quickDetail: { color: colors.onBlue, fontSize: 14, lineHeight: 20 },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 24, rowGap: 8 },
  metric: { gap: 2 },
  count: { color: colors.text, fontSize: 23, lineHeight: 30, fontWeight: '700', fontVariant: ['tabular-nums'] },
  metricLabel: { color: colors.onBlue, fontSize: 12, lineHeight: 17 },
  section: { gap: 8 },
  sectionTitle: { color: colors.text, fontSize: 19, lineHeight: 24, fontWeight: '700' },
  row: { minHeight: 54, justifyContent: 'center', backgroundColor: colors.surface, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, gap: 3 },
  rowName: { color: colors.text, fontSize: 15, lineHeight: 19, fontWeight: '500' },
  rowDetail: { color: colors.muted, fontSize: 12, lineHeight: 15 },
  errorCard: { backgroundColor: colors.errorSurface, borderRadius: 12, padding: 12, gap: 8 },
  errorText: { color: colors.error, fontSize: 14, lineHeight: 20 },
});
