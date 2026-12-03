import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryAction } from '@/components/primary-action';
import { WorkoutCalendar } from '@/components/workout-calendar';
import { WorkoutResumeDialog } from '@/components/workout-resume-dialog';
import { WorkoutSessionRow } from '@/components/workout-session-row';
import { colors } from '@/constants/theme';
import type { Routine } from '@/data/routine';
import { listRoutines } from '@/data/routine-storage';
import { workoutRoutineId, type WorkoutRecord } from '@/data/workout';
import { listWorkouts } from '@/data/workout-storage';
import { useLocalToday } from '@/hooks/use-local-today';
import { useWorkoutStart } from '@/hooks/use-workout-start';
import { formatDate, formatWeightDate, isValidDate } from '@/utils/weight';

type HistoryState =
  | { status: 'loading' | 'error' }
  | { status: 'ready'; workouts: WorkoutRecord[]; routines: Routine[] };

const historyViews = [
  { value: 'calendar', label: 'Calendar' },
  { value: 'sessions', label: 'Sessions' },
] as const;

function RoutineFilters({ routines, selected }: { routines: Routine[]; selected: string }) {
  const choices = [
    { value: 'all', label: 'All' },
    ...routines.map(({ id, name }) => ({ value: `routine:${id}`, label: name })),
    { value: 'no-routine', label: 'No routine' },
  ];

  return (
    <View style={styles.filters}>
      <Text accessibilityRole="header" style={styles.filterLabel}>Routine</Text>
      <View style={styles.filterChoices}>
        {choices.map(({ value, label }) => (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityState={{ selected: selected === value }}
            onPress={() => router.setParams({ filter: value })}
            style={({ pressed }) => [styles.filter, selected === value && styles.selectedFilter, pressed && styles.pressed]}
          >
            <Text style={[styles.filterText, selected === value && styles.selectedFilterText]}>{label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export default function WorkoutHistoryScreen() {
  const { filter = 'all', view, date } = useLocalSearchParams<{ filter?: string; view?: string; date?: string }>();
  const today = useLocalToday();
  const isCalendar = view === 'calendar';
  const calendarDate = typeof date === 'string' && isValidDate(date) ? date : today;
  const [state, setState] = useState<HistoryState>({ status: 'loading' });
  const latestRequest = useRef(0);
  const { starting, startError, chooseFirstExercise, resumePrompt, openWorkout, closeResumePrompt } = useWorkoutStart();

  const loadWorkouts = useCallback(() => {
    const request = ++latestRequest.current;
    void Promise.all([listWorkouts(), listRoutines()]).then(([workouts, routines]) => {
      if (request === latestRequest.current) setState({ status: 'ready', workouts, routines });
    }, () => {
      if (request === latestRequest.current) setState({ status: 'error' });
    });
  }, []);

  useFocusEffect(useCallback(() => {
    loadWorkouts();
    return () => { latestRequest.current += 1; };
  }, [loadWorkouts]));

  const savedWorkouts = state.status === 'ready' ? state.workouts : [];
  const routines = state.status === 'ready' ? state.routines : [];
  const selectedRoutine = routines.find(({ id }) => filter === `routine:${id}`);
  const noRoutine = filter === 'no-routine';
  const selectedFilter = selectedRoutine || noRoutine ? filter : 'all';
  const historyOrigin = { view: isCalendar ? 'calendar' : 'sessions', filter: selectedFilter, date: calendarDate } as const;
  const workouts = isCalendar
    ? savedWorkouts.filter(({ localDate }) => localDate === calendarDate)
    : selectedRoutine || noRoutine
      ? savedWorkouts.filter((workout) => workoutRoutineId(workout) === (selectedRoutine?.id ?? null))
      : savedWorkouts;

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <FlatList
        contentContainerStyle={[styles.content, (isCalendar || savedWorkouts.length > 0) && styles.populatedContent]}
        data={workouts}
        keyExtractor={(workout) => workout.id}
        ListHeaderComponent={(
          <View style={styles.heading}>
            <View style={[styles.titleBlock, !isCalendar && styles.sessionsTitleBlock]}>
              <Text accessibilityRole="header" style={styles.title}>History</Text>
              <View role="tablist" style={styles.filterChoices}>
                {historyViews.map(({ value, label }) => {
                  const selected = isCalendar === (value === 'calendar');
                  return (
                    <Pressable
                      key={value}
                      accessibilityRole="tab"
                      accessibilityState={{ selected }}
                      onPress={() => router.setParams({ view: value })}
                      style={({ pressed }) => [styles.filter, styles.viewOption, selected && styles.selectedFilter, pressed && styles.pressed]}
                    >
                      <Text style={[styles.filterText, selected && styles.selectedFilterText]}>{label}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
            {!isCalendar && state.status === 'ready' && (routines.length > 0 || savedWorkouts.length > 0 || noRoutine) && (
              <RoutineFilters routines={routines} selected={selectedFilter} />
            )}
            {isCalendar && calendarDate && state.status === 'ready' && (
              <View style={styles.calendarSection}>
                <WorkoutCalendar
                  date={calendarDate}
                  workoutDates={new Set(savedWorkouts.map(({ localDate }) => localDate))}
                  onSelect={(selected) => router.setParams({ date: selected })}
                />
                <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.month}>
                  {formatWeightDate(calendarDate)}
                </Text>
                {workouts.length === 0 && (
                  <View style={styles.restDay}>
                    <Text style={styles.restDayTitle}>No workout logged</Text>
                  </View>
                )}
              </View>
            )}
          </View>
        )}
        renderItem={({ item, index }) => {
          if (isCalendar) {
            return (
              <View style={styles.nextRow}>
                <WorkoutSessionRow workout={item} variant="calendar" historyOrigin={historyOrigin} />
              </View>
            );
          }
          const firstOfMonth = item.localDate.slice(0, 7) !== workouts[index - 1]?.localDate.slice(0, 7);
          return (
            <View style={firstOfMonth ? styles.monthStart : styles.nextRow}>
              {firstOfMonth && (
                <Text accessibilityRole="header" style={styles.month}>
                  {formatDate(item.localDate, { month: 'long', year: 'numeric' })}
                </Text>
              )}
              <WorkoutSessionRow workout={item} historyOrigin={historyOrigin} />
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
          ) : isCalendar ? null : selectedFilter !== 'all' ? (
            <View style={styles.card}>
              <Text style={styles.cardDetail}>No workouts match this filter.</Text>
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
  populatedContent: { paddingTop: 12 },
  heading: { gap: 8 },
  titleBlock: { gap: 4 },
  sessionsTitleBlock: { gap: 6 },
  title: { color: colors.text, fontSize: 35, lineHeight: 44, fontWeight: '700', letterSpacing: -1.3 },
  filters: { marginTop: 9, gap: 6 },
  filterLabel: { color: colors.muted, fontSize: 13, lineHeight: 18, fontWeight: '500' },
  filterChoices: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  filter: {
    minHeight: 44, maxWidth: '100%', justifyContent: 'center', paddingHorizontal: 11,
    paddingVertical: 6, borderRadius: 12, backgroundColor: colors.control,
  },
  viewOption: { flex: 1, alignItems: 'center' },
  filterText: { color: colors.muted, fontSize: 13, lineHeight: 17, fontWeight: '500' },
  selectedFilter: { backgroundColor: colors.primary },
  selectedFilterText: { color: colors.onAccent },
  monthStart: { marginTop: 17, gap: 8 },
  month: { color: colors.text, fontSize: 19, lineHeight: 24, fontWeight: '700' },
  nextRow: { marginTop: 8 },
  calendarSection: { gap: 8 },
  restDay: {
    paddingHorizontal: 16, paddingVertical: 15, borderRadius: 20,
    borderColor: colors.border, borderWidth: 1, backgroundColor: colors.surface,
  },
  restDayTitle: { color: colors.text, fontSize: 15, lineHeight: 19, fontWeight: '500' },
  pressed: { opacity: 0.75 },
  card: { marginTop: 20, gap: 12, padding: 16, paddingTop: 15, borderRadius: 20, backgroundColor: colors.surface },
  cardHeading: { gap: 4 },
  cardTitle: { color: colors.text, fontSize: 18, lineHeight: 23, fontWeight: '700' },
  cardDetail: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  loading: { marginTop: 20 },
  error: { color: colors.error, fontSize: 14, lineHeight: 20 },
});
