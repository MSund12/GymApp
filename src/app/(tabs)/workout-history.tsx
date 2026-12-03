import { Link, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryAction } from '@/components/primary-action';
import { WorkoutResumeDialog } from '@/components/workout-resume-dialog';
import { colors } from '@/constants/theme';
import { workoutDurationLabel, workoutTitle, type WorkoutRecord } from '@/data/workout';
import { listWorkouts } from '@/data/workout-storage';
import { useWorkoutStart } from '@/hooks/use-workout-start';
import { formatDate } from '@/utils/weight';

type HistoryState = { status: 'loading' | 'error' } | { status: 'ready'; workouts: WorkoutRecord[] };

function SessionRow({ workout }: { workout: WorkoutRecord }) {
  const title = workoutTitle(workout);
  const date = formatDate(workout.localDate, { weekday: 'short', month: 'short', day: 'numeric' });
  const details = `${date} · ${workoutDurationLabel(workout)}${workout.routine ? '' : ' · No routine'}`;

  return (
    <Link href={{ pathname: '/workout-summary', params: { workoutId: workout.id } }} push asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`View ${title}, ${details}`}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        <View style={styles.rowBody}>
          <Text style={styles.rowTitle}>{title}</Text>
          <Text style={styles.rowDetail}>{details}</Text>
        </View>
        <Text style={styles.rowAction}>View</Text>
      </Pressable>
    </Link>
  );
}

export default function WorkoutHistoryScreen() {
  const [state, setState] = useState<HistoryState>({ status: 'loading' });
  const latestRequest = useRef(0);
  const { starting, startError, chooseFirstExercise, resumePrompt, openWorkout, closeResumePrompt } = useWorkoutStart();

  const loadWorkouts = useCallback(() => {
    const request = ++latestRequest.current;
    void listWorkouts().then((workouts) => {
      if (request === latestRequest.current) setState({ status: 'ready', workouts });
    }, () => {
      if (request === latestRequest.current) setState({ status: 'error' });
    });
  }, []);

  useFocusEffect(useCallback(() => {
    loadWorkouts();
    return () => { latestRequest.current += 1; };
  }, [loadWorkouts]));

  const workouts = state.status === 'ready' ? state.workouts : [];

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <FlatList
        contentContainerStyle={styles.content}
        data={workouts}
        keyExtractor={(workout) => workout.id}
        ListHeaderComponent={<Text accessibilityRole="header" style={styles.title}>History</Text>}
        renderItem={({ item, index }) => {
          const firstOfMonth = item.localDate.slice(0, 7) !== workouts[index - 1]?.localDate.slice(0, 7);
          return (
            <View style={firstOfMonth ? styles.monthStart : styles.nextRow}>
              {firstOfMonth && (
                <Text accessibilityRole="header" style={styles.month}>
                  {formatDate(item.localDate, { month: 'long', year: 'numeric' })}
                </Text>
              )}
              <SessionRow workout={item} />
            </View>
          );
        }}
        ListEmptyComponent={
          state.status === 'loading' ? (
            <ActivityIndicator accessibilityLabel="Loading workout history" color={colors.accent} style={styles.loading} />
          ) : state.status === 'error' ? (
            <View style={styles.card}>
              <Text accessibilityRole="alert" style={styles.error}>Couldn’t load workout history.</Text>
              <PrimaryAction label="Try again" onPress={() => {
                setState({ status: 'loading' });
                loadWorkouts();
              }} />
            </View>
          ) : (
            <View style={styles.card}>
              <View style={styles.cardHeading}>
                <Text accessibilityRole="header" style={styles.cardTitle}>No workouts yet</Text>
                <Text style={styles.cardDetail}>Completed workouts will appear here.</Text>
              </View>
              {startError ? <Text accessibilityRole="alert" style={styles.error}>{startError}</Text> : null}
              <PrimaryAction label="Start workout" disabled={starting} onPress={() => void chooseFirstExercise()} />
            </View>
          )
        }
      />
      <WorkoutResumeDialog draft={resumePrompt} onResume={openWorkout} onClose={closeResumePrompt} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 22, paddingTop: 18, paddingBottom: 12 },
  title: { color: colors.text, fontSize: 35, lineHeight: 44, fontWeight: '700', letterSpacing: -1.3 },
  monthStart: { marginTop: 17, gap: 8 },
  month: { color: colors.text, fontSize: 19, lineHeight: 24, fontWeight: '700' },
  nextRow: { marginTop: 8 },
  row: {
    minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12,
    paddingVertical: 8, borderRadius: 12, backgroundColor: colors.surface,
  },
  rowBody: { flex: 1, gap: 3 },
  rowTitle: { color: colors.text, fontSize: 15, lineHeight: 19, fontWeight: '500' },
  rowDetail: { color: colors.muted, fontSize: 12, lineHeight: 15 },
  rowAction: { color: colors.accent, fontSize: 13, lineHeight: 17, fontWeight: '500' },
  pressed: { opacity: 0.75 },
  card: { marginTop: 20, gap: 12, padding: 16, paddingTop: 15, borderRadius: 20, backgroundColor: colors.surface },
  cardHeading: { gap: 4 },
  cardTitle: { color: colors.text, fontSize: 18, lineHeight: 23, fontWeight: '700' },
  cardDetail: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  loading: { marginTop: 20 },
  error: { color: colors.error, fontSize: 14, lineHeight: 20 },
});
