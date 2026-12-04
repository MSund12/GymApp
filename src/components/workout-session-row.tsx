import { Link } from 'expo-router';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { workoutExerciseDetails } from '@/components/active-workout-log';
import { colors } from '@/constants/theme';
import { exerciseLoadModeLabels } from '@/data/exercise-catalog';
import { exerciseProgressSetup, liftSetupKey, summarizeExerciseWorkingSets } from '@/data/lift-progress';
import { countWorkoutSets, workoutDurationLabel, workoutRoutineId, workoutTitle, type WorkoutExercise, type WorkoutRecord } from '@/data/workout';
import { useWorkoutSettings } from '@/hooks/use-workout-settings';
import { formatWeightDate } from '@/utils/weight';
import { formatWorkoutLoad } from '@/utils/workout-load';

type Variant = 'sessions' | 'calendar' | 'latest';
type HistoryOrigin = { view: 'sessions' | 'calendar'; filter: string; date?: string };

function sessionDetails(workout: WorkoutRecord, variant: Variant) {
  const duration = workoutDurationLabel(workout);
  const noRoutine = workoutRoutineId(workout) ? '' : ' · No routine';
  if (variant === 'sessions') return `${formatWeightDate(workout.localDate)} · ${duration}${noRoutine}`;

  let working = 0;
  let exercises = 0;
  for (const exercise of workout.exercises) {
    const sets = countWorkoutSets(exercise.sets, true);
    working += sets.working;
    if (sets.working + sets.warmup > 0) exercises += 1;
  }
  const workingSets = `${working} working ${working === 1 ? 'set' : 'sets'}`;
  if (variant === 'calendar') return `${duration} · ${workingSets}${noRoutine}`;
  return `${exercises} ${exercises === 1 ? 'exercise' : 'exercises'} · ${workingSets} · ${duration}${noRoutine}`;
}

function CalendarExercise({ exercise, date }: { exercise: WorkoutExercise; date: string }) {
  const { settings } = useWorkoutSettings();
  const setups = summarizeExerciseWorkingSets(exercise);
  if (!setups.length && !exercise.sets.some((set) => set.logged)) return null;
  const rows = setups.length ? setups : [{ ...exerciseProgressSetup(exercise), count: 0, best: undefined }];
  return rows.map(({ variantId, loadMode, count, best }) => {
    const { name, variantName, catalog } = workoutExerciseDetails({ exerciseId: exercise.exerciseId, variantId });
    const details = [`${count} working ${count === 1 ? 'set' : 'sets'}`];
    const modeLabel = loadMode !== 'weight' && (catalog?.loadModes?.length ?? 0) > 1 ? exerciseLoadModeLabels[loadMode] : undefined;
    const setupLabels = [variantName, modeLabel].filter((label): label is string => !!label);
    details.push(...setupLabels);
    if (best) {
      const load = formatWorkoutLoad(best.value, settings.loadUnit);
      const perHand = loadMode === 'weight' && catalog?.equipment === 'dumbbells' ? ' / hand' : '';
      details.push(loadMode === 'bodyweight' ? `Best ${best.value} ${best.value === 1 ? 'rep' : 'reps'}`
        : `Best ${load}${best.reps === undefined ? '' : ` × ${best.reps}`}${perHand}`);
    }
    return (
      <View key={liftSetupKey({ variantId, loadMode })} style={styles.row}>
        <View style={styles.body}>
          <Text style={styles.title}>{name}</Text>
          <Text style={styles.detail}>{details.join(' · ')}</Text>
        </View>
        <Link href={{ pathname: '/lift-progress', params: { exerciseId: exercise.exerciseId, variantId, loadMode, historyDate: date } }} push asChild>
          <Pressable accessibilityRole="link" accessibilityLabel={`View progress for ${[name, ...setupLabels].join(', ')}`} style={styles.linkTarget}>
            <Text style={styles.action}>Progress</Text>
          </Pressable>
        </Link>
      </View>
    );
  });
}

export function WorkoutSessionRow({ workout, variant = 'sessions', historyOrigin }: {
  workout: WorkoutRecord;
  variant?: Variant;
  historyOrigin?: HistoryOrigin;
}) {
  const title = workoutTitle(workout);
  const details = sessionDetails(workout, variant);
  const destination = {
    pathname: '/workout-summary',
    params: {
      workoutId: workout.id,
      historyView: historyOrigin?.view,
      historyFilter: historyOrigin?.filter,
      historyDate: historyOrigin?.date,
    },
  } as const;

  if (variant === 'calendar' && Platform.OS !== 'web') {
    return (
      <View style={styles.calendarWorkout}>
        <View style={styles.calendarHeading}>
          <Text accessibilityRole="header" style={styles.calendarTitle}>{title}</Text>
          <Link href={destination} push asChild>
            <Pressable accessibilityRole="link" accessibilityLabel={`View workout, ${title}`} style={styles.linkTarget}>
              <Text style={styles.action}>View workout</Text>
            </Pressable>
          </Link>
        </View>
        {workout.exercises.map((exercise, index) => (
          <CalendarExercise key={index} exercise={exercise} date={workout.localDate} />
        ))}
      </View>
    );
  }

  return (
    <Link href={destination} push asChild style={styles.row}>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`View ${title}, ${details}`}
      >
        <View style={styles.body}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.detail}>{details}</Text>
        </View>
        <Text style={styles.action}>View</Text>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12,
    paddingVertical: 8, borderRadius: 12, backgroundColor: colors.surface,
  },
  body: { flex: 1, gap: 3 },
  title: { color: colors.text, fontSize: 15, lineHeight: 19, fontWeight: '500' },
  detail: { color: colors.muted, fontSize: 12, lineHeight: 15 },
  action: { color: colors.accent, fontSize: 13, lineHeight: 17, fontWeight: '500' },
  calendarWorkout: { gap: 4 },
  calendarHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  calendarTitle: { flex: 1, color: colors.muted, fontSize: 13, lineHeight: 17, fontWeight: '500' },
  linkTarget: { minHeight: 44, justifyContent: 'center' },
});
