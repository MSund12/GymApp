import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Pressable, StyleSheet, Text, View } from 'react-native';

import { PrimaryAction } from '@/components/primary-action';
import { WorkoutResumeDialog } from '@/components/workout-resume-dialog';
import { colors } from '@/constants/theme';
import { routinesScheduledOn, routineWorkoutSummary, type Routine } from '@/data/routine';
import { listRoutines } from '@/data/routine-storage';
import { hasSavedWorkoutOn } from '@/data/workout-storage';
import { useWorkoutStart } from '@/hooks/use-workout-start';
import { formatDate } from '@/utils/weight';

type Schedule = { date: string; status: 'error' } | {
  date: string; status: 'ready'; routines: Routine[]; hasSavedWorkout: boolean;
};

export function TodayWorkout({ date }: { date: string }) {
  const [schedule, setSchedule] = useState<Schedule>();
  const latestRequest = useRef(0);
  const load = useCallback(async () => {
    const request = ++latestRequest.current;
    try {
      const routines = routinesScheduledOn(await listRoutines(), date);
      const hasSavedWorkout = routines.length === 0 && await hasSavedWorkoutOn(date);
      if (request === latestRequest.current) setSchedule({ date, status: 'ready', routines, hasSavedWorkout });
    } catch {
      if (request === latestRequest.current) setSchedule({ date, status: 'error' });
    }
  }, [date]);

  useFocusEffect(useCallback(() => {
    void load();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void load();
    });
    return () => {
      latestRequest.current += 1;
      subscription.remove();
    };
  }, [load]));

  const { starting, startError, resumePrompt, openWorkout, closeResumePrompt, chooseFirstExercise, startWorkout } =
    useWorkoutStart({ onUnavailable: load });
  const current = schedule?.date === date ? schedule : undefined;

  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.heading}>Today’s workout</Text>
      {!current ? <ActivityIndicator accessibilityLabel="Loading today’s workout" color={colors.accent} /> : null}
      {current?.status === 'error' && (
        <View style={styles.card}>
          <Text accessibilityRole="alert" style={styles.error}>Couldn’t load today’s workout.</Text>
          <PrimaryAction label="Try again" variant="secondary" onPress={() => void load()} />
        </View>
      )}
      {current?.status === 'ready' && (
        <WorkoutStartActions
          date={date}
          routines={current.routines}
          hasSavedWorkout={current.hasSavedWorkout}
          starting={starting}
          onQuickStart={() => void chooseFirstExercise()}
          onStartRoutine={(id) => void startWorkout(id)}
        />
      )}
      {startError ? <Text accessibilityRole="alert" style={styles.error}>{startError}</Text> : null}
      <WorkoutResumeDialog draft={resumePrompt} onResume={openWorkout} onClose={closeResumePrompt} />
    </View>
  );
}

function WorkoutStartActions({ date, routines, hasSavedWorkout, starting, onQuickStart, onStartRoutine }: {
  date: string;
  routines: readonly Routine[];
  hasSavedWorkout: boolean;
  starting: boolean;
  onQuickStart: () => void;
  onStartRoutine: (id: Routine['id']) => void;
}) {
  const [first, ...other] = routines;
  if (!first) {
    return (
      <View style={styles.card}>
        {!hasSavedWorkout && <Text style={styles.empty}>No workout logged yet</Text>}
        <PrimaryAction label="Start workout" variant="secondary" disabled={starting} onPress={onQuickStart} />
      </View>
    );
  }

  if (!other.length) {
    return (
      <View style={styles.card}>
        <View style={styles.details}>
          <View style={styles.cardHeading}>
            <Text style={styles.routineName}>{first.name}</Text>
            <View style={styles.badge}>
              <Text style={styles.link}>Every {formatDate(date, { weekday: 'long' })}</Text>
            </View>
          </View>
          <Text style={styles.description}>{routineWorkoutSummary(first)}</Text>
        </View>
        <PrimaryAction label="Start routine" variant="secondary" disabled={starting} onPress={() => onStartRoutine(first.id)} />
      </View>
    );
  }

  return (
    <View style={styles.rows}>
      {routines.map((routine) => (
        <Pressable
          key={routine.id}
          accessibilityRole="button"
          accessibilityLabel={`Start ${routine.name}`}
          accessibilityHint={routineWorkoutSummary(routine)}
          accessibilityState={{ disabled: starting }}
          disabled={starting}
          onPress={() => onStartRoutine(routine.id)}
          style={({ pressed }) => [styles.row, (pressed || starting) && styles.dimmed]}
        >
          <View style={styles.rowDetails}>
            <Text style={styles.rowName}>{routine.name}</Text>
            <Text style={styles.rowDescription}>{routineWorkoutSummary(routine)}</Text>
          </View>
          <Text style={styles.link}>Start</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 10 },
  heading: { color: colors.text, fontSize: 19, lineHeight: 24, fontWeight: '700' },
  card: { backgroundColor: colors.surface, borderRadius: 20, paddingHorizontal: 16, paddingTop: 15, paddingBottom: 16, gap: 12 },
  empty: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  error: { color: colors.error, fontSize: 14, lineHeight: 20 },
  details: { gap: 5 },
  cardHeading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  routineName: { color: colors.text, flexShrink: 1, fontSize: 18, lineHeight: 23, fontWeight: '700' },
  badge: { minHeight: 27, justifyContent: 'center', paddingHorizontal: 11, paddingVertical: 3, borderRadius: 12, backgroundColor: colors.control },
  description: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  rows: { gap: 8 },
  row: { minHeight: 54, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, gap: 8, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface },
  rowDetails: { flex: 1, gap: 3 },
  rowName: { color: colors.text, fontSize: 15, lineHeight: 19, fontWeight: '500' },
  rowDescription: { color: colors.muted, fontSize: 12, lineHeight: 15 },
  link: { color: colors.accent, fontSize: 13, lineHeight: 17, fontWeight: '500' },
  dimmed: { opacity: 0.7 },
});
