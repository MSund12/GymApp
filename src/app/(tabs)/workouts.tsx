import { Link, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryAction } from '@/components/primary-action';
import { WorkoutResumeDialog } from '@/components/workout-resume-dialog';
import { WorkoutSessionRow } from '@/components/workout-session-row';
import { colors } from '@/constants/theme';
import { routineWeekdayLabels, routineWorkoutSummary, type Routine } from '@/data/routine';
import { listRoutines } from '@/data/routine-storage';
import { workoutTitle, type WorkoutDraft, type WorkoutRecord } from '@/data/workout';
import { getActiveWorkoutDraft, getLatestWorkout } from '@/data/workout-storage';
import { useWorkoutStart } from '@/hooks/use-workout-start';

type RoutinesState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; routines: Routine[] };

function RoutineCard({ routine, starting, onStart }: { routine: Routine; starting: boolean; onStart: () => void }) {
  const schedule = routine.weekdays.map((day) => routineWeekdayLabels[day]).join(', ');

  return (
    <View style={styles.routineCard}>
      <Text style={styles.routineName}>{routine.name}</Text>
      <Text style={styles.routineDetail}>{routineWorkoutSummary(routine)}</Text>
      <Text style={styles.schedule}>{schedule || 'No repeat days'}</Text>
      <View style={styles.routineActions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Start ${routine.name}`}
          disabled={starting}
          onPress={onStart}
          style={({ pressed }) => [styles.routineAction, styles.start, (pressed || starting) && styles.pressed]}
        >
          <Text style={styles.createButtonText}>Start</Text>
        </Pressable>
        <Link href={{ pathname: '/routine-editor', params: { routineId: routine.id } }} push asChild style={styles.routineAction}>
          <Pressable accessibilityLabel={`Edit ${routine.name}`}>
            <Text style={styles.createButtonText}>Edit</Text>
          </Pressable>
        </Link>
        <Link href={{ pathname: '/workout-history', params: { filter: `routine:${routine.id}` } }} asChild style={[styles.routineAction, styles.historyAction]}>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={`History for ${routine.name}`}
          >
            <Text style={styles.createButtonText}>History</Text>
          </Pressable>
        </Link>
      </View>
    </View>
  );
}

export default function WorkoutsScreen() {
  const [state, setState] = useState<RoutinesState>({ status: 'loading' });
  const latestRequest = useRef(0);
  const [activeWorkout, setActiveWorkout] = useState<WorkoutDraft | null>(null);
  const [latestWorkout, setLatestWorkout] = useState<WorkoutRecord | null>(null);
  const hasRoutines = state.status === 'ready' && state.routines.length > 0;

  const loadRoutines = useCallback(async () => {
    const request = ++latestRequest.current;
    setState((current) => current.status === 'ready' ? current : { status: 'loading' });

    try {
      const routines = await listRoutines();
      if (request === latestRequest.current) setState({ status: 'ready', routines });
    } catch {
      if (request === latestRequest.current) setState({ status: 'error' });
    }
  }, []);

  const { starting, startError, startWorkout, chooseFirstExercise, openWorkout, resumePrompt, closeResumePrompt } = useWorkoutStart({
    onUnavailable: loadRoutines,
    onDraft: setActiveWorkout,
  });

  useFocusEffect(useCallback(() => {
    void loadRoutines();
    let focused = true;
    void getActiveWorkoutDraft().then((draft) => {
      if (focused) setActiveWorkout(draft);
    }, () => {});
    void getLatestWorkout().then((workout) => {
      if (focused) setLatestWorkout(workout);
    }, () => {});
    return () => {
      focused = false;
      latestRequest.current += 1;
    };
  }, [loadRoutines]));

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <FlatList
        style={styles.screen}
        contentContainerStyle={[styles.content, hasRoutines && styles.populatedContent]}
        data={state.status === 'ready' ? state.routines : []}
        keyExtractor={(routine) => routine.id}
        renderItem={({ item }) => <RoutineCard routine={item} starting={starting} onStart={() => void startWorkout(item.id)} />}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListHeaderComponent={(
          <View style={[styles.header, hasRoutines && styles.populatedHeader]}>
            <View style={styles.heading}>
              <View style={styles.sectionHeading}>
                <Text accessibilityRole="header" style={styles.title}>Workouts</Text>
                {Platform.OS !== 'web' && (
                  <Link href="/workout-settings" push asChild style={styles.settings}>
                    <Pressable accessibilityRole="link" accessibilityLabel="Workout settings">
                      <Text style={styles.createButtonText}>Settings</Text>
                    </Pressable>
                  </Link>
                )}
              </View>
              {hasRoutines && <Text style={styles.subtitle}>Start a session or train from a saved routine.</Text>}
            </View>
            <View style={[styles.quickStart, hasRoutines && !activeWorkout && styles.quickStartLarge]}>
              {hasRoutines && !activeWorkout && <Text style={styles.quickLabel}>QUICK START</Text>}
              <Text style={[styles.quickTitle, hasRoutines && !activeWorkout && styles.quickTitleLarge]}>
                {activeWorkout ? 'Workout in progress' : 'Start a workout'}
              </Text>
              <Text style={styles.quickDetail}>
                {activeWorkout ? workoutTitle(activeWorkout) : 'Choose exercises and log your sets as you go.'}
              </Text>
              {hasRoutines && !activeWorkout ? (
                <Pressable accessibilityRole="button" disabled={starting} onPress={() => void startWorkout()}
                  style={({ pressed }) => [styles.emptyWorkout, (pressed || starting) && styles.pressed]}>
                  <Text style={styles.createButtonText}>Start empty workout</Text>
                </Pressable>
              ) : (
                <PrimaryAction
                  label={activeWorkout ? 'Resume workout' : 'Start workout'}
                  disabled={starting}
                  onPress={() => activeWorkout ? openWorkout(activeWorkout) : void chooseFirstExercise()}
                />
              )}
            </View>
            {startError ? <Text accessibilityRole="alert" style={styles.errorText}>{startError}</Text> : null}
            <View style={styles.sectionHeading}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>Your routines</Text>
              {hasRoutines && (
                <Link href="/routine-editor" push asChild style={styles.createLink}>
                  <Pressable accessibilityLabel="Create routine">
                    <Text style={styles.createLinkText}>+ Create</Text>
                  </Pressable>
                </Link>
              )}
            </View>
          </View>
        )}
        ListEmptyComponent={state.status === 'loading' ? (
          <View style={styles.loading}>
            <ActivityIndicator color={colors.accent} />
            <Text accessibilityLiveRegion="polite" style={styles.routineDetail}>Loading routines…</Text>
          </View>
        ) : state.status === 'error' ? (
          <View style={styles.errorCard}>
            <Text accessibilityRole="alert" style={styles.errorText}>Couldn’t load your routines.</Text>
            <Pressable
              accessibilityRole="button"
              onPress={loadRoutines}
              style={styles.retry}
            >
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.sectionTitle}>No routines yet</Text>
            <Text style={styles.routineDetail}>Save a set of exercises you can repeat.</Text>
            <Link href="/routine-editor" push asChild style={styles.createButton}>
              <Pressable>
                <Text style={styles.createButtonText}>Create routine</Text>
              </Pressable>
            </Link>
          </View>
        )}
        ListFooterComponent={latestWorkout && (
          <View style={styles.latestSection}>
            <View style={styles.sectionHeading}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>Latest session</Text>
              <Link
                href={{ pathname: '/workout-history', params: { view: 'calendar', date: latestWorkout.localDate } }}
                asChild
                style={styles.createLink}
              >
                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel="Open calendar for latest session"
                >
                  <Text style={styles.createLinkText}>Calendar</Text>
                </Pressable>
              </Link>
            </View>
            <WorkoutSessionRow workout={latestWorkout} variant="latest" />
          </View>
        )}
      />
      <WorkoutResumeDialog draft={resumePrompt} onResume={openWorkout} onClose={closeResumePrompt} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    width: '100%', maxWidth: 620, alignSelf: 'center', paddingHorizontal: 22,
    paddingTop: 18, paddingBottom: 12,
  },
  populatedContent: { paddingTop: 13 },
  header: { gap: 20, paddingBottom: 10 },
  populatedHeader: { gap: 15, paddingBottom: 11 },
  heading: { gap: 4 },
  settings: {
    minHeight: 44, minWidth: 88, paddingHorizontal: 12, paddingVertical: 8, alignItems: 'center',
    justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface,
  },
  subtitle: { color: colors.muted, fontSize: 14, lineHeight: 18 },
  quickStart: { gap: 6, padding: 16, borderRadius: 20, backgroundColor: colors.highlight },
  quickStartLarge: { gap: 11 },
  quickLabel: { color: colors.onBlue, fontSize: 11, lineHeight: 14, fontWeight: '700', letterSpacing: 0.8, marginTop: 3 },
  quickTitle: { color: colors.text, fontSize: 18, lineHeight: 23, fontWeight: '700' },
  quickTitleLarge: { fontSize: 24, lineHeight: 31 },
  quickDetail: { color: colors.onBlue, fontSize: 13, lineHeight: 19, marginBottom: 4 },
  emptyWorkout: {
    minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12,
    paddingVertical: 8, borderRadius: 12, backgroundColor: colors.control,
  },
  sectionHeading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  latestSection: { marginTop: 11, gap: 11 },
  createButton: {
    minHeight: 48, marginTop: 8, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: colors.control,
  },
  createButtonText: { color: colors.accent, textAlign: 'center', fontSize: 15, fontWeight: '500' },
  createLink: { minHeight: 44, justifyContent: 'center' },
  createLinkText: { color: colors.accent, fontSize: 13, fontWeight: '500' },
  pressed: { opacity: 0.75 },
  title: { color: colors.text, fontSize: 35, lineHeight: 44, fontWeight: '700', letterSpacing: -1.5 },
  sectionTitle: { color: colors.text, fontSize: 18, lineHeight: 24, fontWeight: '700' },
  routineCard: { backgroundColor: colors.surface, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, gap: 4 },
  emptyCard: { backgroundColor: colors.surface, borderRadius: 20, padding: 16, gap: 4 },
  routineName: { color: colors.text, fontSize: 16, lineHeight: 20, fontWeight: '700' },
  routineDetail: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  schedule: { color: colors.muted, fontSize: 12, lineHeight: 16 },
  routineActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  routineAction: {
    alignSelf: 'flex-start', minWidth: 72, minHeight: 44, marginTop: 2,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 6,
    borderWidth: 1, borderColor: colors.border, borderRadius: 12,
  },
  historyAction: { minWidth: 80 },
  start: { backgroundColor: colors.control, borderColor: colors.control },
  separator: { height: 8 },
  loading: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 },
  errorCard: { backgroundColor: colors.errorSurface, borderRadius: 12, padding: 14 },
  errorText: { color: colors.error, fontSize: 14, lineHeight: 20 },
  retry: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center' },
  retryText: { color: colors.accent, fontSize: 14, fontWeight: '500' },
});
